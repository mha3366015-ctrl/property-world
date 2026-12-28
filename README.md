# Property World — Business Website & Owner Admin Panel

A full-stack luxury real estate website, real-time appointment booking platform, and secure single-owner admin panel built for **Property World** (Okara, Punjab, Pakistan — [Google Maps Pin](https://maps.app.goo.gl/d17z3wtuTgh1Udpa9)).

## Key Capabilities

- **Public Website**: Midnight-navy & warm-gold design matching the reference layout with responsive Hero, Services, Filterable Featured Properties, Shortlist Save Toggle, Property Detail Modal, CTA Banner, About, Why Choose Us, Image Gallery + Lightbox, Testimonials (verified reviews only), Real-Time Booking System, Google Maps Embed + Contact Inquiry Form, FAQ Accordion, and Footer.
- **Real-Time Booking Engine**: Checks office hours, working days, blocked dates, and existing bookings under an atomic server lock so two visitors cannot double-book the same time slot. Generates unique `PW-XXXXXX` booking references.
- **Single-Owner Admin Panel (`#/admin`)**:
  - One-time first-run owner claim form (locks permanently once claimed) or configured via `OWNER_EMAIL` / `OWNER_PASSWORD` env vars.
  - Password hashing with `scrypt`, timing-safe checks, HMAC-signed Bearer tokens held strictly in browser memory, and recovery-code password reset.
  - 11 Admin modules: Dashboard, Bookings & Rules, Services & Properties CRUD, Gallery/Media Uploader (JPEG/PNG/WebP magic-byte validated), Website Editor (with section enable/disable & reorder), Design Customization Studio (live preview), Customer Inquiries, Notifications (WhatsApp Cloud API & Resend Email), Analytics (Recharts), SEO Settings + SERP preview, and Account / Version History.
- **Draft & Publish Versioning**: Save edits safely to draft, preview them full-screen, publish atomically to live visitors, and restore any prior published version back into draft.
- **Supabase Migration Ready**: Includes complete PostgreSQL schema, duplicate-booking unique index, single-owner RLS policies, and Storage buckets at `supabase/migrations/001_initial_schema.sql`.

## Local Development

```bash
npm install
npm run dev
```

Visit `http://localhost:3000` for the public website and `http://localhost:3000/#/admin` for the Owner Admin Panel.

## Production Build

```bash
npm run build
npm start
```

## Environment Variables (`.env.example`)

| Variable | Purpose |
| --- | --- |
| `OWNER_EMAIL`, `OWNER_PASSWORD` | Optional env-managed single owner credentials (overrides first-run claim). |
| `SESSION_SECRET` | Secret for signing session tokens (falls back to in-memory random key if omitted). |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Optional Supabase credentials when deploying with `supabase/migrations/001_initial_schema.sql`. |
| `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `OWNER_WHATSAPP_NUMBER` | Optional WhatsApp Business Cloud API credentials for automated booking alerts. |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `OWNER_NOTIFICATION_EMAIL` | Optional Resend API credentials for automated booking and inquiry emails. |

## Persistence Notes

Because Cloud SQL provisioning was skipped, this project runs out of the box using an atomic server-side JSON store at `data/store.json` and local confined uploads at `uploads/`. To switch to Supabase PostgreSQL + Auth + Storage in production, run `supabase/migrations/001_initial_schema.sql` in your Supabase SQL editor and configure your Supabase project variables.
