import React from 'react';

/**
 * Premium SVG Hologram Logo for Ghost Agent
 * 
 * INSPIRED BY: Snapchat minimalist style + modern tech aesthetic
 * 
 * CONCEPTUAL DESIGN:
 * - CLEAN GEOMETRIC GHOST: Modern, minimalist sheet-like silhouette
 * - BOLD EYES: Intelligent, aware, ready to generate code
 * - FLOWING OUTLINE: Premium, ethereal, holographic appearance
 * - NEON HOLOGRAM: Multi-colored gradient layers create tech elegance
 * 
 * MEANING: 
 * "A sophisticated AI agent (ghost) that watches your code needs
 *  and manifests solutions with intelligence and precision"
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
        {/* Primary gradients for ghost body */}
        <linearGradient id="ghost-primary" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#DB2777" />
        </linearGradient>

        <linearGradient id="ghost-accent" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0891B2" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>

        {/* Holographic glow */}
        <filter id="hologram-glow">
          <feGaussianBlur stdDeviation="1.2" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id="sharp-glow">
          <feGaussianBlur stdDeviation="0.8" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* HOLOGRAPHIC AURA - Outer layers for dimensional depth */}
      <circle cx="50" cy="50" r="48" stroke="url(#ghost-accent)" strokeWidth="0.6" opacity="0.15" />
      <circle cx="50" cy="50" r="45" stroke="url(#ghost-primary)" strokeWidth="0.6" opacity="0.2" />

      {/* MAIN GHOST BODY - Clean geometric sheet shape */}
      <g filter="url(#hologram-glow)">
        {/* Ghost silhouette - rounded square with wavy tail */}
        <path
          d="M 35 28 L 65 28 Q 68 28 68 31 L 68 48 Q 68 52 65 54 L 60 58 L 62 62 Q 62 65 60 65 L 58 65 Q 56 65 55 62 L 52 58 L 50 58 L 48 58 L 45 62 Q 44 65 42 65 L 40 65 Q 38 65 38 62 L 40 58 L 35 54 Q 32 52 32 48 L 32 31 Q 32 28 35 28 Z"
          fill="url(#ghost-primary)"
          opacity="0.9"
        />

        {/* LEFT EYE - Expressive, intelligent */}
        <circle cx="42" cy="38" r="2.8" fill="#FACC15" opacity="0.95" />

        {/* RIGHT EYE - Matching expression */}
        <circle cx="58" cy="38" r="2.8" fill="#FACC15" opacity="0.95" />

        {/* PUPIL/CORE - Cyan accent for depth */}
        <circle cx="42" cy="38" r="1.2" fill="url(#ghost-accent)" opacity="0.8" />
        <circle cx="58" cy="38" r="1.2" fill="url(#ghost-accent)" opacity="0.8" />

        {/* SMILE ACCENT - Subtle code-like marking */}
        <path
          d="M 44 48 Q 50 50 56 48"
          stroke="url(#ghost-accent)"
          strokeWidth="0.9"
          opacity="0.6"
          strokeLinecap="round"
        />
      </g>

      {/* HOLOGRAPHIC OUTLINE - Accent layer for premium look */}
      <g filter="url(#sharp-glow)">
        {/* Ghost outline in cyan for dimensional effect */}
        <path
          d="M 35 28 L 65 28 Q 68 28 68 31 L 68 48 Q 68 52 65 54 L 60 58 L 62 62 Q 62 65 60 65 L 58 65 Q 56 65 55 62 L 52 58 L 50 58 L 48 58 L 45 62 Q 44 65 42 65 L 40 65 Q 38 65 38 62 L 40 58 L 35 54 Q 32 52 32 48 L 32 31 Q 32 28 35 28 Z"
          stroke="url(#ghost-accent)"
          strokeWidth="0.7"
          opacity="0.4"
        />
      </g>

      {/* ENERGY SPARKLES - Tech markers */}
      {/* Top sparkle */}
      <circle cx="50" cy="22" r="0.8" fill="#FACC15" opacity="0.6" />
      {/* Side sparkles */}
      <circle cx="72" cy="50" r="0.7" fill="url(#ghost-accent)" opacity="0.5" />
      <circle cx="28" cy="50" r="0.7" fill="#DB2777" opacity="0.5" />
      {/* Bottom sparkles */}
      <circle cx="45" cy="75" r="0.6" fill="#7C3AED" opacity="0.4" />
      <circle cx="55" cy="75" r="0.6" fill="#06B6D4" opacity="0.4" />
    </svg>
  );
};

export default HologramLogo;
