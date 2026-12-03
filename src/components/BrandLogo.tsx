import React from 'react';

export interface LogoDisplayProps {
  size?: string;
  textSize?: string;
  logoBase64?: string;
  className?: string;
}

export const LogoDisplay: React.FC<LogoDisplayProps> = ({ 
  size = "w-10 h-10", 
  textSize = "text-xl",
  logoBase64,
  className = ""
}) => {
  const resolvedLogo = logoBase64 || (() => {
    try {
      const saved = localStorage.getItem("FUN_CLUB_ADMIN");
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.logoBase64 || "";
      }
    } catch (e) {}
    return "";
  })();

  return (
    <div 
      className={`${size} bg-transparent flex items-center justify-center overflow-hidden flex-shrink-0 ${className}`}
    >
      {resolvedLogo ? (
        <img 
          src={resolvedLogo} 
          className="w-full h-full object-contain p-0.5" 
          alt="Fun Club Logo" 
        />
      ) : (
        <div className="w-full h-full rounded-xl bg-gradient-to-b from-[#FFE896] to-[#D4AF37] flex items-center justify-center shadow-[0_0_15px_rgba(212,175,55,0.5)]">
          <span className={`${textSize} font-black text-black leading-none select-none`}>★</span>
        </div>
      )}
    </div>
  );
};

interface BrandLogoProps {
  className?: string;
  textClassName?: string;
  size?: 'sm' | 'md' | 'lg';
  logoBase64?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ 
  className = '', 
  textClassName = 'font-extrabold text-white tracking-wider font-display',
  size = 'md',
  logoBase64
}) => {
  const iconSize = size === 'sm' ? 'w-6 h-6 rounded-lg' : size === 'lg' ? 'w-10 h-10 rounded-xl' : 'w-8 h-8 rounded-xl';
  const textIcon = size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-lg' : 'text-sm';
  return (
    <div className={`flex items-center gap-2 select-none ${className}`}>
      <LogoDisplay size={iconSize} textSize={textIcon} logoBase64={logoBase64} />
      <span className={textClassName}>FUN CLUB</span>
    </div>
  );
};

