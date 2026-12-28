export type SectionKey =
  | 'hero'
  | 'services'
  | 'properties'
  | 'ctaBanner'
  | 'about'
  | 'whyChooseUs'
  | 'gallery'
  | 'testimonials'
  | 'booking'
  | 'contact'
  | 'faq'
  | 'footer';

export interface WebsiteSectionConfig {
  key: SectionKey;
  label: string;
  enabled: boolean;
  order: number;
}

export interface BusinessInfo {
  name: string;
  tagline: string;
  category: string;
  locationLabel: string;
  address: string;
  addressIsPlaceholder: boolean;
  phone: string;
  phoneIsPlaceholder: boolean;
  whatsapp: string;
  email: string;
  emailIsPlaceholder: boolean;
  officeHours: string;
  googleMapsUrl: string;
  latitude: number;
  longitude: number;
  socialLinks: {
    facebook: string;
    instagram: string;
    youtube: string;
    linkedin: string;
  };
}

export interface HeroContent {
  kicker: string;
  headingLine1: string;
  headingAccent: string;
  subtitle: string;
  primaryCtaText: string;
  secondaryCtaText: string;
  backgroundImage: string;
  trustCaption: string;
  badgeTitle: string;
  badgeSubtitle: string;
  showBadge: boolean;
}

export interface AboutContent {
  kicker: string;
  heading: string;
  body: string;
  highlights: Array<{ title: string; detail: string }>;
  imageUrl: string;
}

export interface WhyChooseUsItem {
  id: string;
  title: string;
  description: string;
  icon: 'shield' | 'map-pin' | 'handshake' | 'file-check' | 'clock' | 'building';
}

export interface CtaBannerContent {
  kicker: string;
  heading: string;
  subtitle: string;
  buttonText: string;
  imageUrl: string;
}

export interface FooterContent {
  description: string;
  copyrightText: string;
  privacyNote: string;
  termsNote: string;
}

export interface ServiceItem {
  id: string;
  title: string;
  summary: string;
  description: string;
  icon: 'home' | 'trending-up' | 'building' | 'handshake' | 'key' | 'map';
  iconBg: string;
  iconColor: string;
  durationMinutes: number;
  active: boolean;
}

export type PropertyListingType = 'For Sale' | 'For Rent' | 'Commercial' | 'Investment';

export interface PropertyItem {
  id: string;
  title: string;
  listingType: PropertyListingType;
  location: string;
  priceDisplay: string;
  bedrooms: number | null;
  bathrooms: number | null;
  areaLabel: string;
  description: string;
  features: string[];
  imageUrl: string;
  featured: boolean;
  active: boolean;
  isPlaceholder: boolean;
}

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  altText: string;
  imageUrl: string;
  category: string;
}

export interface TestimonialItem {
  id: string;
  clientName: string;
  clientRole: string;
  quote: string;
  avatarUrl: string;
  verified: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface DesignSettings {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  headingFont: 'Plus Jakarta Sans' | 'Playfair Display' | 'Cormorant Garamond' | 'Manrope';
  bodyFont: 'DM Sans' | 'Plus Jakarta Sans' | 'Manrope';
  buttonStyle: 'pill' | 'rounded' | 'sharp';
  borderRadius: 'sm' | 'md' | 'lg' | 'xl';
  sectionSpacing: 'compact' | 'comfortable' | 'airy';
  heroStyle: 'curved' | 'angled' | 'straight';
  headerStyle: 'overlay' | 'solid';
  footerStyle: 'deep-navy' | 'charcoal' | 'minimal';
  imageTreatment: 'cover' | 'framed';
}

export interface SeoSettings {
  pageTitle: string;
  metaDescription: string;
  keywords: string;
  canonicalUrl: string;
  ogImage: string;
}

export interface SiteSnapshot {
  business: BusinessInfo;
  hero: HeroContent;
  servicesHeading: { kicker: string; title: string; highlight: string; subtitle: string };
  propertiesHeading: { kicker: string; title: string; highlight: string; subtitle: string };
  ctaBanner: CtaBannerContent;
  about: AboutContent;
  whyChooseUsHeading: { kicker: string; title: string; subtitle: string };
  whyChooseUs: WhyChooseUsItem[];
  galleryHeading: { kicker: string; title: string; subtitle: string };
  testimonialsHeading: { kicker: string; title: string; subtitle: string };
  bookingHeading: { kicker: string; title: string; subtitle: string };
  contactHeading: { kicker: string; title: string; subtitle: string };
  faqHeading: { kicker: string; title: string; subtitle: string };
  footer: FooterContent;
  sections: WebsiteSectionConfig[];
  services: ServiceItem[];
  properties: PropertyItem[];
  gallery: GalleryItem[];
  testimonials: TestimonialItem[];
  faqs: FaqItem[];
  design: DesignSettings;
  seo: SeoSettings;
}

export interface WebsiteVersion {
  id: string;
  versionNumber: number;
  label: string;
  publishedAt: string;
  publishedBy: string;
  snapshot: SiteSnapshot;
}

export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'completed';

export interface BookingRules {
  slotDurationMinutes: number;
  workingDays: number[]; // 0 = Sun ... 6 = Sat
  openHour: string; // "09:00"
  closeHour: string; // "18:00"
  maxAdvanceDays: number;
  blockedDates: string[]; // "YYYY-MM-DD"
}

export interface Booking {
  id: string;
  reference: string;
  customerName: string;
  phone: string;
  email: string;
  serviceId: string;
  serviceName: string;
  propertyId: string | null;
  propertyTitle: string | null;
  date: string; // YYYY-MM-DD
  time: string; // "10:00"
  message: string;
  status: BookingStatus;
  ownerNotes: string;
  createdAt: string;
  updatedAt: string;
}

export type InquiryStatus = 'new' | 'replied' | 'archived';

export interface CustomerInquiry {
  id: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
  updatedAt: string;
}

export type NotificationChannel = 'whatsapp' | 'email';
export type NotificationStatus = 'sent' | 'failed' | 'awaiting_config';

export interface NotificationLog {
  id: string;
  channel: NotificationChannel;
  recipient: string;
  eventType: string;
  subject: string;
  bodyPreview: string;
  relatedReference: string | null;
  status: NotificationStatus;
  errorMessage: string | null;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  category: 'booking' | 'inquiry' | 'content' | 'design' | 'publish' | 'media' | 'auth' | 'notification';
  details: string;
  actorEmail: string;
  createdAt: string;
}

export interface AnalyticsEvent {
  id: string;
  eventType:
    | 'page_view'
    | 'property_view'
    | 'service_click'
    | 'booking_submitted'
    | 'inquiry_submitted'
    | 'map_click'
    | 'whatsapp_click'
    | 'call_click';
  targetId: string | null;
  targetLabel: string | null;
  createdAt: string;
}

export interface AdminConfigStatus {
  databaseMode: 'local_persistent_json' | 'supabase_ready';
  supabaseConfigured: boolean;
  whatsappConfigured: boolean;
  emailConfigured: boolean;
  mapsMode: 'embed_public';
  missingFields: string[];
}

export interface AdminOverviewResponse {
  counts: {
    totalBookings: number;
    pendingBookings: number;
    approvedBookings: number;
    completedBookings: number;
    cancelledBookings: number;
    rejectedBookings: number;
    totalInquiries: number;
    newInquiries: number;
    pageViews: number;
    propertyViews: number;
    mapClicks: number;
  };
  bookingTrend: Array<{ date: string; bookings: number; inquiries: number }>;
  recentBookings: Booking[];
  recentActivities: ActivityLog[];
  hasUnpublishedChanges: boolean;
  publishedVersionNumber: number;
  publishedAt: string | null;
  configStatus: AdminConfigStatus;
}

export interface AnalyticsSummaryResponse {
  totals: {
    pageViews: number;
    propertyViews: number;
    serviceClicks: number;
    bookingSubmitted: number;
    inquirySubmitted: number;
    mapClicks: number;
    whatsappClicks: number;
    callClicks: number;
  };
  dailySeries: Array<{ date: string; views: number; bookings: number; inquiries: number }>;
  topProperties: Array<{ label: string; views: number }>;
  topServices: Array<{ label: string; clicks: number }>;
  bookingsByStatus: Array<{ status: string; count: number }>;
}

export interface PublicSiteResponse {
  snapshot: SiteSnapshot;
  versionNumber: number;
  publishedAt: string | null;
  bookingRules: BookingRules;
}
