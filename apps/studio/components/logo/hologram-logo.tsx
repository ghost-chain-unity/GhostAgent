import React from 'react';

/**
 * Premium SVG Hologram Logo for Ghost Agent
 * 
 * INSPIRATION: Perplexity AI minimal aesthetic + premium ethereal concept
 * 
 * CONCEPTUAL DESIGN:
 * - ROTATING GEOMETRIC LENS: Represents an intelligent agent "watching", scanning code
 * - HEXAGONAL STRUCTURE: Tech/AI/network concept (not ghost, but ethereal presence)
 * - LAYERED TRANSPARENCY: Dimensional depth, invisible yet present
 * - NEGATIVE SPACE: The actual shape suggests presence through absence
 * 
 * MEANING:
 * "A sophisticated AI agent that observes and understands your code
 *  with intelligent precision and ethereal presence"
 * 
 * STYLE: Minimalist geometric + holographic neon gradient
 * INSPIRATION: Perplexity AI, Linear, Anthropic (invisible intelligence brands)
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
        {/* Holographic gradients */}
        <linearGradient id="lens-primary" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="50%" stopColor="#DB2777" />
          <stop offset="100%" stopColor="#0891B2" />
        </linearGradient>

        <linearGradient id="lens-accent" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0891B2" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>

        {/* Glow effects */}
        <filter id="core-glow">
          <feGaussianBlur stdDeviation="1.5" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id="subtle-glow">
          <feGaussianBlur stdDeviation="0.8" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Animation for rotating effect */}
        <style>
          {`
            @keyframes rotate {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
            .rotating-logo {
              animation: rotate 20s linear infinite;
              transform-origin: center;
              opacity: 0.8;
            }
            .rotating-logo:hover {
              animation: rotate 8s linear infinite;
              opacity: 1;
            }
          `}
        </style>
      </defs>

      {/* OUTER HOLOGRAPHIC RING - Dimensional aura */}
      <circle
        cx="50"
        cy="50"
        r="48"
        stroke="url(#lens-accent)"
        strokeWidth="0.5"
        opacity="0.15"
      />

      {/* ROTATING HEXAGON LENS - Main element (invisible agent concept) */}
      <g className="rotating-logo" filter="url(#core-glow)">
        {/* Hexagon outer ring */}
        <polygon
          points="50,18 75,32 75,60 50,74 25,60 25,32"
          fill="none"
          stroke="url(#lens-primary)"
          strokeWidth="1.2"
          opacity="0.8"
        />

        {/* Hexagon inner structure - negative space */}
        <polygon
          points="50,28 68,37 68,55 50,64 32,55 32,37"
          fill="none"
          stroke="url(#lens-accent)"
          strokeWidth="0.8"
          opacity="0.5"
        />

        {/* Central core - the "eye" watching code */}
        <circle cx="50" cy="46" r="4.5" fill="url(#lens-primary)" opacity="0.7" />
        <circle cx="50" cy="46" r="2.5" fill="#FACC15" opacity="0.9" />
      </g>

      {/* SUBTLE CONNECTION NODES - AI network presence */}
      <g opacity="0.4" filter="url(#subtle-glow)">
        {/* Top-left node */}
        <circle cx="25" cy="25" r="1" fill="url(#lens-accent)" />
        <line x1="32" y1="32" x2="25" y2="25" stroke="url(#lens-primary)" strokeWidth="0.5" />

        {/* Top-right node */}
        <circle cx="75" cy="25" r="1" fill="url(#lens-primary)" />
        <line x1="68" y1="32" x2="75" y2="25" stroke="url(#lens-accent)" strokeWidth="0.5" />

        {/* Bottom-left node */}
        <circle cx="25" cy="75" r="1" fill="url(#lens-primary)" />
        <line x1="32" y1="68" x2="25" y2="75" stroke="url(#lens-accent)" strokeWidth="0.5" />

        {/* Bottom-right node */}
        <circle cx="75" cy="75" r="1" fill="url(#lens-accent)" />
        <line x1="68" y1="68" x2="75" y2="75" stroke="url(#lens-primary)" strokeWidth="0.5" />
      </g>

      {/* ETHEREAL PULSES - Invisible presence markers */}
      <circle cx="50" cy="14" r="0.7" fill="#FACC15" opacity="0.5" />
      <circle cx="86" cy="50" r="0.7" fill="url(#lens-accent)" opacity="0.4" />
      <circle cx="14" cy="50" r="0.7" fill="#7C3AED" opacity="0.4" />
      <circle cx="50" cy="86" r="0.7" fill="#DB2777" opacity="0.5" />

      {/* OUTER TRANSPARENCY RING - Ethereal dimension */}
      <circle
        cx="50"
        cy="50"
        r="46"
        fill="none"
        stroke="url(#lens-primary)"
        strokeWidth="0.4"
        opacity="0.2"
        strokeDasharray="2,4"
      />
    </svg>
  );
};

export default HologramLogo;
