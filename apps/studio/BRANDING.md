# Ghost Agent Brand Identity (LOCKED)

**Status:** LOCKED - Phase 0.6 Complete | **Date:** Nov 26, 2025
**Modification Protocol:** See [Modification Requirements](#modification-requirements)

⚠️ **CRITICAL: This entire branding specification is LOCKED. Do not modify without explicit GitHub issue + team approval.**

---

## Logo Specification

### Concept & Meaning

**Ghost Agent Logo** represents an "invisible intelligent presence" - an AI agent that observes, understands, and transforms your code with sophistication and ethereal grace.

```
VISUAL METAPHOR:
"A rotating geometric lens watching your code with intelligent awareness"
```

**Design Inspiration:** Perplexity AI (minimalist invisible brand) + Linear (geometric precision)

---

### Visual Design

#### **Core Elements** (LOCKED)

1. **Rotating Hexagonal Lens** (Primary)
   - Shape: Regular hexagon with nested inner hexagon
   - Purpose: Represents the "eye" watching code, AI intelligence
   - Rotation: Continuous 360° rotation (20s cycle, 8s on hover)
   - Symbolism: Tech/AI (hexagons represent networks), observation (lens concept)

2. **Central Core** (Intelligent Presence)
   - Outer circle: Holographic gradient fill
   - Inner circle: Yellow core (#FACC15) = Aware, alert, active
   - Glow: Soft hologram glow for ethereal effect

3. **Connection Nodes** (AI Network)
   - 4 nodes at cardinal corners (top, right, bottom, left)
   - Nodes connected to hexagon with subtle lines
   - Purpose: Represents multi-model AI and network intelligence
   - Opacity: 40% for subtle presence

4. **Holographic Aura** (Ethereal Dimension)
   - Outer rings: Transparent circular layers
   - Primary gradient: Purple (#7C3AED) → Pink (#DB2777) → Cyan (#0891B2)
   - Purpose: Premium tech aesthetic, dimensional depth
   - Dashed border ring: Additional dimensional suggestion

5. **Energy Pulses** (Tech Markers)
   - 4 small dots at cardinal directions (off-hexagon)
   - Colors: Yellow, Cyan, Purple, Pink (varied opacity)
   - Purpose: Suggests active, dynamic code generation

#### **Color Palette** (LOCKED - IDENTICAL to Design System)

```
Primary Gradient:    #7C3AED → #DB2777 → #0891B2 (purple → pink → cyan)
Secondary Accent:    #0891B2 → #06B6D4 (cyan tones)
Core Alert:          #FACC15 (yellow - intelligence marker)
Glow Effects:        Rgba variants of primary colors
```

#### **Animation** (LOCKED)

```css
/* Base rotation */
animation: rotate 20s linear infinite;

/* Hover acceleration */
:hover {
  animation: rotate 8s linear infinite;
  opacity: 1;
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
```

---

### Specifications

#### **File Location**
```
apps/studio/components/logo/hologram-logo.jsx
```

#### **Export**
```jsx
export const HologramLogo = ({ className = 'h-5 w-5' }) => { ... }
export default HologramLogo
```

#### **SVG Specifications**
- **Viewbox:** 0 0 100 100 (scalable to any size)
- **Format:** SVG with embedded CSS animations
- **Filter Effects:** Gaussian blur for glow (1.5px core, 0.8px accent)
- **Stroke Width:** 1.2px primary, 0.8px accent, 0.5px aura
- **Opacity Layers:** 0.15 (aura) → 0.5 (accent) → 0.8 (core)

#### **Usage**

```jsx
// Basic usage
import { HologramLogo } from '@/components/logo/hologram-logo'

// In navbar
<HologramLogo className="h-5 w-5" />

// Custom size
<HologramLogo className="h-12 w-12" />
<HologramLogo className="h-16 w-16" />
```

#### **Sizes Reference**
```
- Favicon:        16px × 16px    (h-4 w-4)
- Navbar:         20px × 20px    (h-5 w-5) ← DEFAULT
- Card:           32px × 32px    (h-8 w-8)
- Hero/Large:     64px × 64px    (h-16 w-16)
- Print:          256px × 256px+ (h-64 w-64+)
```

#### **Scalability**
✅ Works at all sizes (16px → 1000px+)
✅ Rotation animation remains smooth at any scale
✅ No pixel-perfect rendering needed (SVG vector)
✅ Transparent background (works on any background color)

---

### Color Values (LOCKED)

| Element | Light Mode | Dark Mode | Comment |
|---------|-----------|-----------|---------|
| Primary Gradient | #7C3AED | #A855F7 | Purple (adaptive) |
| Secondary Gradient | #DB2777 | #EC4899 | Pink (adaptive) |
| Tertiary Gradient | #0891B2 | #06B6D4 | Cyan (adaptive) |
| Core Alert | #FACC15 | #FACC15 | Yellow (constant) |
| Glow (Base) | rgba(124,58,237,0.5) | rgba(168,85,247,0.5) | Purple glow |

---

### Permitted Variations (LOCKED)

#### ✅ Allowed Usage
- Rotate logo (animation is built-in)
- Scale logo (any size)
- Change size class (h-4 w-4 → h-16 w-16)
- Apply hover effects (uses built-in animation)
- Use on any background (inherits parent theme)

#### ❌ Prohibited Modifications
- ❌ Change colors (LOCKED palette)
- ❌ Modify hexagon shape (use symbolic geometry)
- ❌ Remove rotation animation (core to concept)
- ❌ Change animation duration (breaks pacing)
- ❌ Remove connection nodes (AI network symbol)
- ❌ Add/remove glow layers (ethereal aesthetic)
- ❌ Alter central yellow core (intelligence marker)

---

### Implementation Quality

**Current Status:** ✅ Production Ready

#### Code Quality Checks
- ✅ SVG structure: Clean, semantic markup
- ✅ Performance: Lightweight (< 2KB)
- ✅ Accessibility: Decorative SVG with proper structure
- ✅ Browser Support: All modern browsers (Chrome, Firefox, Safari, Edge)
- ✅ Animation: Smooth 60fps rotation
- ✅ Responsive: Scales perfectly on mobile, tablet, desktop

#### Rendering Quality
- ✅ Glow effects render smoothly
- ✅ Gradients blend properly
- ✅ Animation is fluid (no stuttering)
- ✅ Transparent backgrounds work correctly
- ✅ Dark/light mode switching instant

---

## Typography (LOCKED - Nov 26, 2025)

### Font Stack Specification

**Headings (LOCKED)**
```
Font:      Space Grotesk
Weights:   700 (primary), 600 (secondary)
Source:    Google Fonts
Style:     Geometric sans-serif, tech-forward
Usage:     h1, h2, h3 headlines, hero text
```

**Body Text (LOCKED)**
```
Font:      Manrope
Weights:   200-800 (flexible scale)
Primary:   400 (default), 500 (semi-bold), 600 (bold)
Source:    Google Fonts
Style:     Minimalist, contemporary, elegant
Usage:     Paragraph text, descriptions, UI labels
```

**Code (LOCKED)**
```
Font:      JetBrains Mono
Weights:   400 (regular), 500 (medium), 600 (bold)
Source:    Google Fonts
Style:     Monospace, developer-optimized
Usage:     Code blocks, terminal output, technical text
```

### Why This Combination?
- **Visual Consistency:** All from Google Fonts (no loading delays)
- **Brand Personality:** Space Grotesk (tech) + Manrope (elegant) = sophisticated AI brand
- **Performance:** Optimized font loading with display=swap
- **Accessibility:** High legibility, proper contrast across light/dark modes

### Font Import (LOCKED)
```css
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Manrope:wght@200;300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap');
```

**Location:** `apps/studio/styles/globals.css` (Line 1)

### Modification Requirements (LOCKED)

To change ANY font:
1. **Create GitHub Issue:** `design: font change proposal`
2. **Include:** Visual mockup, browser/OS testing, performance impact
3. **Approve by:** Design lead + Product lead + Engineering lead
4. **Update files:**
   - `apps/studio/styles/globals.css` (@import statement)
   - `apps/studio/tailwind.config.js` (fontFamily config)
   - `apps/studio/DESIGN_SYSTEM.md` (this section)
   - `apps/studio/BRANDING.md` (typography section)
   - `docs/adr/010-frontend-design-strategy.md` (ADR update)

5. **Test in:**
   - Light mode (desktop, tablet, mobile)
   - Dark mode (desktop, tablet, mobile)
   - Zoomed: 75%, 100%, 125%, 150%
   - All major browsers (Chrome, Firefox, Safari, Edge)

**Current Lock Status:**
- ✅ Space Grotesk (headings) - LOCKED Nov 26, 2025
- ✅ Manrope (body) - LOCKED Nov 26, 2025
- ✅ JetBrains Mono (code) - LOCKED Nov 26, 2025

---

## Branding Applications

### Primary Usage
- **Navbar Logo** - Main brand identifier
- **Favicon** - Browser tab icon
- **Social Media** - Profile pictures, thumbnails
- **Marketing** - Website hero, presentations
- **Authentication** - Login page branding

### Secondary Usage
- **Email signatures** - Footer branding
- **Documentation** - Section headers
- **Dashboard** - UI elements
- **Mobile app** - App icon (with adaptations)

---

## Brand Voice

**Ghost Agent embodies:**
- 🔮 **Mysterious yet transparent** - Invisible intelligence made visible
- ⚡ **Powerful yet elegant** - Sophisticated AI revolution
- 🎯 **Focused yet adaptable** - Precise code generation for any project
- 💜 **Premium tech aesthetic** - Neon holographic + minimalist geometric

**Visual tone:** Ethereal + Professional + Cutting-edge

---

## Modification Requirements

**To modify ANY aspect of the logo:**

### Step 1: Create GitHub Issue
```markdown
Title: "design: logo modification proposal"
Labels: [design, branding]
Template:

## What
Describe the proposed change (colors, shape, animation, etc.)

## Why
Explain business/technical reason for change

## Impact
- UI components affected: [list]
- Platforms affected: [web, mobile, etc]
- User impact: [high/medium/low]

## Design Alternative
Attach visual mockup or description
```

### Step 2: Get Approvals
- [ ] @design-lead (visual approval)
- [ ] @product-lead (brand strategy)
- [ ] @engineering-lead (technical feasibility)

### Step 3: Update Documentation
1. Update `BRANDING.md` with change date
2. Update `ADR-010` with rationale
3. Update logo file with version comment
4. Update `DESIGN_SYSTEM.md` if related

### Step 4: Communicate
- Post in #design channel (Slack/Discord)
- Update team wiki/documentation
- Notify all platforms (web, mobile, etc)

**Example Change Log:**
```markdown
**2025-12-15: Logo animation speed adjustment**
- Changed rotation from 20s to 25s base cycle
- Reason: Better UX for slower connections
- Approved by: @design-lead, @product-lead
- Issue: #143
```

---

## File References

**Logo Implementation:**
- `apps/studio/components/logo/hologram-logo.jsx`

**Design Documentation:**
- `docs/adr/010-frontend-design-strategy.md` (ADR with logo concept)
- `apps/studio/DESIGN_SYSTEM.md` (color palette, components)

**Brand Usage:**
- `apps/studio/components/layout/navbar.jsx` (navbar logo)
- `apps/studio/pages/index.js` (landing page logo)

---

## Questions?

Refer to:
1. This document (`BRANDING.md`)
2. ADR-010 (`docs/adr/010-frontend-design-strategy.md`)
3. Logo source (`apps/studio/components/logo/hologram-logo.jsx`)
4. Design System (`apps/studio/DESIGN_SYSTEM.md`)

---

**Last Updated:** Nov 26, 2025  
**Status:** 🔒 LOCKED - Phase 0.6 Complete  
**Next Review:** Phase 1 (Infrastructure Deployment)  
**Approval:** ✅ Team Approved
