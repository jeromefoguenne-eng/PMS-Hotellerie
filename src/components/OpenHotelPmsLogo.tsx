import React from 'react';
import logoImg from '../assets/logo-openhotelpms.jpg';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
}

export const OpenHotelPmsLogo: React.FC<LogoProps> = ({ size = 'md' }) => {
  const heightClass =
    size === 'sm'
      ? 'h-9 sm:h-10'
      : size === 'lg'
      ? 'h-12 sm:h-14'
      : 'h-10 sm:h-11';

  return (
    <div className="inline-flex items-center select-none shrink-0">
      <img
        src={logoImg}
        alt="OpenHotelPMS Logo"
        className={`${heightClass} w-auto max-w-[210px] sm:max-w-[260px] object-contain`}
      />
    </div>
  );
};
