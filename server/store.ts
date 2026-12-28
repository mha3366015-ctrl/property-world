import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  ActivityLog,
  AnalyticsEvent,
  Booking,
  BookingRules,
  CustomerInquiry,
  DesignSettings,
  NotificationLog,
  SiteSnapshot,
  WebsiteVersion,
} from '../src/shared/types.ts';

export interface OwnerRecord {
  email: string;
  fullName: string;
  passwordHash: string;
  passwordLocked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MediaRecord {
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface DatabaseState {
  owner: OwnerRecord | null;
  draft: SiteSnapshot;
  published: SiteSnapshot;
  publishedVersionNumber: number;
  publishedAt: string;
  hasUnpublishedChanges: boolean;
  versions: WebsiteVersion[];
  bookingRules: BookingRules;
  bookings: Booking[];
  inquiries: CustomerInquiry[];
  notificationLogs: NotificationLog[];
  activityLogs: ActivityLog[];
  analyticsEvents: AnalyticsEvent[];
  media: MediaRecord[];
  adminEmail?: string;
}

import {
  COMMERCIAL_IMAGE,
  createDefaultSnapshot,
  CTA_KEYS_IMAGE,
  DEFAULT_BOOKING_RULES,
  DEFAULT_DESIGN,
  HERO_IMAGE,
  HOME_IMAGE,
  VILLA_IMAGE,
} from '../src/shared/defaultSite.ts';

export {
  COMMERCIAL_IMAGE,
  createDefaultSnapshot,
  CTA_KEYS_IMAGE,
  DEFAULT_BOOKING_RULES,
  DEFAULT_DESIGN,
  HERO_IMAGE,
  HOME_IMAGE,
  VILLA_IMAGE,
};

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

function createInitialState(): DatabaseState {
  const initialSnapshot = createDefaultSnapshot();
  const now = new Date().toISOString();
  return {
    owner: null,
    draft: structuredClone(initialSnapshot),
    published: structuredClone(initialSnapshot),
    publishedVersionNumber: 1,
    publishedAt: now,
    hasUnpublishedChanges: false,
    versions: [
      {
        id: crypto.randomUUID(),
        versionNumber: 1,
        label: 'Initial launch version',
        publishedAt: now,
        publishedBy: 'system',
        snapshot: structuredClone(initialSnapshot),
      },
    ],
    bookingRules: { ...DEFAULT_BOOKING_RULES },
    bookings: [],
    inquiries: [],
    notificationLogs: [],
    activityLogs: [
      {
        id: crypto.randomUUID(),
        action: 'Workspace initialized',
        category: 'publish',
        details: 'Created initial draft and published v1 for Property World (Okara, Punjab).',
        actorEmail: 'system',
        createdAt: now,
      },
    ],
    analyticsEvents: [],
    media: [],
  };
}

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

let cachedState: DatabaseState | null = null;
let lockChain: Promise<void> = Promise.resolve();

export async function withStoreLock<T>(fn: () => Promise<T> | T): Promise<T> {
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  const previous = lockChain;
  lockChain = previous.then(() => next);
  await previous;
  try {
    return await fn();
  } finally {
    release();
  }
}

export function loadState(): DatabaseState {
  if (cachedState) {
    return cachedState;
  }
  ensureDirs();
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as DatabaseState;
      cachedState = parsed;
      return cachedState;
    } catch (err) {
      console.error('Failed to read store.json; initializing clean state:', err);
    }
  }
  cachedState = createInitialState();
  saveState(cachedState);
  return cachedState;
}

export function saveState(state: DatabaseState): void {
  ensureDirs();
  const tmpPath = `${STORE_PATH}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
  cachedState = state;
}

export function appendActivity(
  state: DatabaseState,
  action: string,
  category: ActivityLog['category'],
  details: string,
  actorEmail: string
): void {
  state.activityLogs.unshift({
    id: crypto.randomUUID(),
    action,
    category,
    details,
    actorEmail,
    createdAt: new Date().toISOString(),
  });
  if (state.activityLogs.length > 250) {
    state.activityLogs = state.activityLogs.slice(0, 250);
  }
}

export function computeAvailableSlots(
  dateStr: string,
  rules: BookingRules,
  bookings: Booking[]
): {
  isOpen: boolean;
  reason?: string;
  slots: Array<{ time: string; label: string; available: boolean }>;
} {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { isOpen: false, reason: 'Invalid date format', slots: [] };
  }

  const parsedDate = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsedDate.getTime())) {
    return { isOpen: false, reason: 'Invalid date', slots: [] };
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  if (dateStr < todayStr) {
    return { isOpen: false, reason: 'Past dates cannot be booked', slots: [] };
  }

  const maxDate = new Date();
  maxDate.setUTCDate(maxDate.getUTCDate() + rules.maxAdvanceDays);
  const maxDateStr = maxDate.toISOString().slice(0, 10);
  if (dateStr > maxDateStr) {
    return { isOpen: false, reason: `Bookings are open up to ${rules.maxAdvanceDays} days in advance`, slots: [] };
  }

  if (rules.blockedDates.includes(dateStr)) {
    return { isOpen: false, reason: 'Office is closed on this date', slots: [] };
  }

  const dayOfWeek = parsedDate.getUTCDay();
  if (!rules.workingDays.includes(dayOfWeek)) {
    return { isOpen: false, reason: 'Closed on this day of the week', slots: [] };
  }

  const [openH, openM] = rules.openHour.split(':').map(Number);
  const [closeH, closeM] = rules.closeHour.split(':').map(Number);
  const startMinutes = openH * 60 + (openM || 0);
  const endMinutes = closeH * 60 + (closeM || 0);
  const step = Math.max(15, Math.min(180, rules.slotDurationMinutes || 60));

  const occupied = new Set(
    bookings
      .filter((b) => b.date === dateStr && (b.status === 'pending' || b.status === 'approved' || b.status === 'completed'))
      .map((b) => b.time)
  );

  const slots: Array<{ time: string; label: string; available: boolean }> = [];
  for (let m = startMinutes; m + step <= endMinutes; m += step) {
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    const time = `${hh}:${mm}`;
    const h12 = Math.floor(m / 60) % 12 || 12;
    const ampm = Math.floor(m / 60) >= 12 ? 'PM' : 'AM';
    slots.push({
      time,
      label: `${h12}:${mm} ${ampm}`,
      available: !occupied.has(time),
    });
  }

  return { isOpen: slots.length > 0, slots };
}

export function generateBookingReference(existing: Booking[]): string {
  const existingSet = new Set(existing.map((b) => b.reference));
  for (let i = 0; i < 20; i++) {
    const code = crypto.randomBytes(3).toString('hex').toUpperCase();
    const ref = `PW-${code}`;
    if (!existingSet.has(ref)) return ref;
  }
  return `PW-${Date.now().toString(36).toUpperCase()}`;
}
