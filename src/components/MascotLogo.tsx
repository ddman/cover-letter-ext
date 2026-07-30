import React from 'react';

interface MascotLogoProps {
  size?: number;
  animated?: boolean;
}

export const MascotLogo: React.FC<MascotLogoProps> = ({ size = 36, animated = true }) => {
  return (
    <div 
      className={`mascot-logo-container ${animated ? 'animate-bounce-subtle' : ''}`}
      style={{ width: size, height: size, position: 'relative' }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="mascotBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="50%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
          <linearGradient id="capyBody" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Glow backdrop circle */}
        <circle cx="50" cy="50" r="45" fill="url(#mascotBg)" filter="url(#glow)" opacity="0.85" />

        {/* Capybara Body */}
        <ellipse cx="50" cy="54" rx="30" ry="24" fill="url(#capyBody)" />
        
        {/* Ears */}
        <ellipse cx="28" cy="34" rx="6" ry="8" fill="#92400E" transform="rotate(-15 28 34)" />
        <ellipse cx="72" cy="34" rx="6" ry="8" fill="#92400E" transform="rotate(15 72 34)" />
        <ellipse cx="28" cy="35" rx="3" ry="5" fill="#FDE68A" transform="rotate(-15 28 35)" />
        <ellipse cx="72" cy="35" rx="3" ry="5" fill="#FDE68A" transform="rotate(15 72 35)" />

        {/* Snout */}
        <ellipse cx="50" cy="58" rx="14" ry="10" fill="#FDE68A" />

        {/* Eyes (Happy Closed Curves) */}
        <path d="M 36 46 Q 40 40 44 46" stroke="#451A03" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        <path d="M 56 46 Q 60 40 64 46" stroke="#451A03" strokeWidth="3.5" strokeLinecap="round" fill="none" />

        {/* Cute Nose */}
        <ellipse cx="50" cy="54" rx="5" ry="3.5" fill="#451A03" />

        {/* Cheeks */}
        <circle cx="34" cy="54" r="4" fill="#F43F5E" opacity="0.6" />
        <circle cx="66" cy="54" r="4" fill="#F43F5E" opacity="0.6" />

        {/* AI Sparkle Star on Top */}
        <path
          d="M 74 18 L 76 24 L 82 26 L 76 28 L 74 34 L 72 28 L 66 26 L 72 24 Z"
          fill="#FDE047"
        />
        <path
          d="M 22 22 L 23.5 26.5 L 28 28 L 23.5 29.5 L 22 34 L 20.5 29.5 L 16 28 L 20.5 26.5 Z"
          fill="#38BDF8"
        />
      </svg>
    </div>
  );
};
