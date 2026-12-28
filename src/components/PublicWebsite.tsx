import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bath,
  BedDouble,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  FileCheck2,
  Handshake,
  Heart,
  Home,
  KeyRound,
  Linkedin,
  Mail,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Menu,
  MessageCircle,
  Phone,
  Share2,
  ShieldCheck,
  TrendingUp,
  X,
  Facebook,
  Instagram,
  Youtube,
  Loader2,
  AlertCircle,
  Award,
} from 'lucide-react';
import { api, ApiNonJsonError } from '../lib/api.ts';
import { createDefaultSnapshot, DEFAULT_DESIGN } from '../shared/defaultSite.ts';
import type {
  GalleryItem,
  PropertyItem,
  SectionKey,
  ServiceItem,
  SiteSnapshot,
} from '../shared/types.ts';
import { BrandMark } from './BrandMark.tsx';
import { PropertyModal } from './PropertyModal.tsx';
import { SafeImage } from './SafeImage.tsx';

const FALLBACK_SNAPSHOT = createDefaultSnapshot();

const TikTokIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
  </svg>
);

interface PublicWebsiteProps {
  snapshot: SiteSnapshot;
  embeddedPreview?: boolean;
}

const SERVICE_ICONS: Record<ServiceItem['icon'], React.FC<{ className?: string; style?: React.CSSProperties }>> = {
  home: Home,
  'trending-up': TrendingUp,
  building: Building2,
  handshake: Handshake,
  key: KeyRound,
  map: MapIcon,
};

const WHY_ICONS = {
  shield: ShieldCheck,
  'map-pin': MapPin,
  handshake: Handshake,
  'file-check': FileCheck2,
  clock: Clock,
  building: Building2,
};

function getButtonRadiusClass(style: SiteSnapshot['design']['buttonStyle']): string {
  if (style === 'pill') return 'rounded-full';
  if (style === 'sharp') return 'rounded-none';
  return 'rounded-lg';
}

function getCardRadiusClass(radius: SiteSnapshot['design']['borderRadius']): string {
  if (radius === 'sm') return 'rounded-md';
  if (radius === 'md') return 'rounded-xl';
  if (radius === 'xl') return 'rounded-3xl';
  return 'rounded-2xl';
}

function getSectionPaddingClass(spacing: SiteSnapshot['design']['sectionSpacing']): string {
  if (spacing === 'compact') return 'py-12 md:py-16';
  if (spacing === 'airy') return 'py-20 md:py-28';
  return 'py-16 md:py-20';
}

function safeHref(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '#';
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  return '#';
}

export const PublicWebsite: React.FC<PublicWebsiteProps> = ({
  snapshot: incomingSnapshot,
  embeddedPreview = false,
}) => {
  const snapshot: SiteSnapshot =
    incomingSnapshot && incomingSnapshot.design && incomingSnapshot.business
      ? incomingSnapshot
      : FALLBACK_SNAPSHOT;
  const design = { ...DEFAULT_DESIGN, ...snapshot.design };
  const business = { ...FALLBACK_SNAPSHOT.business, ...snapshot.business };
  const btnRadius = getButtonRadiusClass(design.buttonStyle);
  const cardRadius = getCardRadiusClass(design.borderRadius);
  const sectionPad = getSectionPaddingClass(design.sectionSpacing);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [propertyFilter, setPropertyFilter] = useState<string>('All');
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem('pw_saved_properties');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [selectedProperty, setSelectedProperty] = useState<PropertyItem | null>(null);
  const [lightboxImage, setLightboxImage] = useState<GalleryItem | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string | null>(snapshot.faqs[0]?.id || null);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  // Contact Inquiry Form state
  const [inqName, setInqName] = useState('');
  const [inqPhone, setInqPhone] = useState('');
  const [inqEmail, setInqEmail] = useState('');
  const [inqSubject, setInqSubject] = useState('');
  const [inqMessage, setInqMessage] = useState('');
  const [inqSubmitting, setInqSubmitting] = useState(false);
  const [inqError, setInqError] = useState('');
  const [inqSuccess, setInqSuccess] = useState(false);

  // Track single page view on live public site
  useEffect(() => {
    if (!embeddedPreview) {
      api.trackEvent('page_view', '/', business.name);
    }
  }, [embeddedPreview, business.name]);

  useEffect(() => {
    if (embeddedPreview) return;
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [embeddedPreview]);

  const toggleSaveProperty = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        window.localStorage.setItem('pw_saved_properties', JSON.stringify(next));
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleInquireForService = (srv: ServiceItem) => {
    setInqSubject(`Inquiry about ${srv.title}`);
    if (!embeddedPreview) {
      api.trackEvent('service_click', srv.id, srv.title);
    }
    scrollToSection('contact');
  };

  const handleInquireForProperty = (prop: PropertyItem) => {
    setInqSubject(`Inquiry about ${prop.title}`);
    scrollToSection('contact');
  };

  const handleOpenProperty = (prop: PropertyItem) => {
    setSelectedProperty(prop);
    if (!embeddedPreview) {
      api.trackEvent('property_view', prop.id, prop.title);
    }
  };

  const handleShareSite = async () => {
    const url = window.location.origin + window.location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({ title: business.name, text: business.tagline, url });
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  async function handleInquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    setInqError('');
    setInqSuccess(false);
    if (embeddedPreview) {
      setInqError('Contact form submission is disabled in preview mode.');
      return;
    }
    if (inqName.trim().length < 2) return setInqError('Please enter your name.');
    if (!inqEmail.includes('@')) return setInqError('Please enter a valid email address.');
    if (inqSubject.trim().length < 2) return setInqError('Please enter a subject.');
    if (inqMessage.trim().length < 10) return setInqError('Please enter at least 10 characters.');

    setInqSubmitting(true);
    try {
      await api.submitInquiry({
        name: inqName.trim(),
        phone: inqPhone.trim(),
        email: inqEmail.trim(),
        subject: inqSubject.trim(),
        message: inqMessage.trim(),
      });
      setInqSuccess(true);
      setInqName('');
      setInqPhone('');
      setInqEmail('');
      setInqSubject('');
      setInqMessage('');
    } catch (err) {
      if (err instanceof ApiNonJsonError) {
        setInqError('Online form submission is unavailable on this static host. Please contact us via Google Maps or WhatsApp.');
      } else {
        setInqError(err instanceof Error ? err.message : 'Unable to send inquiry.');
      }
    } finally {
      setInqSubmitting(false);
    }
  }

  const orderedSections = useMemo(
    () =>
      [...snapshot.sections]
        .filter((s) => s.enabled && s.key !== 'booking')
        .sort((a, b) => a.order - b.order),
    [snapshot.sections]
  );

  const activeServices = snapshot.services.filter((s) => s.active);
  const activeProperties = snapshot.properties.filter((p) => p.active);

  const filteredProperties = useMemo(() => {
    if (propertyFilter === 'All') return activeProperties;
    if (propertyFilter === 'Saved') return activeProperties.filter((p) => savedIds.includes(p.id));
    return activeProperties.filter((p) => p.listingType === propertyFilter);
  }, [activeProperties, propertyFilter, savedIds]);

  const cleanPhone = business.phone.replace(/[^\d+]/g, '');
  const cleanWa = (business.whatsapp || business.phone).replace(/[^\d]/g, '');
  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    `${business.latitude || 30.793537},${business.longitude || 73.466032}`
  )}&z=15&output=embed`;

  const footerBg =
    design.footerStyle === 'charcoal'
      ? '#111827'
      : design.footerStyle === 'minimal'
      ? '#F1F5F9'
      : design.primaryColor;
  const footerLightText = design.footerStyle !== 'minimal';

  const cssVars = {
    '--pw-primary': design.primaryColor,
    '--pw-secondary': design.secondaryColor,
    '--pw-accent': design.accentColor,
    '--pw-bg': design.backgroundColor,
    '--pw-surface': design.surfaceColor,
    '--pw-text': design.textColor,
    '--pw-font-heading': `"${design.headingFont}", system-ui, sans-serif`,
    '--pw-font-body': `"${design.bodyFont}", system-ui, sans-serif`,
  } as React.CSSProperties;

  const headerIsSolid = design.headerStyle === 'solid' || scrolled || embeddedPreview;

  const renderSection = (key: SectionKey) => {
    switch (key) {
      case 'hero':
        return (
          <section
            key="hero"
            id="home"
            className="relative min-h-[600px] lg:min-h-[680px] flex items-center overflow-hidden"
            style={{ backgroundColor: design.primaryColor }}
          >
            <SafeImage
              src={snapshot.hero.backgroundImage}
              alt={`${business.name} luxury twilight property`}
              fallbackTitle={business.name}
              loading="eager"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            {/* Measured deep navy gradient scrim ensuring WCAG AA readability */}
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(95deg, ${design.primaryColor}F2 0%, ${design.primaryColor}D9 38%, ${design.primaryColor}55 72%, rgba(8,27,54,0.22) 100%)`,
              }}
            />
            <div
              className="absolute inset-x-0 top-0 h-32"
              style={{
                background: `linear-gradient(180deg, ${design.primaryColor}CC 0%, transparent 100%)`,
              }}
            />

            <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-28 pb-24 lg:pb-32">
              <div className="max-w-2xl">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-xs sm:text-sm font-semibold tracking-wider uppercase" style={{ color: design.accentColor }}>
                    {snapshot.hero.kicker}
                  </span>
                  <span className="h-px w-10 opacity-70" style={{ backgroundColor: design.accentColor }} />
                </div>

                <h1
                  className="font-display font-extrabold text-white tracking-tight leading-[1.08] text-balance"
                  style={{ fontSize: 'clamp(2.35rem, 4.5vw, 3.85rem)' }}
                >
                  {snapshot.hero.headingLine1}{' '}
                  <span style={{ color: design.accentColor }}>{snapshot.hero.headingAccent}</span>
                </h1>

                <p className="mt-5 text-base sm:text-lg text-white/85 leading-relaxed max-w-xl">
                  {snapshot.hero.subtitle}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => scrollToSection('properties')}
                    className={`inline-flex items-center gap-2 px-7 py-3.5 text-sm font-bold text-[#081B36] shadow-lg hover:brightness-95 transition-all cursor-pointer whitespace-nowrap ${btnRadius}`}
                    style={{ backgroundColor: design.accentColor }}
                  >
                    <span>{snapshot.hero.primaryCtaText}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('contact')}
                    className={`inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/35 backdrop-blur-xs transition-all cursor-pointer whitespace-nowrap ${btnRadius}`}
                  >
                    <Mail className="w-4 h-4" />
                    <span>{snapshot.hero.secondaryCtaText}</span>
                  </button>
                </div>

                <div className="mt-9 flex items-center gap-3 text-sm text-white/80">
                  <span className="inline-flex -space-x-2">
                    <span className="w-7 h-7 rounded-full border-2 border-[#081B36] bg-white/20 flex items-center justify-center text-white">
                      <Home className="w-3.5 h-3.5" />
                    </span>
                    <span className="w-7 h-7 rounded-full border-2 border-[#081B36] bg-white/20 flex items-center justify-center text-white">
                      <Building2 className="w-3.5 h-3.5" />
                    </span>
                    <span className="w-7 h-7 rounded-full border-2 border-[#081B36] bg-white/20 flex items-center justify-center text-white">
                      <MapPin className="w-3.5 h-3.5" />
                    </span>
                  </span>
                  <span>{snapshot.hero.trustCaption}</span>
                </div>
              </div>
            </div>

            {/* Subtle gold emblem badge matching reference bottom-right seal */}
            {snapshot.hero.showBadge && (
              <div className="hidden md:flex absolute bottom-20 right-10 lg:right-16 z-20 flex-col items-center justify-center w-28 h-28 rounded-full border-2 shadow-2xl"
                style={{
                  backgroundColor: design.primaryColor,
                  borderColor: design.accentColor,
                  boxShadow: `0 0 0 6px ${design.accentColor}26`,
                }}
              >
                <Award className="w-6 h-6 mb-1" style={{ color: design.accentColor }} />
                <span className="text-[11px] font-bold text-white uppercase tracking-wider leading-tight">
                  {snapshot.hero.badgeTitle}
                </span>
                <span className="text-[10px] text-white/80 leading-tight">{snapshot.hero.badgeSubtitle}</span>
              </div>
            )}

            {/* Curved / Angled / Straight bottom edge matching design studio */}
            {design.heroStyle === 'curved' && (
              <svg
                viewBox="0 0 1440 76"
                fill="none"
                preserveAspectRatio="none"
                className="absolute bottom-0 inset-x-0 w-full h-10 sm:h-14 md:h-[72px] pointer-events-none"
                aria-hidden="true"
              >
                <path
                  d="M0 76V38C280 0 620 4 980 42C1190 64 1340 52 1440 34V76H0Z"
                  fill={design.backgroundColor}
                />
              </svg>
            )}
            {design.heroStyle === 'angled' && (
              <svg
                viewBox="0 0 1440 64"
                fill="none"
                preserveAspectRatio="none"
                className="absolute bottom-0 inset-x-0 w-full h-10 md:h-14 pointer-events-none"
                aria-hidden="true"
              >
                <polygon points="0,64 1440,0 1440,64" fill={design.backgroundColor} />
              </svg>
            )}
          </section>
        );

      case 'services':
        return (
          <section key="services" id="services" className={`relative ${sectionPad} px-4 sm:px-6 lg:px-8 overflow-hidden`}>
            {/* Subtle architectural dot grids on outer edges */}
            <div className="hidden lg:block absolute top-10 left-0 w-36 h-36 bg-architectural-dots opacity-70 pointer-events-none" />
            <div className="hidden lg:block absolute bottom-10 right-0 w-36 h-36 bg-architectural-dots opacity-70 pointer-events-none" />

            <div className="relative max-w-7xl mx-auto">
              <div className="text-center max-w-2xl mx-auto mb-12">
                <div className="flex items-center justify-center gap-3 mb-2">
                  <span className="h-px w-8" style={{ backgroundColor: design.accentColor }} />
                  <span className="text-xs font-semibold tracking-wider uppercase" style={{ color: '#B87A14' }}>
                    {snapshot.servicesHeading.kicker}
                  </span>
                  <span className="h-px w-8" style={{ backgroundColor: design.accentColor }} />
                </div>
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight" style={{ color: design.primaryColor }}>
                  {snapshot.servicesHeading.title}{' '}
                  <span style={{ color: design.secondaryColor }}>{snapshot.servicesHeading.highlight}</span>
                </h2>
                <p className="text-slate-600 mt-2.5 text-[15px]">{snapshot.servicesHeading.subtitle}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {activeServices.map((srv) => {
                  const IconComp = SERVICE_ICONS[srv.icon] || Home;
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => handleInquireForService(srv)}
                      className={`group text-left p-6 border border-slate-200/80 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between cursor-pointer ${cardRadius}`}
                      style={{ backgroundColor: design.surfaceColor }}
                    >
                      <div>
                        <div className="flex justify-center mb-5">
                          <div
                            className="w-16 h-16 rounded-full flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
                            style={{ backgroundColor: srv.iconBg }}
                          >
                            <IconComp className="w-7 h-7" style={{ color: srv.iconColor }} />
                          </div>
                        </div>
                        <h3 className="text-lg font-bold text-center tracking-tight" style={{ color: design.primaryColor }}>
                          {srv.title}
                        </h3>
                        <p className="text-sm text-slate-600 text-center mt-2 leading-relaxed">{srv.summary}</p>
                      </div>

                      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-medium text-slate-500">
                        <span className="tabular-nums">{srv.durationMinutes} min consultation</span>
                        <span
                          className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center group-hover:border-transparent group-hover:text-white transition-colors"
                          style={{ color: design.secondaryColor }}
                        >
                          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        );

      case 'properties':
        return (
          <section
            key="properties"
            id="properties"
            className={`${sectionPad} px-4 sm:px-6 lg:px-8 border-t border-slate-200/60`}
            style={{ backgroundColor: '#EEF3FA' }}
          >
            <div className="max-w-7xl mx-auto">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="h-px w-8" style={{ backgroundColor: design.accentColor }} />
                    <span className="text-xs font-semibold tracking-wider uppercase" style={{ color: '#B87A14' }}>
                      {snapshot.propertiesHeading.kicker}
                    </span>
                  </div>
                  <h2 className="text-3xl md:text-4xl font-bold tracking-tight" style={{ color: design.primaryColor }}>
                    {snapshot.propertiesHeading.title}{' '}
                    <span style={{ color: design.secondaryColor }}>{snapshot.propertiesHeading.highlight}</span>
                  </h2>
                  <p className="text-slate-600 mt-2 text-sm max-w-xl">{snapshot.propertiesHeading.subtitle}</p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white rounded-xl border border-slate-200/80 shadow-xs">
                  {['All', 'For Sale', 'For Rent', 'Commercial', 'Investment', 'Saved'].map((tab) => {
                    const active = propertyFilter === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setPropertyFilter(tab)}
                        className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active ? 'text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                        style={active ? { backgroundColor: design.primaryColor } : undefined}
                      >
                        {tab === 'Saved' && savedIds.length > 0 ? `Saved (${savedIds.length})` : tab}
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredProperties.length === 0 ? (
                <div className={`p-12 text-center border border-slate-200 bg-white ${cardRadius}`}>
                  <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <h3 className="text-base font-semibold text-slate-800">
                    {propertyFilter === 'Saved' ? 'No saved properties yet' : 'No listings in this category'}
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    {propertyFilter === 'Saved'
                      ? 'Tap the heart icon on any property card to save it to your shortlist.'
                      : 'Select another filter or check back once the owner publishes more listings.'}
                  </p>
                  {propertyFilter !== 'All' && (
                    <button
                      type="button"
                      onClick={() => setPropertyFilter('All')}
                      className="mt-4 px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
                      style={{ backgroundColor: design.secondaryColor }}
                    >
                      Show All Properties
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {filteredProperties.map((prop) => {
                    const isSaved = savedIds.includes(prop.id);
                    const badgeBg =
                      prop.listingType === 'For Rent'
                        ? design.secondaryColor
                        : prop.listingType === 'Commercial'
                        ? '#5B3CC4'
                        : prop.listingType === 'Investment'
                        ? '#B87A14'
                        : '#0E8A58';

                    return (
                      <article
                        key={prop.id}
                        className={`group overflow-hidden border border-slate-200/80 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 flex flex-col ${cardRadius}`}
                        style={{ backgroundColor: design.surfaceColor }}
                      >
                        <div
                          className={`relative aspect-[4/3] overflow-hidden cursor-pointer ${
                            design.imageTreatment === 'framed' ? 'm-3 rounded-xl' : ''
                          }`}
                          onClick={() => handleOpenProperty(prop)}
                        >
                          <SafeImage
                            src={prop.imageUrl}
                            alt={prop.title}
                            fallbackTitle={prop.title}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#081B36]/85 via-transparent to-black/15" />

                          <span
                            className="absolute top-3 left-3 px-2.5 py-1 text-[11px] font-semibold text-white rounded-md shadow-sm"
                            style={{ backgroundColor: badgeBg }}
                          >
                            {prop.listingType}
                          </span>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSaveProperty(prop.id);
                            }}
                            aria-label={isSaved ? 'Remove from shortlist' : 'Save property'}
                            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/35 hover:bg-white text-white hover:text-rose-500 flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer"
                          >
                            <Heart className={`w-4 h-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
                          </button>

                          <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 text-white">
                            <span className="inline-flex items-center gap-1 text-xs text-white/95 truncate">
                              <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: design.accentColor }} />
                              <span className="truncate">{prop.location}</span>
                            </span>
                            <span className="text-sm font-bold tabular-nums whitespace-nowrap shrink-0">
                              {prop.priceDisplay}
                            </span>
                          </div>
                        </div>

                        <div className="p-4 flex-1 flex flex-col justify-between">
                          <div>
                            <button
                              type="button"
                              onClick={() => handleOpenProperty(prop)}
                              className="text-left w-full font-bold text-base tracking-tight hover:underline cursor-pointer"
                              style={{ color: design.primaryColor }}
                            >
                              {prop.title}
                            </button>
                            <div className="text-xs text-slate-500 mt-1">
                              {prop.isPlaceholder ? 'Editable sample · Confirm in office' : prop.listingType}
                            </div>
                          </div>

                          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <BedDouble className="w-3.5 h-3.5 text-slate-400" />
                              {prop.bedrooms != null ? `${prop.bedrooms} Beds` : 'Flexible'}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Bath className="w-3.5 h-3.5 text-slate-400" />
                              {prop.bathrooms != null ? `${prop.bathrooms} Baths` : '—'}
                            </span>
                            <span className="inline-flex items-center gap-1 truncate">
                              <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
                              {prop.areaLabel || 'Custom'}
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        );

      case 'ctaBanner':
        return (
          <section key="ctaBanner" className="py-10 md:py-14 px-4 sm:px-6 lg:px-8">
            <div
              className="max-w-7xl mx-auto relative overflow-hidden rounded-2xl shadow-xl min-h-[190px] flex items-center"
              style={{ backgroundColor: design.primaryColor }}
            >
              <SafeImage
                src={snapshot.ctaBanner.imageUrl}
                alt="Property keys ready for handover"
                fallbackTitle={snapshot.ctaBanner.heading}
                className="absolute inset-0 w-full h-full object-cover object-left"
              />
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(90deg, rgba(8,27,54,0.28) 0%, ${design.primaryColor}E6 38%, ${design.primaryColor}FA 100%)`,
                }}
              />
              <div className="relative z-10 w-full p-8 md:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="md:pl-48 lg:pl-64 max-w-2xl">
                  <div className="text-xs font-semibold tracking-wider uppercase mb-1.5" style={{ color: design.accentColor }}>
                    {snapshot.ctaBanner.kicker}
                  </div>
                  <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
                    {snapshot.ctaBanner.heading}
                  </h2>
                  <p className="text-sm text-white/80 mt-2">{snapshot.ctaBanner.subtitle}</p>
                </div>

                <button
                  type="button"
                  onClick={() => scrollToSection('contact')}
                  className={`inline-flex items-center gap-2 px-7 py-3.5 text-sm font-bold text-[#081B36] shadow-md hover:brightness-95 transition-all whitespace-nowrap shrink-0 cursor-pointer ${btnRadius}`}
                  style={{ backgroundColor: design.accentColor }}
                >
                  <span>{snapshot.ctaBanner.buttonText}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>
        );

      case 'about':
        return (
          <section key="about" id="about" className={`${sectionPad} px-4 sm:px-6 lg:px-8`}>
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-5">
                <div className={`h-full min-h-[300px] overflow-hidden shadow-lg border border-slate-200/80 ${cardRadius}`}>
                  <SafeImage
                    src={snapshot.about.imageUrl}
                    alt={`${business.name} architectural showcase`}
                    fallbackTitle={business.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="lg:col-span-7 flex flex-col justify-center">
                <div className="flex items-center gap-3 mb-2">
                  <span className="h-px w-8" style={{ backgroundColor: design.accentColor }} />
                  <span className="text-xs font-semibold tracking-wider uppercase" style={{ color: '#B87A14' }}>
                    {snapshot.about.kicker}
                  </span>
                </div>
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-balance" style={{ color: design.primaryColor }}>
                  {snapshot.about.heading}
                </h2>
                <p className="text-slate-600 mt-4 leading-relaxed text-[15px] max-w-2xl">{snapshot.about.body}</p>

                <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-slate-200">
                  {snapshot.about.highlights.map((h, i) => (
                    <div key={i}>
                      <h3 className="text-sm font-bold" style={{ color: design.primaryColor }}>
                        {h.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{h.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        );

      case 'whyChooseUs':
        return (
          <section
            key="whyChooseUs"
            className={`${sectionPad} px-4 sm:px-6 lg:px-8 border-y border-slate-200/70`}
            style={{ backgroundColor: design.surfaceColor }}
          >
            <div className="max-w-7xl mx-auto">
              <div className="text-center max-w-2xl mx-auto mb-12">
                <div className="flex items-center justify-center gap-3 mb-2">
                  <span className="h-px w-8" style={{ backgroundColor: design.accentColor }} />
                  <span className="text-xs font-semibold tracking-wider uppercase" style={{ color: '#B87A14' }}>
                    {snapshot.whyChooseUsHeading.kicker}
                  </span>
                  <span className="h-px w-8" style={{ backgroundColor: design.accentColor }} />
                </div>
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-balance" style={{ color: design.primaryColor }}>
                  {snapshot.whyChooseUsHeading.title}
                </h2>
                <p className="text-slate-600 mt-2.5 text-[15px]">{snapshot.whyChooseUsHeading.subtitle}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                {snapshot.whyChooseUs.map((item, idx) => {
                  const IconComp = WHY_ICONS[item.icon] || ShieldCheck;
                  return (
                    <div key={item.id} className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span
                          className="w-11 h-11 rounded-xl flex items-center justify-center"
                          style={{ backgroundColor: `${design.secondaryColor}14`, color: design.secondaryColor }}
                        >
                          <IconComp className="w-5 h-5" />
                        </span>
                        <span className="text-xs font-mono text-slate-400 tabular-nums">0{idx + 1}</span>
                      </div>
                      <h3 className="text-base font-bold" style={{ color: design.primaryColor }}>
                        {item.title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );

      case 'gallery':
        return (
          <section key="gallery" id="gallery" className={`${sectionPad} px-4 sm:px-6 lg:px-8`}>
            <div className="max-w-7xl mx-auto">
              <div className="text-center max-w-2xl mx-auto mb-10">
                <div className="flex items-center justify-center gap-3 mb-2">
                  <span className="h-px w-8" style={{ backgroundColor: design.accentColor }} />
                  <span className="text-xs font-semibold tracking-wider uppercase" style={{ color: '#B87A14' }}>
                    {snapshot.galleryHeading.kicker}
                  </span>
                  <span className="h-px w-8" style={{ backgroundColor: design.accentColor }} />
                </div>
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight" style={{ color: design.primaryColor }}>
                  {snapshot.galleryHeading.title}
                </h2>
                <p className="text-slate-600 mt-2 text-sm">{snapshot.galleryHeading.subtitle}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {snapshot.gallery.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLightboxImage(item)}
                    className={`group relative aspect-[4/3] overflow-hidden border border-slate-200/80 shadow-xs text-left cursor-pointer ${cardRadius}`}
                  >
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.altText}
                      fallbackTitle={item.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#081B36]/80 via-transparent to-transparent opacity-85 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                      <div className="text-[11px] text-white/80">{item.category}</div>
                      <div className="text-sm font-semibold truncate">{item.title}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>
        );

      case 'testimonials':
        return (
          <section key="testimonials" id="testimonials" className={`${sectionPad} px-4 sm:px-6 lg:px-8 border-t border-slate-200/60`} style={{ backgroundColor: design.surfaceColor }}>
            <div className="max-w-7xl mx-auto">
              <div className="text-center max-w-2xl mx-auto mb-10">
                <div className="flex items-center justify-center gap-3 mb-2">
                  <span className="h-px w-8" style={{ backgroundColor: design.accentColor }} />
                  <span className="text-xs font-semibold tracking-wider uppercase" style={{ color: '#B87A14' }}>
                    {snapshot.testimonialsHeading.kicker}
                  </span>
                  <span className="h-px w-8" style={{ backgroundColor: design.accentColor }} />
                </div>
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight" style={{ color: design.primaryColor }}>
                  {snapshot.testimonialsHeading.title}
                </h2>
                <p className="text-slate-600 mt-2 text-sm">{snapshot.testimonialsHeading.subtitle}</p>
              </div>

              {snapshot.testimonials.length === 0 ? (
                <div className={`max-w-2xl mx-auto p-8 text-center border border-dashed border-slate-300 bg-slate-50/70 ${cardRadius}`}>
                  <p className="text-sm font-medium text-slate-700">No verified client testimonials published yet.</p>
                  <p className="text-xs text-slate-500 mt-1.5">
                    Property World only displays verified client feedback. Check back soon for reviews from our clients.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {snapshot.testimonials.map((t) => (
                    <blockquote
                      key={t.id}
                      className={`p-6 border border-slate-200/80 shadow-xs bg-white flex flex-col justify-between ${cardRadius}`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-4xl leading-none font-serif shrink-0" style={{ color: design.accentColor }}>
                          “
                        </span>
                        <p className="text-sm text-slate-700 leading-relaxed pt-1">{t.quote}</p>
                      </div>
                      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-3">
                        {t.avatarUrl ? (
                          <SafeImage
                            src={t.avatarUrl}
                            alt={t.clientName}
                            fallbackTitle={t.clientName}
                            className="w-10 h-10 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <div
                            className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0"
                            style={{ backgroundColor: design.primaryColor }}
                          >
                            {t.clientName.slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="text-sm font-bold" style={{ color: design.primaryColor }}>
                            {t.clientName}
                          </div>
                          <div className="text-xs text-slate-500">{t.clientRole}</div>
                        </div>
                      </div>
                    </blockquote>
                  ))}
                </div>
              )}
            </div>
          </section>
        );

      case 'booking':
        return null;

      case 'contact':
        return (
          <section
            key="contact"
            id="contact"
            className={`${sectionPad} px-4 sm:px-6 lg:px-8 border-t border-slate-200/70`}
            style={{ backgroundColor: '#EEF3FA' }}
          >
            <div className="max-w-7xl mx-auto">
              <div className="text-center max-w-2xl mx-auto mb-12">
                <div className="flex items-center justify-center gap-3 mb-2">
                  <span className="h-px w-8" style={{ backgroundColor: design.accentColor }} />
                  <span className="text-xs font-semibold tracking-wider uppercase" style={{ color: '#B87A14' }}>
                    {snapshot.contactHeading.kicker}
                  </span>
                  <span className="h-px w-8" style={{ backgroundColor: design.accentColor }} />
                </div>
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight" style={{ color: design.primaryColor }}>
                  {snapshot.contactHeading.title}
                </h2>
                <p className="text-slate-600 mt-2 text-[15px]">{snapshot.contactHeading.subtitle}</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Left contact info & Google Maps */}
                <div className="lg:col-span-6 flex flex-col gap-5">
                  <div className={`p-6 border border-slate-200/80 shadow-xs space-y-4 ${cardRadius}`} style={{ backgroundColor: design.surfaceColor }}>
                    <div className="flex items-start gap-3">
                      <MapPin className="w-5 h-5 shrink-0 mt-0.5" style={{ color: design.secondaryColor }} />
                      <div>
                        <div className="text-xs font-semibold text-slate-500">Office Location</div>
                        <div className="text-sm font-medium text-slate-900 mt-0.5">{business.address}</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                      <div className="flex items-start gap-2.5">
                        <Phone className="w-4 h-4 shrink-0 mt-0.5" style={{ color: design.secondaryColor }} />
                        <div>
                          <div className="text-xs text-slate-500">Phone</div>
                          {business.phone && !business.phoneIsPlaceholder ? (
                            <a
                              href={`tel:${cleanPhone}`}
                              onClick={() => api.trackEvent('call_click', null, business.phone)}
                              className="text-sm font-semibold text-slate-900 hover:underline tabular-nums"
                            >
                              {business.phone}
                            </a>
                          ) : (
                            <div className="text-xs text-slate-500 font-medium">Available on inquiry</div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <Mail className="w-4 h-4 shrink-0 mt-0.5" style={{ color: design.secondaryColor }} />
                        <div>
                          <div className="text-xs text-slate-500">Email</div>
                          {business.email && !business.emailIsPlaceholder ? (
                            <a
                              href={`mailto:${business.email}`}
                              className="text-sm font-semibold text-slate-900 hover:underline break-all"
                            >
                              {business.email}
                            </a>
                          ) : (
                            <div className="text-xs text-slate-500 font-medium">Use message form</div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 pt-3 border-t border-slate-100 text-sm text-slate-600">
                      <Clock className="w-4 h-4 shrink-0" style={{ color: design.secondaryColor }} />
                      <span>{business.officeHours}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-2">
                      <a
                        href={safeHref(business.googleMapsUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => api.trackEvent('map_click', null, business.googleMapsUrl)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white transition-colors ${btnRadius}`}
                        style={{ backgroundColor: design.primaryColor }}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open in Google Maps</span>
                      </a>

                      {cleanWa && (
                        <a
                          href={`https://wa.me/${cleanWa}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => api.trackEvent('whatsapp_click', null, cleanWa)}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors ${btnRadius}`}
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={handleShareSite}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer ${btnRadius}`}
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>{shareCopied ? 'Link Copied' : 'Share'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Verified Google Maps pin iframe */}
                  <div className={`flex-1 min-h-[260px] overflow-hidden border border-slate-200 shadow-xs bg-slate-200 ${cardRadius}`}>
                    <iframe
                      title={`${business.name} Google Maps Location`}
                      src={mapEmbedUrl}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="w-full h-full min-h-[260px] border-0"
                    />
                  </div>
                </div>

                {/* Right Contact Inquiry Form */}
                <div className={`lg:col-span-6 p-6 sm:p-8 border border-slate-200/80 shadow-xs ${cardRadius}`} style={{ backgroundColor: design.surfaceColor }}>
                  <h3 className="text-xl font-bold" style={{ color: design.primaryColor }}>
                    Send Us a Message
                  </h3>
                  <p className="text-sm text-slate-600 mt-1 mb-6">
                    Ask about a listing, schedule a callback, or request property valuation guidance.
                  </p>

                  {inqSuccess && (
                    <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>Your inquiry has been received. Our team will respond shortly.</span>
                    </div>
                  )}
                  {inqError && (
                    <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{inqError}</span>
                    </div>
                  )}

                  <form onSubmit={handleInquirySubmit} className="space-y-4" noValidate>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="inq-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Name *
                        </label>
                        <input
                          id="inq-name"
                          type="text"
                          required
                          value={inqName}
                          onChange={(e) => setInqName(e.target.value)}
                          placeholder="Your name"
                          className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                        />
                      </div>
                      <div>
                        <label htmlFor="inq-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Phone (optional)
                        </label>
                        <input
                          id="inq-phone"
                          type="tel"
                          value={inqPhone}
                          onChange={(e) => setInqPhone(e.target.value)}
                          placeholder="Contact number"
                          className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="inq-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Email Address *
                      </label>
                      <input
                        id="inq-email"
                        type="email"
                        required
                        value={inqEmail}
                        onChange={(e) => setInqEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                      />
                    </div>

                    <div>
                      <label htmlFor="inq-subject" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Subject *
                      </label>
                      <input
                        id="inq-subject"
                        type="text"
                        required
                        value={inqSubject}
                        onChange={(e) => setInqSubject(e.target.value)}
                        placeholder="e.g. Commercial plaza inquiry"
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                      />
                    </div>

                    <div>
                      <label htmlFor="inq-message" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Message *
                      </label>
                      <textarea
                        id="inq-message"
                        rows={5}
                        required
                        value={inqMessage}
                        onChange={(e) => setInqMessage(e.target.value)}
                        placeholder="Share details about the property you are looking to buy, sell, or rent..."
                        className="w-full p-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={inqSubmitting}
                      className={`w-full inline-flex items-center justify-center gap-2 h-12 text-sm font-bold text-[#081B36] shadow-sm hover:brightness-95 disabled:opacity-60 transition-all cursor-pointer ${btnRadius}`}
                      style={{ backgroundColor: design.accentColor }}
                    >
                      {inqSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Sending Message...</span>
                        </>
                      ) : (
                        <>
                          <span>Send Message</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </section>
        );

      case 'faq':
        return (
          <section key="faq" id="faq" className={`${sectionPad} px-4 sm:px-6 lg:px-8`}>
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-10">
                <div className="flex items-center justify-center gap-3 mb-2">
                  <span className="h-px w-8" style={{ backgroundColor: design.accentColor }} />
                  <span className="text-xs font-semibold tracking-wider uppercase" style={{ color: '#B87A14' }}>
                    {snapshot.faqHeading.kicker}
                  </span>
                  <span className="h-px w-8" style={{ backgroundColor: design.accentColor }} />
                </div>
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight" style={{ color: design.primaryColor }}>
                  {snapshot.faqHeading.title}
                </h2>
                <p className="text-slate-600 mt-2 text-sm">{snapshot.faqHeading.subtitle}</p>
              </div>

              <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl bg-white overflow-hidden">
                {snapshot.faqs.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div key={faq.id}>
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                        className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer"
                        aria-expanded={isOpen}
                      >
                        <span className="text-sm sm:text-[15px] font-semibold" style={{ color: design.primaryColor }}>
                          {faq.question}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed">{faq.answer}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );

      case 'footer':
        return (
          <footer
            key="footer"
            className="relative overflow-hidden pt-14 pb-8 px-4 sm:px-6 lg:px-8"
            style={{ backgroundColor: footerBg, color: footerLightText ? '#E2E8F0' : '#0B1D3A' }}
          >
            {/* Subtle architectural skyline silhouette on bottom right matching reference */}
            {footerLightText && (
              <svg
                viewBox="0 0 260 120"
                className="hidden md:block absolute bottom-0 right-4 w-64 h-28 opacity-[0.07] pointer-events-none"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M10 120V60h22v60h8V35h26v85h6V72h18v48h10V18h28v102h8V48h24v72h10V28h20v92h10V58h24v62h12V40h22v80H10z" />
              </svg>
            )}

            <div className="relative max-w-7xl mx-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-10 border-b border-white/10">
                <div className="space-y-4">
                  <BrandMark name={business.name} accentColor={design.accentColor} lightText={footerLightText} />
                  <p className={`text-sm leading-relaxed ${footerLightText ? 'text-white/70' : 'text-slate-600'}`}>
                    {snapshot.footer.description}
                  </p>
                </div>

                <div>
                  <h4 className={`text-sm font-bold mb-4 ${footerLightText ? 'text-white' : 'text-[#0B1D3A]'}`}>
                    Quick Links
                  </h4>
                  <ul className={`space-y-2.5 text-sm ${footerLightText ? 'text-white/75' : 'text-slate-600'}`}>
                    <li>
                      <button type="button" onClick={() => scrollToSection('home')} className="hover:underline cursor-pointer">
                        Home
                      </button>
                    </li>
                    <li>
                      <button type="button" onClick={() => scrollToSection('properties')} className="hover:underline cursor-pointer">
                        Properties
                      </button>
                    </li>
                    <li>
                      <button type="button" onClick={() => scrollToSection('about')} className="hover:underline cursor-pointer">
                        About Us
                      </button>
                    </li>
                    <li>
                      <button type="button" onClick={() => scrollToSection('contact')} className="hover:underline cursor-pointer">
                        Contact
                      </button>
                    </li>
                  </ul>
                </div>

                <div>
                  <h4 className={`text-sm font-bold mb-4 ${footerLightText ? 'text-white' : 'text-[#0B1D3A]'}`}>
                    Our Services
                  </h4>
                  <ul className={`space-y-2.5 text-sm ${footerLightText ? 'text-white/75' : 'text-slate-600'}`}>
                    {activeServices.map((srv) => (
                      <li key={srv.id}>
                        <button
                          type="button"
                          onClick={() => handleInquireForService(srv)}
                          className="hover:underline cursor-pointer text-left"
                        >
                          {srv.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className={`text-sm font-bold mb-4 ${footerLightText ? 'text-white' : 'text-[#0B1D3A]'}`}>
                    Contact Us
                  </h4>
                  <ul className={`space-y-3 text-sm ${footerLightText ? 'text-white/75' : 'text-slate-600'}`}>
                    <li className="flex items-start gap-2.5">
                      <Phone className="w-4 h-4 shrink-0 mt-0.5" style={{ color: design.accentColor }} />
                      <span>{business.phone && !business.phoneIsPlaceholder ? business.phone : 'Available on inquiry'}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Mail className="w-4 h-4 shrink-0 mt-0.5" style={{ color: design.accentColor }} />
                      <span className="break-all">
                        {business.email && !business.emailIsPlaceholder ? business.email : 'Use contact form'}
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 shrink-0 mt-0.5" style={{ color: design.accentColor }} />
                      <a
                        href={safeHref(business.googleMapsUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:underline"
                      >
                        {business.locationLabel}
                      </a>
                    </li>
                  </ul>

                  <div className="flex items-center gap-2.5 mt-5">
                    {business.socialLinks.facebook && (
                      <a href={safeHref(business.socialLinks.facebook)} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
                        <Facebook className="w-4 h-4" />
                      </a>
                    )}
                    {business.socialLinks.instagram && (
                      <a href={safeHref(business.socialLinks.instagram)} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
                        <Instagram className="w-4 h-4" />
                      </a>
                    )}
                    {business.socialLinks.youtube && (
                      <a href={safeHref(business.socialLinks.youtube)} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
                        <Youtube className="w-4 h-4" />
                      </a>
                    )}
                    {business.socialLinks.linkedin && (
                      <a href={safeHref(business.socialLinks.linkedin)} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
                        <Linkedin className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className={`pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs ${footerLightText ? 'text-white/60' : 'text-slate-500'}`}>
                <div>{snapshot.footer.copyrightText}</div>
                <div className="flex items-center gap-4">
                  <button type="button" onClick={() => setLegalModal('privacy')} className="hover:underline cursor-pointer">
                    Privacy Policy
                  </button>
                  <span aria-hidden="true">|</span>
                  <button type="button" onClick={() => setLegalModal('terms')} className="hover:underline cursor-pointer">
                    Terms & Conditions
                  </button>
                </div>
              </div>
            </div>
          </footer>
        );

      default:
        return null;
    }
  };

  return (
    <div style={cssVars} className="min-h-screen w-full overflow-x-hidden" data-preview={embeddedPreview ? 'true' : 'false'}>
      {/* Top Navigation Bar (Strict 3-zone contract) */}
      <header
        className={`${embeddedPreview ? 'relative' : 'fixed inset-x-0 top-0'} z-40 transition-all duration-200 ${headerIsSolid ? 'shadow-md' : ''}`}
        style={{
          backgroundColor: headerIsSolid ? design.primaryColor : 'transparent',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => scrollToSection('home')}
            className="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded"
            aria-label={`${business.name} Home`}
          >
            <BrandMark name={business.name} accentColor={design.accentColor} compact={embeddedPreview} />
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-white/90" aria-label="Primary navigation">
            <button type="button" onClick={() => scrollToSection('home')} className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              Home
            </button>
            <button type="button" onClick={() => scrollToSection('properties')} className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              Properties
            </button>
            <button type="button" onClick={() => scrollToSection('services')} className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              Services
            </button>
            <button type="button" onClick={() => scrollToSection('about')} className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              About Us
            </button>
            <button type="button" onClick={() => scrollToSection('contact')} className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              Contact
            </button>
          </nav>

          {/* Zone 3: TikTok icon link + Primary CTA button + mobile menu trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="https://www.tiktok.com/@flarioncreater"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow on TikTok"
              title="TikTok"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 flex items-center justify-center transition-colors shrink-0"
            >
              <TikTokIcon className="w-4 h-4" />
            </a>

            {business.phone && !business.phoneIsPlaceholder ? (
              <a
                href={`tel:${cleanPhone}`}
                onClick={() => api.trackEvent('call_click', null, business.phone)}
                className={`hidden sm:inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-[#081B36] shadow-sm hover:brightness-95 transition-all whitespace-nowrap shrink-0 ${btnRadius}`}
                style={{ backgroundColor: design.accentColor }}
              >
                <Phone className="w-3.5 h-3.5" />
                <span className="tabular-nums">{business.phone}</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => scrollToSection('contact')}
                className={`hidden sm:inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-[#081B36] shadow-sm hover:brightness-95 transition-all whitespace-nowrap shrink-0 cursor-pointer ${btnRadius}`}
                style={{ backgroundColor: design.accentColor }}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Contact Us</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden w-10 h-10 rounded-lg text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-white/10 px-4 py-4 space-y-2 shadow-xl" style={{ backgroundColor: design.primaryColor }}>
            {[
              { id: 'home', label: 'Home' },
              { id: 'properties', label: 'Properties' },
              { id: 'services', label: 'Services' },
              { id: 'about', label: 'About Us' },
              { id: 'gallery', label: 'Gallery' },
              { id: 'contact', label: 'Contact' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="block w-full text-left px-3 py-2.5 text-sm font-medium text-white/90 hover:bg-white/10 rounded-lg cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Main dynamic section stack */}
      <main style={{ backgroundColor: design.backgroundColor }}>
        {orderedSections.map((sec) => renderSection(sec.key))}
      </main>

      {/* Property Details Modal */}
      <PropertyModal
        property={selectedProperty}
        isSaved={selectedProperty ? savedIds.includes(selectedProperty.id) : false}
        onToggleSave={toggleSaveProperty}
        onClose={() => setSelectedProperty(null)}
        onInquireProperty={handleInquireForProperty}
        accentColor={design.accentColor}
        secondaryColor={design.secondaryColor}
      />

      {/* Gallery Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxImage(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="relative max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label="Close image preview"
              className="absolute -top-12 right-0 text-white hover:text-amber-300 flex items-center gap-1.5 text-sm font-medium cursor-pointer"
            >
              <span>Close</span>
              <X className="w-5 h-5" />
            </button>
            <SafeImage
              src={lightboxImage.imageUrl}
              alt={lightboxImage.altText}
              fallbackTitle={lightboxImage.title}
              loading="eager"
              className="w-full max-h-[78vh] object-contain rounded-xl bg-black"
            />
            <div className="mt-3 text-center text-white">
              <div className="font-semibold">{lightboxImage.title}</div>
              {lightboxImage.caption && <div className="text-xs text-white/75 mt-1">{lightboxImage.caption}</div>}
            </div>
          </div>
        </div>
      )}

      {/* Privacy / Terms Modal */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081B36]/70 p-4"
          onClick={() => setLegalModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold" style={{ color: design.primaryColor }}>
                {legalModal === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
              </h3>
              <button type="button" onClick={() => setLegalModal(null)} className="text-slate-500 hover:text-slate-800 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {legalModal === 'privacy' ? snapshot.footer.privacyNote : snapshot.footer.termsNote}
            </p>
            <div className="text-right pt-2">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
                style={{ backgroundColor: design.primaryColor }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
