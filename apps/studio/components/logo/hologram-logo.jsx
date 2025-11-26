import React from 'react';

/**
 * Premium SVG Hologram Logo for Ghost Agent
 * 
 * CONCEPTUAL DESIGN:
 * - Ghost Shape: Ethereal, invisible, omnipresent (core brand identity)
 * - Neural Network: Brain/AI intelligence patterns around the ghost
 * - Code Elements: Circuit lines representing code generation
 * - Holographic Layers: Multi-dimensional, digital nature
 * 
 * MEANING: An intelligent ghost agent that generates code through AI
 * - The ghost is the "agent" (autonomous, intelligent, helpful)
 * - The neural network = AI capability
 * - The circuit patterns = code generation
 * - Together: An ethereal intelligence that manifests as code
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
        <linearGradient id="holo-purple" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>

        <linearGradient id="holo-cyan" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0891B2" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>

        <linearGradient id="holo-pink" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#DB2777" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>

        {/* Glow filters */}
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.5" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id="glow-strong" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* BACKGROUND: Neural Network Nodes (AI Intelligence) */}
      {/* Top-left node */}
      <circle cx="20" cy="20" r="1.5" fill="url(#holo-purple)" opacity="0.6" filter="url(#glow)" />
      {/* Top-right node */}
      <circle cx="80" cy="25" r="1.5" fill="url(#holo-cyan)" opacity="0.6" filter="url(#glow)" />
      {/* Bottom-left node */}
      <circle cx="15" cy="75" r="1.5" fill="url(#holo-pink)" opacity="0.6" filter="url(#glow)" />
      {/* Bottom-right node */}
      <circle cx="85" cy="80" r="1.5" fill="url(#holo-purple)" opacity="0.6" filter="url(#glow)" />

      {/* Neural connections (code pathways) */}
      <line x1="20" y1="20" x2="50" y2="50" stroke="url(#holo-purple)" strokeWidth="0.8" opacity="0.3" />
      <line x1="80" y1="25" x2="50" y2="50" stroke="url(#holo-cyan)" strokeWidth="0.8" opacity="0.3" />
      <line x1="15" y1="75" x2="50" y2="50" stroke="url(#holo-pink)" strokeWidth="0.8" opacity="0.3" />
      <line x1="85" y1="80" x2="50" y2="50" stroke="url(#holo-purple)" strokeWidth="0.8" opacity="0.3" />

      {/* MAIN ELEMENT: Ghost Shape (Ethereal Agent) */}
      <g filter="url(#glow-strong)">
        {/* Ghost head (rounded square) */}
        <rect
          x="38"
          y="30"
          width="24"
          height="24"
          rx="6"
          fill="url(#holo-purple)"
          opacity="0.85"
        />

        {/* Ghost tail (wavy bottom) - represents flowing, ethereal nature */}
        <path
          d="M 40 54 Q 40 60, 44 62 Q 44 58, 48 60 Q 48 57, 52 60 Q 52 57, 56 60 Q 56 58, 60 62 Q 60 60, 60 54"
          fill="url(#holo-pink)"
          opacity="0.85"
        />

        {/* Ghost eyes (code/AI symbols) */}
        <circle cx="44" cy="40" r="1.5" fill="#FACC15" opacity="0.9" />
        <circle cx="56" cy="40" r="1.5" fill="#FACC15" opacity="0.9" />

        {/* Ghost mouth (code bracket - representing generation) */}
        <path
          d="M 46 46 L 48 46 L 48 48 L 46 48"
          stroke="url(#holo-cyan)"
          strokeWidth="1"
          opacity="0.8"
        />
        <path
          d="M 54 46 L 52 46 L 52 48 L 54 48"
          stroke="url(#holo-cyan)"
          strokeWidth="1"
          opacity="0.8"
        />

        {/* Central core (AI heart) */}
        <circle cx="50" cy="45" r="2.5" fill="url(#holo-cyan)" opacity="0.7" />
      </g>

      {/* FOREGROUND: Holographic rings (dimensional depth) */}
      <circle
        cx="50"
        cy="50"
        r="30"
        stroke="url(#holo-purple)"
        strokeWidth="0.8"
        opacity="0.3"
      />
      <circle
        cx="50"
        cy="50"
        r="35"
        stroke="url(#holo-cyan)"
        strokeWidth="0.8"
        opacity="0.2"
      />

      {/* Energy pulses (code generation in action) */}
      <circle cx="50" cy="20" r="1" fill="url(#holo-pink)" opacity="0.5" />
      <circle cx="30" cy="50" r="1" fill="url(#holo-cyan)" opacity="0.5" />
      <circle cx="70" cy="50" r="1" fill="url(#holo-purple)" opacity="0.5" />
      <circle cx="50" cy="80" r="1" fill="url(#holo-pink)" opacity="0.5" />
    </svg>
  );
};

export default HologramLogo;
