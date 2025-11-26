import React from 'react';

/**
 * Premium SVG Hologram Logo for Ghost Agent
 * Uses locked neon colors: Purple, Cyan, Pink
 * Creates 3D hologram effect with layered elements
 */
export const HologramLogo = ({ className = 'h-5 w-5' }) => {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Gradient definitions for hologram effect */}
        <linearGradient id="hologram-purple" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>

        <linearGradient id="hologram-cyan" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0891B2" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>

        <linearGradient id="hologram-pink" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#DB2777" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>

        {/* Glow filters */}
        <filter id="glow-purple" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id="glow-cyan" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id="glow-pink" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Layer 1: Back hologram ring (Cyan) - creates depth */}
      <circle
        cx="50"
        cy="50"
        r="42"
        stroke="url(#hologram-cyan)"
        strokeWidth="1.5"
        opacity="0.4"
        filter="url(#glow-cyan)"
      />

      {/* Layer 2: Middle hologram ring (Purple) */}
      <circle
        cx="50"
        cy="50"
        r="35"
        stroke="url(#hologram-purple)"
        strokeWidth="1.5"
        opacity="0.6"
        filter="url(#glow-purple)"
      />

      {/* Layer 3: Inner hologram ring (Pink) - foreground */}
      <circle
        cx="50"
        cy="50"
        r="28"
        stroke="url(#hologram-pink)"
        strokeWidth="1.5"
        opacity="0.8"
        filter="url(#glow-pink)"
      />

      {/* Central element: Geometric crystal */}
      <g filter="url(#glow-purple)">
        {/* Top triangle (Purple) */}
        <polygon
          points="50,22 60,38 40,38"
          fill="url(#hologram-purple)"
          opacity="0.9"
        />

        {/* Middle square (Cyan accent) */}
        <rect
          x="42"
          y="40"
          width="16"
          height="16"
          fill="url(#hologram-cyan)"
          opacity="0.8"
          rx="2"
        />

        {/* Bottom triangle (Pink) */}
        <polygon
          points="50,78 60,62 40,62"
          fill="url(#hologram-pink)"
          opacity="0.9"
        />
      </g>

      {/* Hologram grid lines for technical feel */}
      <g stroke="url(#hologram-purple)" strokeWidth="0.8" opacity="0.3">
        <line x1="30" y1="50" x2="70" y2="50" />
        <line x1="50" y1="30" x2="50" y2="70" />
      </g>

      {/* Accent sparkles (Yellow for premium feel) */}
      <circle cx="65" cy="35" r="2" fill="#FACC15" opacity="0.7" />
      <circle cx="35" cy="65" r="2" fill="#FACC15" opacity="0.7" />
      <circle cx="65" cy="65" r="1.5" fill="#0891B2" opacity="0.6" />
    </svg>
  );
};

export default HologramLogo;
