/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        /**
         * BRUTAL COLOR TOKENS - LOCKED (Phase 0.6 - Nov 26, 2025)
         * Core neobrutalist colors used for CTA buttons and accents
         * DO NOT MODIFY - See ADR-010 for change protocol
         */
        brutal: {
          yellow: '#FACC15',    /* Primary CTA yellow - LOCKED */
          lime: '#84CC16',      /* Lime accent - LOCKED */
          cyan: '#22D3EE',      /* Cyan accent - LOCKED */
          pink: '#EC4899',      /* Pink accent - LOCKED */
          orange: '#F97316',    /* Orange accent - LOCKED */
          black: '#0A0A0A',     /* True black borders - LOCKED */
          white: '#FAFAFA',     /* Off-white - LOCKED */
          success: '#22C55E',   /* Success green - LOCKED */
          error: '#EF4444',     /* Error red - LOCKED */
        },
        /**
         * NEON COLOR TOKENS - LOCKED (Phase 0.6 - Nov 26, 2025)
         * Light mode: Saturated neon colors for contrast
         * Dark mode: Uses CSS variables that brighten these
         * DO NOT MODIFY - See ADR-010 for change protocol
         */
        neon: {
          purple: '#7C3AED',    /* Light mode primary - LOCKED */
          blue: '#2563EB',      /* Light mode secondary - LOCKED */
          cyan: '#0891B2',      /* Light mode tertiary - LOCKED */
          pink: '#DB2777',      /* Light mode accent - LOCKED */
          yellow: '#FACC15',    /* Both modes CTA - LOCKED */
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
        heading: ['var(--font-space-grotesk)', 'Space Grotesk', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'JetBrains Mono', 'monospace'],
      },
      backgroundImage: {
        'gradient-primary': 'linear-gradient(135deg, #7C3AED 0%, #DB2777 100%)',
        'gradient-neon': 'linear-gradient(135deg, #7C3AED 0%, #2563EB 50%, #0891B2 100%)',
        'gradient-warm': 'linear-gradient(135deg, #F97316 0%, #FACC15 100%)',
        'gradient-cool': 'linear-gradient(135deg, #2563EB 0%, #0891B2 100%)',
        'gradient-dark': 'linear-gradient(180deg, #0A0A0A 0%, #171717 50%, #1F1F1F 100%)',
        'gradient-light': 'linear-gradient(180deg, #F5F3FF 0%, #F3E8FF 50%, #F0E7FF 100%)',
        'gradient-card': 'linear-gradient(135deg, rgba(124, 58, 237, 0.08) 0%, rgba(37, 99, 235, 0.08) 100%)',
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        brutal: '6px 6px 0px 0px #0A0A0A',
        'brutal-sm': '4px 4px 0px 0px #0A0A0A',
        'brutal-lg': '8px 8px 0px 0px #0A0A0A',
        'brutal-hover': '3px 3px 0px 0px #0A0A0A',
        'brutal-yellow': '6px 6px 0px 0px #FACC15',
        'brutal-purple': '6px 6px 0px 0px #7C3AED',
        'brutal-cyan': '6px 6px 0px 0px #0891B2',
        'glow-purple': '0 0 30px rgba(124, 58, 237, 0.5)',
        'glow-cyan': '0 0 30px rgba(8, 145, 178, 0.5)',
        'glow-yellow': '0 0 30px rgba(250, 204, 21, 0.5)',
        'glow-pink': '0 0 30px rgba(219, 39, 119, 0.5)',
        'neon': '0 0 5px currentColor, 0 0 20px currentColor, 0 0 40px currentColor',
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      keyframes: {
        'shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
        'gradient-shift': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        'border-dance': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
      animation: {
        'shimmer': 'shimmer 2s linear infinite',
        'float': 'float 3s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'gradient-shift': 'gradient-shift 3s ease infinite',
        'border-dance': 'border-dance 4s ease infinite',
      },
    },
  },
  plugins: [
    function({ addUtilities }) {
      addUtilities({
        '.glass': {
          background: 'rgba(255, 255, 255, 0.03)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
        },
        '.glass-card': {
          background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.08) 0%, rgba(37, 99, 235, 0.08) 100%)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(124, 58, 237, 0.2)',
        },
        '.neon-border': {
          border: '2px solid transparent',
          backgroundImage: 'linear-gradient(#0A0A0A, #0A0A0A), linear-gradient(135deg, #7C3AED, #2563EB, #0891B2)',
          backgroundOrigin: 'border-box',
          backgroundClip: 'padding-box, border-box',
        },
        '.gradient-border': {
          position: 'relative',
        },
        '.gradient-border::before': {
          content: '""',
          position: 'absolute',
          inset: '0',
          borderRadius: 'inherit',
          padding: '2px',
          background: 'linear-gradient(135deg, #7C3AED, #2563EB, #0891B2)',
          WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
        },
        '.brutal-border': {
          border: '4px solid #0A0A0A',
        },
        '.brutal-border-2': {
          border: '2px solid #0A0A0A',
        },
        '.text-gradient': {
          background: 'linear-gradient(135deg, #7C3AED 0%, #DB2777 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        },
        '.text-gradient-neon': {
          background: 'linear-gradient(135deg, #7C3AED 0%, #2563EB 50%, #0891B2 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        },
      })
    },
  ],
}
