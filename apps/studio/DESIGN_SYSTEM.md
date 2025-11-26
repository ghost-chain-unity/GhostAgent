# Ghost Agent Design System v1.0 (LOCKED)

**Status:** Production Ready | **Phase:** 0.6 Complete | **Date:** Nov 26, 2025

⚠️ **CRITICAL: All colors and design tokens are LOCKED. Do not modify without explicit approval.**

## Table of Contents
1. [Logo Specification](#logo-specification)
2. [Color Palette](#color-palette)
3. [Component Library](#component-library)
4. [Typography](#typography)
5. [Spacing & Layout](#spacing--layout)
6. [Effects & Animations](#effects--animations)
7. [Development Guidelines](#development-guidelines)

---

## Logo Specification

### Ghost Agent Logo (LOCKED)

**Status:** ✅ Production Ready | **Locked:** Nov 26, 2025

The Ghost Agent logo is a **rotating geometric hexagon lens** representing an invisible intelligent presence—an AI that watches and transforms code with precision and ethereal grace.

**Key Characteristics (LOCKED):**
- Rotating hexagonal lens (360° rotation, 20s cycle)
- Central yellow core (#FACC15) = intelligence marker
- Holographic gradient aura (purple → pink → cyan)
- 4 connection nodes = AI network presence
- Smooth glow effects (ethereal dimension)

**Usage:**
```jsx
import { HologramLogo } from '@/components/logo/hologram-logo'

<HologramLogo className="h-5 w-5" /> {/* Navbar */}
<HologramLogo className="h-16 w-16" /> {/* Large */}
```

**File Location:** `apps/studio/components/logo/hologram-logo.jsx`

**Full Specifications:** See `BRANDING.md` for complete logo documentation

---

## Color Palette

### Light Mode (Default for Light Theme)

#### **Neutral Colors** (LOCKED)
```
Background:         #F7F5FF (Off-white with purple tint)
Foreground:         #0D0D14 (Almost black, text color)
Card:               #FFFFFF (Pure white)
Card Foreground:    #0D0D14 (Same as foreground)
Border:             #D8D5E8 (Light purple-gray)
Muted:              #E8E6F0 (Lighter border)
Muted Foreground:   #666666 (Gray text)
```

#### **Neon Colors** (LOCKED - SATURATED FOR LIGHT MODE)
```
Neon Purple:        #7C3AED (Primary accent) ⚠️ LOCKED
Neon Blue:          #2563EB (Secondary accent) ⚠️ LOCKED
Neon Cyan:          #0891B2 (Tertiary accent) ⚠️ LOCKED
Neon Pink:          #DB2777 (Highlight accent) ⚠️ LOCKED
Neon Yellow:        #FACC15 (CTA button) ⚠️ LOCKED
```

#### **Status Colors** (LOCKED)
```
Success:            #22C55E (Green checkmarks)
Error:              #EF4444 (Red warnings)
Warning:            #FACC15 (Yellow alerts)
Info:               #3B82F6 (Blue information)
```

#### **Shadow Definitions** (LOCKED)
```
Glow Purple:        0 0 30px rgba(124, 58, 237, 0.5)
Glow Cyan:          0 0 30px rgba(8, 145, 178, 0.5)
Glow Yellow:        0 0 30px rgba(250, 204, 21, 0.5)
Glow Pink:          0 0 30px rgba(219, 39, 119, 0.5)
Brutal:             6px 6px 0px 0px #0A0A0A
Brutal Small:       4px 4px 0px 0px #0A0A0A
Brutal Hover:       3px 3px 0px 0px #0A0A0A
```

### Dark Mode (Theme-Aware)

#### **Neutral Colors** (LOCKED)
```
Background:         #0A0A0A (True black)
Foreground:         #FAFAFA (Off-white)
Card:               #121218 (Dark gray)
Card Foreground:    #FAFAFA (Off-white)
Border:             #2E2E38 (Subtle gray)
Muted:              #1F1F27 (Darker gray)
Muted Foreground:   #A8A8B8 (Light gray text)
```

#### **Neon Colors** (LOCKED - BRIGHTER FOR DARK MODE)
```
Neon Purple:        #A855F7 (Brighter purple) ⚠️ LOCKED
Neon Blue:          #3B82F6 (Brighter blue) ⚠️ LOCKED
Neon Cyan:          #06B6D4 (Brighter cyan) ⚠️ LOCKED
Neon Pink:          #EC4899 (Brighter pink) ⚠️ LOCKED
Neon Yellow:        #FACC15 (Same yellow) ⚠️ LOCKED
```

#### **Status Colors** (LOCKED - Same as Light)
```
Success:            #22C55E (Green checkmarks)
Error:              #EF4444 (Red warnings)
Warning:            #FACC15 (Yellow alerts)
Info:               #3B82F6 (Blue information)
```

---

## Component Library

### Buttons

#### **Brutal Button** (Primary CTA)
```jsx
<Button variant="brutal" size="lg">
  Get Started Free
</Button>
```
**Styles (LOCKED):**
- Background: #FACC15 (Yellow)
- Text Color: #0A0A0A (Black)
- Border: 4px solid #0A0A0A
- Shadow: 6px 6px 0px #0A0A0A
- Font: Font-black, uppercase
- Hover: Translate x1, y1, shadow reduces to 3px 3px

**Usage:** Primary CTAs, main actions that need attention

---

#### **Gradient Button** (Purple→Pink)
```jsx
<Button variant="gradient" size="lg">
  Start Building
</Button>
```
**Styles (LOCKED):**
- Background: Linear-gradient(135deg, #7C3AED → #DB2777)
- Text Color: White
- Shadow: 0 0 30px rgba(124, 58, 237, 0.5)
- Hover: Scale 1.02, shadow increases

**Usage:** Secondary CTAs, featured actions

---

#### **Outline Glow Button**
```jsx
<Button variant="outline-glow" size="lg">
  View Demo
</Button>
```
**Styles (LOCKED):**
- Background: Transparent
- Border: 2px solid neon-purple
- Shadow: Hover glow-purple
- Hover: Border brightens, glow appears

**Usage:** Secondary actions, links that need emphasis

---

#### **Glass Button**
```jsx
<Button variant="glass" size="sm">
  Toggle Theme
</Button>
```
**Styles (LOCKED):**
- Background: rgba(255, 255, 255, 0.03)
- Backdrop-filter: blur(16px)
- Border: 1px solid rgba(255, 255, 255, 0.08)
- Hover: bg-white/20

**Usage:** Navbar actions, secondary navigation

---

### Cards

#### **Feature Card** (Glass + Gradient)
```jsx
<Card variant="glass">
  <CardHeader>
    <Icon className="h-6 w-6" />
    <CardTitle>Multi-Model AI</CardTitle>
  </CardHeader>
</Card>
```
**Styles (LOCKED):**
- Background: gradient(rgba(124,58,237,0.08) → rgba(37,99,235,0.08))
- Backdrop-filter: blur(20px)
- Border: 1px solid rgba(124,58,237,0.2)
- Hover: -translate-y-1, shadow increases
- Shine effect: Light sweep on hover

**Usage:** Feature showcase, benefit highlights

---

#### **Step Card** (How It Works)
```jsx
<Card className="p-8 border-neon-purple/30">
  <div className="text-6xl font-black text-neon-purple">01</div>
  <h3>Describe Your Project</h3>
</Card>
```
**Styles (LOCKED):**
- Background: card/50 with backdrop-blur-sm
- Border: 2px colored (purple, cyan, yellow)
- Number: Large font-black in neon color
- Hover: Glow effect, border brightens

**Usage:** Process steps, sequential information

---

### Badges

#### **Feature Badge** (Yellow + Black)
```jsx
<Badge variant="brutal" className="mb-6">
  Features
</Badge>
```
**Styles (LOCKED):**
- Background: #FACC15 (Yellow)
- Text: Black, font-bold, uppercase
- Border: 2px solid #0A0A0A
- Shadow: 4px 4px 0px #0A0A0A

**Usage:** Section headers, category labels

---

#### **Neon Badge** (Gradient Text)
```jsx
<Badge variant="glass" className="mb-8">
  <SparklesIcon className="h-4 w-4" />
  AI-Powered Code Generation
</Badge>
```
**Styles (LOCKED):**
- Background: neon-purple/10 with border neon-purple/30
- Text: neon-purple
- Border: 1px solid

**Usage:** Feature highlights, AI indicators

---

### Navigation

#### **Navbar** (Glass Effect)
```jsx
<Navbar variant="glass">
  <Logo />
  <NavLinks />
  <AuthButton />
</Navbar>
```
**Styles (LOCKED):**
- Background: bg-background/80 with backdrop-blur-xl
- Border-bottom: 1px solid white/5
- Logo gradient: purple→pink
- Logo shadow: glow-purple

**Usage:** Top navigation bar (fixed)

---

### Alert

#### **Alert Component** (Status notifications)
```jsx
<Alert variant="success">
  <AlertTitle>Success</AlertTitle>
  <AlertDescription>Your project was created successfully</AlertDescription>
</Alert>
```
**Variants (LOCKED):**
- `default` - Neutral (border/text only)
- `destructive` - Error state (red)
- `success` - Success state (green) 
- `warning` - Warning state (yellow)
- `info` - Info state (cyan)
- `glass` - Glass effect

**Usage:** Success messages, error messages, notifications

---

### Tabs

#### **Tabs Component** (Tabbed content)
```jsx
<Tabs defaultValue="tab1">
  <TabsList>
    <TabsTrigger value="tab1">Overview</TabsTrigger>
    <TabsTrigger value="tab2">Details</TabsTrigger>
  </TabsList>
  <TabsContent value="tab1">Content here</TabsContent>
  <TabsContent value="tab2">More content</TabsContent>
</Tabs>
```
**Styles (LOCKED):**
- Background: muted with rounded pill
- Active tab: background color + shadow
- Smooth transitions

**Usage:** Content organization, feature tabs, navigation tabs

---

### Pagination

#### **Pagination Component** (Page navigation)
```jsx
<Pagination>
  <PaginationContent>
    <PaginationPrevious href="#" />
    <PaginationItem>
      <PaginationLink href="#">1</PaginationLink>
    </PaginationItem>
    <PaginationNext href="#" />
  </PaginationContent>
</Pagination>
```
**Components:**
- PaginationPrevious/Next - Navigation arrows
- PaginationLink - Page number links
- PaginationEllipsis - "..." indicator

**Usage:** List pagination, search results

---

### Code Block

#### **Code Block Component** (Code display)
```jsx
<CodeBlock
  code={`const hello = () => "world"`}
  language="javascript"
  showLineNumbers={true}
/>
```
**Features (LOCKED):**
- Copy button (with feedback)
- Language label
- Optional line numbers
- Syntax-ready structure
- Monospace font (JetBrains Mono)

**Usage:** Code examples, API documentation

---

### Sidebar

#### **Sidebar Component** (Navigation drawer)
```jsx
<Sidebar>
  <SidebarHeader>Logo</SidebarHeader>
  <SidebarContent>
    <SidebarNav>
      <SidebarNavItem>
        <SidebarNavLink href="/" isActive>Home</SidebarNavLink>
      </SidebarNavItem>
    </SidebarNav>
  </SidebarContent>
</Sidebar>
```
**Styles (LOCKED):**
- Width: 256px (w-64)
- Desktop: Fixed, full height
- Mobile: Drawer overlay (SidebarDrawer)

**Usage:** Main navigation, app layout

---

### Footer

#### **Footer Component** (Page bottom)
```jsx
<Footer>
  <FooterContent>
    <FooterGrid>
      <FooterSection>
        <FooterTitle>Product</FooterTitle>
        <FooterLink href="#">Features</FooterLink>
      </FooterSection>
    </FooterGrid>
    <FooterDivider />
    <FooterBottom>
      <FooterCopyright>© Ghost Agent 2025</FooterCopyright>
      <FooterSocial>...</FooterSocial>
    </FooterBottom>
  </FooterContent>
</Footer>
```
**Components:**
- FooterBrand - Logo/branding section
- FooterGrid - Column layout
- FooterDivider - Visual separator
- FooterSocial - Social icons

**Usage:** Page footer, copyright, links

---

## Typography

### **Font Stack** (LOCKED - Nov 26, 2025)
```css
Headings:   "Space Grotesk", sans-serif (Font 400-700 weight) ⚠️ LOCKED
Body:       "Manrope", sans-serif (Font 200-800 weight) ⚠️ LOCKED
Code:       "JetBrains Mono", monospace (Font 400-700 weight) ⚠️ LOCKED
```

**Font Sources (Google Fonts - Optimized):**
```css
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Manrope:wght@200;300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap');
```

**Why These Fonts?**
- **Space Grotesk:** Geometric, tech-forward personality (headings = impact)
- **Manrope:** Minimalist, contemporary, elegant (body = readability + fancy look)
- **JetBrains Mono:** Developer-friendly, consistent with tech aesthetic (code = clarity)

### **Font Sizes** (LOCKED)
```
h1: text-5xl md:text-7xl (Hero title)
h2: text-4xl md:text-5xl (Section title)
h3: text-xl font-heading font-bold (Card title)
Body: text-base (Default)
Small: text-sm (Secondary text)
Muted: text-xs (Minimal text)
```

### **Font Weights** (LOCKED)
```
Headings:   700 (Bold, impactful - Space Grotesk)
Body:       400-600 (Readable - Manrope)
Bold:       700 (Emphasis - Manrope)
Heavy:      800 (All-caps, badges - Manrope)
Code:       500-600 (Monospace clarity - JetBrains Mono)
```

**Weight Usage Guide:**
- h1, h2: 700 (Space Grotesk) - Maximum impact
- h3: 600 (Space Grotesk) - Clear hierarchy
- Body: 400 (Manrope) - Default readability
- Bold text: 600 (Manrope) - Emphasis
- Badges: 700-800 (Manrope) - High visibility
- Code blocks: 500 (JetBrains Mono) - Clarity

---

## Spacing & Layout

### **Container** (LOCKED)
```
Max-width: max-w-6xl (1152px)
Padding: px-4 (responsive)
Gap: gap-6 (between elements)
```

### **Sections** (LOCKED)
```
Hero padding:       pt-32 pb-20
Section margin:     mb-32
Card padding:       p-6 to p-8
Component gap:      gap-2 to gap-6
```

### **Grid** (LOCKED)
```
Desktop:   3 columns (lg:grid-cols-3)
Tablet:    2 columns (md:grid-cols-2)
Mobile:    1 column  (default)
Gap:       gap-6
```

---

## Effects & Animations

### **Glassmorphism** (LOCKED)
```css
.glass-card {
  background: rgba(255, 255, 255, 0.03);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(124, 58, 237, 0.2);
}
```

### **Glow Effects** (LOCKED)
```css
.glow-purple     { box-shadow: 0 0 30px rgba(124, 58, 237, 0.5); }
.glow-cyan       { box-shadow: 0 0 30px rgba(8, 145, 178, 0.5); }
.glow-yellow     { box-shadow: 0 0 30px rgba(250, 204, 21, 0.5); }
.glow-pink       { box-shadow: 0 0 30px rgba(219, 39, 119, 0.5); }
```

### **Transitions** (LOCKED)
```css
All transitions:    duration-300 ease (default)
Hover effects:      -translate-y-1, shadow increase
Button press:       translate-x-1 translate-y-1
Shine effect:       left sweep on hover
```

### **Animations** (LOCKED)
```
Shimmer:      2s linear infinite
Float:        3s ease-in-out infinite
Pulse-glow:   2s ease-in-out infinite
Gradient-shift: 3s ease infinite
```

---

## Development Guidelines

### ✅ DO

1. **Use locked colors only:**
   ```css
   /* ✅ GOOD */
   background: #7C3AED; /* Neon Purple - locked */
   background: #FACC15; /* Yellow - locked */
   ```

2. **Use button variants:**
   ```jsx
   /* ✅ GOOD */
   <Button variant="brutal" /> /* Yellow CTA */
   <Button variant="gradient" /> /* Purple-pink */
   <Button variant="glass" /> /* Frosted glass */
   ```

3. **Use component library:**
   ```jsx
   /* ✅ GOOD */
   <Card variant="glass">
   <Badge variant="brutal">
   <Navbar variant="glass">
   ```

4. **Document color changes:**
   ```css
   /* 2025-11-26: Locked purple #7C3AED - approved by team */
   ```

---

### ❌ DON'T

1. **Do NOT modify colors:**
   ```css
   /* ❌ BAD - LOCKED */
   background: #8B5CF6; /* Different purple */
   background: #FCD34D; /* Different yellow */
   ```

2. **Do NOT create new button variants:**
   ```jsx
   /* ❌ BAD - Use existing variants */
   <Button variant="custom-purple" />
   ```

3. **Do NOT inline colors:**
   ```jsx
   /* ❌ BAD */
   <div className="bg-[#7C3AED]">
   
   /* ✅ GOOD - Use Tailwind */
   <div className="bg-neon-purple">
   ```

4. **Do NOT change shadows or borders:**
   ```css
   /* ❌ BAD */
   border: 2px solid #000; /* Should be 4px */
   box-shadow: 4px 4px 0px #000; /* Should be 6px */
   ```

---

## Modification Protocol

**Before changing ANY design token (including fonts):**

1. Create GitHub Issue: `design: {feature-name}`
2. Link to this ADR and DESIGN_SYSTEM.md
3. Explain why change is needed
4. Get team approval from:
   - @design-lead (visual consistency)
   - @product-lead (brand impact)
   - @engineering-lead (performance/compatibility)
5. Update this document with date stamp
6. Update ADR-010 with change log
7. Update tailwind.config.js AND globals.css
8. Test in both light/dark modes across devices

**Example:**
```markdown
**2025-12-01: Changed Neon Purple from #7C3AED to #8B5CF6**
Reason: User testing showed better contrast on light mode
Approved by: @designer, @product-lead
Files changed: tailwind.config.js, globals.css
```

---

## File Reference

**All design tokens defined in:**
- `apps/studio/styles/globals.css` - CSS color variables
- `apps/studio/tailwind.config.js` - Tailwind color config
- `apps/studio/components/ui/*.jsx` - Component variants

**Do not edit colors elsewhere. Centralize all changes.**

---

## Questions?

Refer to:
1. This document (DESIGN_SYSTEM.md)
2. ADR-010 (frontend-design-strategy.md)
3. Component source files in `components/ui/`
4. Storybook (when available)

---

**Last Updated:** Nov 26, 2025
**Status:** LOCKED - Phase 0.6 Complete
**Next Review:** Phase 1 (Infrastructure)
