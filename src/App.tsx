/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { PublicWebsite } from './components/PublicWebsite.tsx';
import { api } from './lib/api.ts';
import { createDefaultSnapshot, DEFAULT_BOOKING_RULES } from './shared/defaultSite.ts';
import type { PublicSiteResponse } from './shared/types.ts';

function buildFallbackSite(): PublicSiteResponse {
  return {
    snapshot: createDefaultSnapshot(),
    versionNumber: 1,
    publishedAt: null,
    bookingRules: { ...DEFAULT_BOOKING_RULES },
  };
}

export default function App() {
  const [siteData, setSiteData] = useState<PublicSiteResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadPublished = useCallback(async () => {
    try {
      const res = await api.getPublishedSite();
      if (res?.snapshot?.design && res?.snapshot?.business) {
        setSiteData(res);
      } else {
        setSiteData(buildFallbackSite());
      }
    } catch {
      // Gracefully render the full Property World storefront using shared defaults
      // on static hosts (such as Cloudflare Pages) with no backend API.
      setSiteData(buildFallbackSite());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPublished();
  }, [loadPublished]);

  // Dynamic document SEO + Schema.org RealEstateAgent JSON-LD (no fake ratings)
  useEffect(() => {
    if (!siteData?.snapshot?.seo || !siteData?.snapshot?.business) return;
    const { seo, business } = siteData.snapshot;
    document.title = seo.pageTitle || business.name;

    const setMeta = (selector: string, attr: string, val: string) => {
      let el = document.querySelector(selector);
      if (!el && attr === 'content') {
        el = document.createElement('meta');
        if (selector.includes('property=')) {
          const prop = selector.match(/property="([^"]+)"/)?.[1];
          if (prop) el.setAttribute('property', prop);
        } else {
          const name = selector.match(/name="([^"]+)"/)?.[1];
          if (name) el.setAttribute('name', name);
        }
        document.head.appendChild(el);
      }
      el?.setAttribute(attr, val);
    };

    setMeta('meta[name="description"]', 'content', seo.metaDescription);
    setMeta('meta[name="keywords"]', 'content', seo.keywords);
    setMeta('meta[property="og:title"]', 'content', seo.pageTitle);
    setMeta('meta[property="og:description"]', 'content', seo.metaDescription);

    const scriptId = 'pw-jsonld-schema';
    let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    const schema: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'RealEstateAgent',
      name: business.name,
      description: seo.metaDescription,
      url: seo.canonicalUrl || window.location.origin,
      areaServed: business.locationLabel,
      hasMap: business.googleMapsUrl,
      geo: {
        '@type': 'GeoCoordinates',
        latitude: business.latitude,
        longitude: business.longitude,
      },
    };
    if (business.phone && !business.phoneIsPlaceholder) schema.telephone = business.phone;
    if (business.email && !business.emailIsPlaceholder) schema.email = business.email;
    if (!business.addressIsPlaceholder) schema.address = business.address;
    scriptEl.textContent = JSON.stringify(schema);
  }, [siteData]);

  if (loading || !siteData) {
    return (
      <div className="min-h-screen bg-[#081B36] flex items-center justify-center text-white">
        <Loader2 className="w-8 h-8 animate-spin text-[#F2B94B]" />
      </div>
    );
  }

  return <PublicWebsite snapshot={siteData.snapshot} />;
}
