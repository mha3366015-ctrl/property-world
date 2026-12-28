import React, { useEffect } from 'react';
import { Bath, BedDouble, CheckCircle2, Heart, Mail, MapPin, Maximize2, X } from 'lucide-react';
import type { PropertyItem } from '../shared/types.ts';
import { SafeImage } from './SafeImage.tsx';

interface PropertyModalProps {
  property: PropertyItem | null;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onClose: () => void;
  onInquireProperty: (property: PropertyItem) => void;
  accentColor: string;
  secondaryColor: string;
}

export const PropertyModal: React.FC<PropertyModalProps> = ({
  property,
  isSaved,
  onToggleSave,
  onClose,
  onInquireProperty,
  accentColor,
  secondaryColor,
}) => {
  useEffect(() => {
    if (!property) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [property, onClose]);

  if (!property) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081B36]/70 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="property-modal-title"
    >
      <div
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900">
          <SafeImage
            src={property.imageUrl}
            alt={property.title}
            fallbackTitle={property.title}
            loading="eager"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#081B36]/80 via-transparent to-black/25" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close property details"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/95 text-[#081B36] flex items-center justify-center hover:bg-white transition-colors shadow-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(property.id)}
            aria-label={isSaved ? 'Remove from saved properties' : 'Save property'}
            className="absolute top-4 left-4 w-10 h-10 rounded-full bg-white/95 text-[#081B36] flex items-center justify-center hover:bg-white transition-colors shadow-md cursor-pointer"
          >
            <Heart className={`w-5 h-5 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
          </button>

          <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-3 text-white">
            <div>
              <div className="text-xs font-medium tracking-wide text-white/90 mb-1">
                {property.listingType}
                {property.isPlaceholder ? ' · Sample Listing' : ''}
              </div>
              <h2 id="property-modal-title" className="text-2xl md:text-3xl font-bold tracking-tight">
                {property.title}
              </h2>
              <div className="flex items-center gap-1.5 text-sm text-white/90 mt-1">
                <MapPin className="w-4 h-4" style={{ color: accentColor }} />
                <span>{property.location}</span>
              </div>
            </div>
            <div className="text-2xl font-bold tabular-nums" style={{ color: accentColor }}>
              {property.priceDisplay}
            </div>
          </div>
        </div>

        <div className="p-6 md:p-8 space-y-6">
          <div className="grid grid-cols-3 gap-4 pb-6 border-b border-slate-200 text-sm">
            <div className="flex items-center gap-2.5 text-slate-700">
              <BedDouble className="w-5 h-5 shrink-0" style={{ color: secondaryColor }} />
              <div>
                <div className="text-xs text-slate-500">Bedrooms</div>
                <div className="font-semibold tabular-nums">{property.bedrooms ?? 'On Inquiry'}</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <Bath className="w-5 h-5 shrink-0" style={{ color: secondaryColor }} />
              <div>
                <div className="text-xs text-slate-500">Bathrooms</div>
                <div className="font-semibold tabular-nums">{property.bathrooms ?? 'On Inquiry'}</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <Maximize2 className="w-5 h-5 shrink-0" style={{ color: secondaryColor }} />
              <div>
                <div className="text-xs text-slate-500">Area</div>
                <div className="font-semibold tabular-nums">{property.areaLabel || 'Custom Size'}</div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#081B36] mb-2">Overview</h3>
            <p className="text-slate-600 leading-relaxed text-[15px]">{property.description}</p>
          </div>

          {property.features.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-[#081B36] mb-3">Key Highlights</h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {property.features.map((feat, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: secondaryColor }} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {property.isPlaceholder && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900">
              Notice: This is an editable sample listing. Exact pricing, measurements, and live availability should be confirmed directly with the agency before making a decision.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onInquireProperty(property);
              }}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-[#081B36] rounded-full shadow-sm hover:brightness-95 transition-all cursor-pointer"
              style={{ backgroundColor: accentColor }}
            >
              <Mail className="w-4 h-4" />
              <span>Inquire About Property</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
