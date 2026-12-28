import React from 'react';

interface BrandMarkProps {
  name: string;
  accentColor?: string;
  lightText?: boolean;
  compact?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  name,
  accentColor = '#F2B94B',
  lightText = true,
  compact = false,
}) => {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width={compact ? 30 : 36}
        height={compact ? 30 : 36}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M6 34V18L13 13V34M13 34V9L20 5V34M20 34V12L28 17V34M28 34V21L34 24V34"
          stroke={accentColor}
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M4 34H36" stroke={accentColor} strokeWidth="2.3" strokeLinecap="round" />
        <path d="M16.5 14V18M16.5 22V26M23.5 18V22M23.5 26V29" stroke={accentColor} strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span
        className={`font-display font-bold tracking-tight ${compact ? 'text-lg' : 'text-xl'} ${
          lightText ? 'text-white' : 'text-[#0B1D3A]'
        }`}
      >
        {name}
      </span>
    </span>
  );
};
