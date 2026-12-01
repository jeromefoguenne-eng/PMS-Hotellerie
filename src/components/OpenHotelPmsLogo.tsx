import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  darkText?: boolean;
}

export const OpenHotelPmsLogo: React.FC<LogoProps> = ({
  size = 'md',
  darkText = false,
}) => {
  const iconDim = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-3 select-none shrink-0">
      <div className="relative">
        <div className="absolute -inset-1 rounded-2xl bg-gradient-to-tr from-indigo-500 via-violet-500 to-cyan-400 opacity-35 blur-sm" />
        <svg
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`relative ${iconDim} shrink-0 drop-shadow-md`}
          aria-label="OpenHotelPMS Logo"
        >
          <defs>
            <linearGradient id="modernBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#312E81" />
              <stop offset="55%" stopColor="#4F46E5" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
            <linearGradient id="accentGlow" x1="12" y1="12" x2="36" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#5EEAD4" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#modernBg)" />
          <rect x="2.75" y="2.75" width="42.5" height="42.5" rx="12.25" stroke="white" strokeOpacity="0.28" strokeWidth="1.5" />
          {/* Modern Stylized Arch & Room Key */}
          <path
            d="M14 34V20C14 15.5817 17.5817 12 22 12H26C30.4183 12 34 15.5817 34 20V34"
            stroke="white"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* Mews Timeline Bars */}
          <rect x="18.5" y="18.5" width="11" height="3" rx="1.5" fill="url(#accentGlow)" />
          <rect x="18.5" y="24" width="7.5" height="3" rx="1.5" fill="white" fillOpacity="0.92" />
          <rect x="18.5" y="29.5" width="11" height="3" rx="1.5" fill="white" fillOpacity="0.65" />
          <circle cx="29" cy="25.5" r="1.8" fill="#5EEAD4" />
        </svg>
      </div>

      <div className="leading-none">
        <div
          className={`font-extrabold tracking-tight ${textSize} ${
            darkText ? 'text-slate-900' : 'text-white'
          }`}
        >
          Open<span className="bg-gradient-to-r from-indigo-500 to-cyan-500 bg-clip-text text-transparent">Hotel</span>PMS
        </div>
        {size !== 'sm' && (
          <div
            className={`text-[10px] font-semibold tracking-wider uppercase mt-1 ${
              darkText ? 'text-slate-500' : 'text-cyan-300/90'
            }`}
          >
            Hospitality Cloud • Style Mews
          </div>
        )}
      </div>
    </div>
  );
};
