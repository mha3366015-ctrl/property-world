-- ============================================================================
-- Property World — Complete Supabase PostgreSQL Schema, RLS & Storage Migration
-- File: supabase/migrations/001_initial_schema.sql
--
-- Features:
--   • 13 relational tables covering content, versions, bookings, inquiries,
--     notifications, activity audit logs, and analytics
--   • Single-owner enforcement via unique singleton constraint & helper check
--   • Database-level duplicate-booking protection (partial unique index on
--     active date + time slots)
--   • Strict Row Level Security (RLS) separating public read vs owner write
--   • Storage buckets & policies for media uploads
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. OWNER PROFILES (Strictly ONE authorized owner permitted)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.owner_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT 'Owner',
  role TEXT NOT NULL DEFAULT 'owner' CHECK (role = 'owner'),
  is_singleton BOOLEAN NOT NULL DEFAULT TRUE CHECK (is_singleton = TRUE),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT owner_profiles_single_owner_unique UNIQUE (is_singleton)
);

-- Security-definer helper for RLS policies
CREATE OR REPLACE FUNCTION public.is_authorized_owner()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.owner_profiles
    WHERE id = auth.uid() AND role = 'owner'
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. SITE SETTINGS (Singleton row storing active draft + published references)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  business_name TEXT NOT NULL DEFAULT 'Property World',
  tagline TEXT NOT NULL DEFAULT 'Real Estate Advisory & Listings',
  category TEXT NOT NULL DEFAULT 'real_estate_agency',
  location_label TEXT NOT NULL DEFAULT 'Okara, Punjab, Pakistan',
  address TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  google_maps_url TEXT NOT NULL DEFAULT 'https://maps.app.goo.gl/d17z3wtuTgh1Udpa9',
  latitude DOUBLE PRECISION DEFAULT 30.793537,
  longitude DOUBLE PRECISION DEFAULT 73.466032,
  business_hours JSONB NOT NULL DEFAULT '{}'::jsonb,
  social_links JSONB NOT NULL DEFAULT '{}'::jsonb,
  design_settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  seo_settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  booking_rules JSONB NOT NULL DEFAULT '{}'::jsonb,
  hero_content JSONB NOT NULL DEFAULT '{}'::jsonb,
  about_content JSONB NOT NULL DEFAULT '{}'::jsonb,
  cta_content JSONB NOT NULL DEFAULT '{}'::jsonb,
  footer_content JSONB NOT NULL DEFAULT '{}'::jsonb,
  draft_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  published_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  has_unpublished_changes BOOLEAN NOT NULL DEFAULT FALSE,
  published_version_number INTEGER NOT NULL DEFAULT 1,
  published_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. WEBSITE SECTIONS (Enable, disable, reorder public sections)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.website_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 4. WEBSITE VERSIONS (Immutable publishing history)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.website_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version_number INTEGER NOT NULL UNIQUE,
  label TEXT NOT NULL,
  snapshot JSONB NOT NULL,
  published_by UUID REFERENCES public.owner_profiles(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 5. SERVICES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon_name TEXT NOT NULL DEFAULT 'home',
  icon_bg TEXT NOT NULL DEFAULT '#DCEEFF',
  icon_color TEXT NOT NULL DEFAULT '#1B56B8',
  duration_minutes INTEGER NOT NULL DEFAULT 45,
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. PROPERTIES / PRODUCTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  listing_type TEXT NOT NULL CHECK (listing_type IN ('For Sale', 'For Rent', 'Commercial', 'Investment')),
  location TEXT NOT NULL,
  price_display TEXT NOT NULL DEFAULT 'Price on Request',
  bedrooms INTEGER,
  bathrooms INTEGER,
  area_label TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  image_url TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_placeholder BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 7. GALLERY / MEDIA
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.gallery (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  alt_text TEXT NOT NULL,
  image_url TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 8. BOOKINGS (With DB-level duplicate active-slot prevention)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  service_id UUID REFERENCES public.services(id) ON DELETE SET NULL,
  service_name TEXT NOT NULL,
  property_id UUID REFERENCES public.properties(id) ON DELETE SET NULL,
  property_title TEXT,
  booking_date DATE NOT NULL,
  booking_time TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'completed')),
  owner_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- CRITICAL SAFEGUARD: Prevent two active bookings for the exact same date & time slot
CREATE UNIQUE INDEX IF NOT EXISTS bookings_active_slot_unique_idx
  ON public.bookings (booking_date, booking_time)
  WHERE status IN ('pending', 'approved', 'completed');

CREATE INDEX IF NOT EXISTS bookings_date_idx ON public.bookings (booking_date);
CREATE INDEX IF NOT EXISTS bookings_status_idx ON public.bookings (status);

-- ----------------------------------------------------------------------------
-- 9. CUSTOMER INQUIRIES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT 'General Inquiry',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'replied', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 10. TESTIMONIALS (Genuine owner-verified reviews only)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.testimonials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name TEXT NOT NULL,
  client_role TEXT NOT NULL,
  quote TEXT NOT NULL,
  avatar_url TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 11. NOTIFICATION LOGS (WhatsApp + Email)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'email')),
  recipient TEXT NOT NULL,
  event_type TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  body_preview TEXT NOT NULL DEFAULT '',
  related_reference TEXT,
  status TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'awaiting_config')),
  error_message TEXT,
  provider_response JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 12. ACTIVITY LOGS (Owner audit trail)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  category TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  actor_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 13. ANALYTICS EVENTS (Real anonymous interaction counters)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL CHECK (event_type IN ('page_view', 'property_view', 'service_click', 'booking_submitted', 'inquiry_submitted', 'map_click', 'whatsapp_click', 'call_click')),
  target_id TEXT,
  target_label TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS analytics_events_type_created_idx ON public.analytics_events (event_type, created_at DESC);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.owner_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

-- Owner profiles: owner only
CREATE POLICY "Owner reads own profile" ON public.owner_profiles FOR SELECT USING (public.is_authorized_owner());
CREATE POLICY "Owner updates own profile" ON public.owner_profiles FOR UPDATE USING (public.is_authorized_owner());

-- Public read access for published public website tables
CREATE POLICY "Public reads site settings" ON public.site_settings FOR SELECT USING (TRUE);
CREATE POLICY "Owner manages site settings" ON public.site_settings FOR ALL USING (public.is_authorized_owner()) WITH CHECK (public.is_authorized_owner());

CREATE POLICY "Public reads enabled sections" ON public.website_sections FOR SELECT USING (enabled = TRUE OR public.is_authorized_owner());
CREATE POLICY "Owner manages sections" ON public.website_sections FOR ALL USING (public.is_authorized_owner()) WITH CHECK (public.is_authorized_owner());

CREATE POLICY "Owner manages versions" ON public.website_versions FOR ALL USING (public.is_authorized_owner()) WITH CHECK (public.is_authorized_owner());

CREATE POLICY "Public reads active services" ON public.services FOR SELECT USING (is_active = TRUE OR public.is_authorized_owner());
CREATE POLICY "Owner manages services" ON public.services FOR ALL USING (public.is_authorized_owner()) WITH CHECK (public.is_authorized_owner());

CREATE POLICY "Public reads active properties" ON public.properties FOR SELECT USING (is_active = TRUE OR public.is_authorized_owner());
CREATE POLICY "Owner manages properties" ON public.properties FOR ALL USING (public.is_authorized_owner()) WITH CHECK (public.is_authorized_owner());

CREATE POLICY "Public reads gallery" ON public.gallery FOR SELECT USING (TRUE);
CREATE POLICY "Owner manages gallery" ON public.gallery FOR ALL USING (public.is_authorized_owner()) WITH CHECK (public.is_authorized_owner());

CREATE POLICY "Public reads verified testimonials" ON public.testimonials FOR SELECT USING (is_verified = TRUE OR public.is_authorized_owner());
CREATE POLICY "Owner manages testimonials" ON public.testimonials FOR ALL USING (public.is_authorized_owner()) WITH CHECK (public.is_authorized_owner());

-- Bookings: public may INSERT validated requests only; only owner can READ/UPDATE/DELETE
CREATE POLICY "Public creates booking" ON public.bookings FOR INSERT WITH CHECK (status = 'pending');
CREATE POLICY "Owner manages bookings" ON public.bookings FOR ALL USING (public.is_authorized_owner()) WITH CHECK (public.is_authorized_owner());

-- Customer inquiries: public may INSERT only; only owner can READ/UPDATE/DELETE
CREATE POLICY "Public submits inquiry" ON public.customer_inquiries FOR INSERT WITH CHECK (status = 'new');
CREATE POLICY "Owner manages inquiries" ON public.customer_inquiries FOR ALL USING (public.is_authorized_owner()) WITH CHECK (public.is_authorized_owner());

-- Notification logs & activity logs: owner only
CREATE POLICY "Owner manages notification logs" ON public.notification_logs FOR ALL USING (public.is_authorized_owner()) WITH CHECK (public.is_authorized_owner());
CREATE POLICY "Owner manages activity logs" ON public.activity_logs FOR ALL USING (public.is_authorized_owner()) WITH CHECK (public.is_authorized_owner());

-- Analytics: public may insert anonymous event counters; only owner reads
CREATE POLICY "Public logs analytics event" ON public.analytics_events FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "Owner reads analytics" ON public.analytics_events FOR SELECT USING (public.is_authorized_owner());

-- ============================================================================
-- STORAGE BUCKETS & POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public) VALUES ('business-media', 'business-media', TRUE) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('gallery', 'gallery', TRUE) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('services', 'services', TRUE) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('properties', 'properties', TRUE) ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public reads public media" ON storage.objects FOR SELECT USING (bucket_id IN ('business-media', 'gallery', 'services', 'properties'));
CREATE POLICY "Owner uploads media" ON storage.objects FOR INSERT WITH CHECK (public.is_authorized_owner() AND bucket_id IN ('business-media', 'gallery', 'services', 'properties'));
CREATE POLICY "Owner deletes media" ON storage.objects FOR DELETE USING (public.is_authorized_owner() AND bucket_id IN ('business-media', 'gallery', 'services', 'properties'));
