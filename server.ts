import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { dispatchNewInquiryNotification } from './server/notifications.ts';
import {
  appendActivity,
  createDefaultSnapshot,
  DEFAULT_BOOKING_RULES,
  loadState,
  saveState,
  UPLOADS_DIR,
  withStoreLock,
} from './server/store.ts';
import type { InquiryStatus } from './src/shared/types.ts';

dotenv.config();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

const DEFAULT_ALLOWED_ORIGINS = ['https://property-world.pages.dev'];
const ENV_ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);
const ALLOWED_ORIGINS = new Set([...DEFAULT_ALLOWED_ORIGINS, ...ENV_ALLOWED_ORIGINS]);

// Basic security headers + allowlisted CORS for connected static frontends
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  const origin = req.headers.origin?.replace(/\/+$/, '');
  if (origin && ALLOWED_ORIGINS.has(origin) && req.path.startsWith('/api/')) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
  }
  next();
});

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Public uploaded media serving (strict path confinement)
app.get('/uploads/:filename', (req: Request, res: Response) => {
  const filename = path.basename(req.params.filename || '');
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
    res.status(400).json({ error: 'Invalid filename.' });
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'File not found.' });
    return;
  }
  res.sendFile(resolved);
});

// Dynamic SEO endpoints
app.get('/robots.txt', (_req: Request, res: Response) => {
  const base = (process.env.APP_URL || '').replace(/\/+$/, '');
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\n${base ? `Sitemap: ${base}/sitemap.xml\n` : ''}`
  );
});

app.get('/sitemap.xml', (_req: Request, res: Response) => {
  const snapshot = createDefaultSnapshot();
  const base = (snapshot.seo.canonicalUrl || process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
  const now = new Date().toISOString().slice(0, 10);
  const paths = ['/', '/#services', '/#properties', '/#about', '/#gallery', '/#contact'];
  const urls = paths
    .map(
      (p) => `  <url>\n    <loc>${base}${p}</loc>\n    <lastmod>${now}</lastmod>\n    <changefreq>weekly</changefreq>\n  </url>`
    )
    .join('\n');
  res
    .type('application/xml')
    .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
});

// Public site content endpoint (no admin or booking routes)
app.get('/api/site/published', (_req: Request, res: Response) => {
  const snapshot = createDefaultSnapshot();
  res.json({
    snapshot,
    versionNumber: 1,
    publishedAt: new Date().toISOString(),
    bookingRules: DEFAULT_BOOKING_RULES,
  });
});

const createInquirySchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(100),
  phone: z.string().trim().max(30).optional().default(''),
  email: z.string().trim().email('Please enter a valid email address.').max(120),
  subject: z.string().trim().min(2, 'Please add a subject.').max(150),
  message: z.string().trim().min(10, 'Please enter at least 10 characters in your message.').max(2000),
});

app.post('/api/inquiries', async (req: Request, res: Response) => {
  const parsed = createInquirySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid inquiry details.' });
    return;
  }

  try {
    const inquiry = await withStoreLock(async () => {
      const state = loadState();
      const now = new Date().toISOString();
      const record = {
        id: crypto.randomUUID(),
        ...parsed.data,
        status: 'new' as InquiryStatus,
        createdAt: now,
        updatedAt: now,
      };
      state.inquiries.unshift(record);
      state.analyticsEvents.unshift({
        id: crypto.randomUUID(),
        eventType: 'inquiry_submitted',
        targetId: null,
        targetLabel: record.subject,
        createdAt: now,
      });
      appendActivity(
        state,
        'New customer inquiry',
        'inquiry',
        `${record.name} sent an inquiry: "${record.subject}".`,
        record.email
      );
      await dispatchNewInquiryNotification(state, record);
      saveState(state);
      return record;
    });

    res.status(201).json({ id: inquiry.id, status: inquiry.status });
  } catch (err) {
    console.error('Inquiry submission error:', err);
    res.status(500).json({ error: 'Unable to submit inquiry right now.' });
  }
});

const trackSchema = z.object({
  eventType: z.enum([
    'page_view',
    'property_view',
    'service_click',
    'map_click',
    'whatsapp_click',
    'call_click',
  ]),
  targetId: z.string().max(120).nullable().optional(),
  targetLabel: z.string().max(160).nullable().optional(),
});

app.post('/api/analytics/track', async (req: Request, res: Response) => {
  const parsed = trackSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid event' });
    return;
  }
  await withStoreLock(() => {
    const state = loadState();
    state.analyticsEvents.unshift({
      id: crypto.randomUUID(),
      eventType: parsed.data.eventType,
      targetId: parsed.data.targetId ?? null,
      targetLabel: parsed.data.targetLabel ?? null,
      createdAt: new Date().toISOString(),
    });
    if (state.analyticsEvents.length > 5000) {
      state.analyticsEvents = state.analyticsEvents.slice(0, 5000);
    }
    saveState(state);
  });
  res.json({ ok: true });
});

// Vite Dev Middleware / Static Production Assets
async function startServer(): Promise<void> {
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Property World server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
