import React from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { HologramLogo } from '@/components/logo/hologram-logo';

export default function DesignSystemPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/40 bg-background/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3 mb-4">
            <HologramLogo className="h-8 w-8" />
            <h1 className="text-3xl font-heading font-bold">Design System v1.0</h1>
          </div>
          <p className="text-muted-foreground">Ghost Agent - Production Ready | Phase 0.6 Complete</p>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-12">
        {/* Overview */}
        <section className="mb-12">
          <h2 className="text-3xl font-heading font-bold mb-4">Overview</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">18 Components</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Full component library from buttons to layouts</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">100% Locked</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">All design tokens frozen - requires GitHub approval</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Dark/Light Mode</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Full theme support with optimized contrast</p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Color System */}
        <section className="mb-12">
          <h2 className="text-3xl font-heading font-bold mb-2">Color System</h2>
          <p className="text-muted-foreground mb-6">Locked neon palette with neobrutalist accents</p>

          <div className="grid gap-8">
            {/* Neon Colors */}
            <Card>
              <CardHeader>
                <CardTitle>Neon Palette (Light Mode)</CardTitle>
                <CardDescription>Saturated colors for contrast and visual hierarchy</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                  {[
                    { name: 'Purple', hex: '#7C3AED', bg: 'bg-neon-purple' },
                    { name: 'Blue', hex: '#2563EB', bg: 'bg-neon-blue' },
                    { name: 'Cyan', hex: '#0891B2', bg: 'bg-neon-cyan' },
                    { name: 'Pink', hex: '#DB2777', bg: 'bg-neon-pink' },
                    { name: 'Yellow', hex: '#FACC15', bg: 'bg-neon-yellow' },
                  ].map((color) => (
                    <div key={color.name} className="space-y-3">
                      <div className={`h-24 rounded-lg ${color.bg} border-2 border-border`}></div>
                      <div>
                        <p className="font-mono text-sm font-semibold">{color.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">{color.hex}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Brutal Colors */}
            <Card>
              <CardHeader>
                <CardTitle>Brutal Palette</CardTitle>
                <CardDescription>Neobrutalist colors for CTA and accents</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                  {[
                    { name: 'Yellow', hex: '#FACC15', bg: 'bg-brutal-yellow' },
                    { name: 'Success', hex: '#22C55E', bg: 'bg-brutal-success' },
                    { name: 'Error', hex: '#EF4444', bg: 'bg-brutal-error' },
                    { name: 'Black', hex: '#0A0A0A', bg: 'bg-brutal-black' },
                    { name: 'White', hex: '#FAFAFA', bg: 'bg-brutal-white' },
                  ].map((color) => (
                    <div key={color.name} className="space-y-3">
                      <div className={`h-24 rounded-lg ${color.bg} border-2 border-border`}></div>
                      <div>
                        <p className="font-mono text-sm font-semibold">{color.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">{color.hex}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Typography */}
        <section className="mb-12">
          <h2 className="text-3xl font-heading font-bold mb-2">Typography</h2>
          <p className="text-muted-foreground mb-6">Locked font stack from Google Fonts</p>

          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Headings - Space Grotesk</CardTitle>
                <CardDescription>Geometric, tech-forward personality for maximum impact</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-xs text-muted-foreground font-mono uppercase mb-1">H1 - 700 Weight</p>
                  <h1 className="text-5xl font-heading font-bold">This is a Heading</h1>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-mono uppercase mb-1">H2 - 700 Weight</p>
                  <h2 className="text-4xl font-heading font-bold">Secondary Heading</h2>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-mono uppercase mb-1">H3 - 600 Weight</p>
                  <h3 className="text-3xl font-heading font-semibold">Tertiary Heading</h3>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Body - Manrope</CardTitle>
                <CardDescription>Minimalist, contemporary, elegant for readability</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-xs text-muted-foreground font-mono uppercase mb-2">Regular - 400 Weight</p>
                  <p className="text-base font-sans">
                    This is regular body text using Manrope. It provides excellent readability with a modern, elegant aesthetic. Perfect for long-form content and descriptions.
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-mono uppercase mb-2">Bold - 600 Weight</p>
                  <p className="text-base font-sans font-semibold">
                    This is bold body text using Manrope. Use for emphasis within paragraphs.
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-mono uppercase mb-2">Small - 400 Weight</p>
                  <p className="text-sm font-sans">This is small body text for secondary information and captions.</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Code - JetBrains Mono</CardTitle>
                <CardDescription>Developer-friendly monospace for code and technical text</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-xs text-muted-foreground font-mono uppercase mb-2">Inline Code</p>
                  <code className="font-mono bg-muted px-2 py-1 rounded text-sm">const variable = &quot;value&quot;</code>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-mono uppercase mb-2">Code Block</p>
                  <pre className="font-mono bg-muted p-4 rounded text-sm overflow-x-auto">
{`function example() {
  return "Hello, World!"
}`}
                  </pre>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Spacing & Layout */}
        <section className="mb-12">
          <h2 className="text-3xl font-heading font-bold mb-2">Spacing & Layout</h2>
          <p className="text-muted-foreground mb-6">Consistent spacing system for alignment</p>

          <Card>
            <CardHeader>
              <CardTitle>Spacing Scale</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { label: 'xs', size: '4px', class: 'w-1' },
                  { label: 'sm', size: '8px', class: 'w-2' },
                  { label: 'md', size: '16px', class: 'w-4' },
                  { label: 'lg', size: '24px', class: 'w-6' },
                  { label: 'xl', size: '32px', class: 'w-8' },
                  { label: '2xl', size: '48px', class: 'w-12' },
                ].map((space) => (
                  <div key={space.label} className="flex items-center gap-4">
                    <span className="font-mono text-sm w-16">{space.label}</span>
                    <div className={`h-6 ${space.class} bg-neon-purple rounded`}></div>
                    <span className="text-sm text-muted-foreground">{space.size}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Effects & Animations */}
        <section className="mb-12">
          <h2 className="text-3xl font-heading font-bold mb-2">Effects & Animations</h2>
          <p className="text-muted-foreground mb-6">Visual enhancements for interactivity</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Shadows</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="h-16 bg-card rounded-lg shadow-brutal border border-border flex items-center justify-center text-xs font-mono">
                  Brutal Shadow (6px 6px)
                </div>
                <div className="h-16 bg-card rounded-lg shadow-glow-purple border border-border flex items-center justify-center text-xs font-mono">
                  Glow Purple
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Gradients</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="h-16 bg-gradient-primary rounded-lg border border-border flex items-center justify-center text-xs font-mono text-white">
                  Purple to Pink
                </div>
                <div className="h-16 bg-gradient-neon rounded-lg border border-border flex items-center justify-center text-xs font-mono text-white">
                  Neon Gradient
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Animations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">• Shimmer - Hover effect with light sweep</p>
                <p className="text-xs text-muted-foreground">• Float - Subtle vertical movement</p>
                <p className="text-xs text-muted-foreground">• Pulse-glow - Breathing opacity effect</p>
                <p className="text-xs text-muted-foreground">• Gradient-shift - Background position animation</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Interactions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">• Hover states - Visual feedback</p>
                <p className="text-xs text-muted-foreground">• Focus rings - Keyboard navigation</p>
                <p className="text-xs text-muted-foreground">• Transitions - Smooth animations</p>
                <p className="text-xs text-muted-foreground">• Active states - Current selection</p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Components */}
        <section className="mb-12">
          <h2 className="text-3xl font-heading font-bold mb-2">Component Library</h2>
          <p className="text-muted-foreground mb-6">All 18 production-ready components</p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              'Button',
              'Card',
              'Badge',
              'Dialog',
              'Input',
              'Textarea',
              'Select',
              'Tooltip',
              'IconButton',
              'Alert',
              'Dropdown',
              'Tabs',
              'Pagination',
              'CodeBlock',
              'Sidebar',
              'Footer',
              'Navbar',
              'HologramLogo',
            ].map((component) => (
              <Badge key={component} variant="glass" className="justify-center py-2">
                {component}
              </Badge>
            ))}
          </div>
        </section>

        {/* Modification Protocol */}
        <section className="mb-12">
          <h2 className="text-3xl font-heading font-bold mb-2">Modification Protocol</h2>
          <p className="text-muted-foreground mb-6">How to make changes to locked design tokens</p>

          <Card>
            <CardContent className="pt-6">
              <ol className="space-y-4 list-decimal list-inside">
                <li>
                  <span className="font-semibold">Create GitHub Issue</span>
                  <p className="text-sm text-muted-foreground ml-6">Open issue: &quot;design: feature-name&quot;</p>
                </li>
                <li>
                  <span className="font-semibold">Include Documentation</span>
                  <p className="text-sm text-muted-foreground ml-6">Link to DESIGN_SYSTEM.md and ADR-010</p>
                </li>
                <li>
                  <span className="font-semibold">Get Approval</span>
                  <p className="text-sm text-muted-foreground ml-6">Design lead + Product lead + Engineering lead</p>
                </li>
                <li>
                  <span className="font-semibold">Update Files</span>
                  <p className="text-sm text-muted-foreground ml-6">globals.css, tailwind.config.js, DESIGN_SYSTEM.md, BRANDING.md</p>
                </li>
                <li>
                  <span className="font-semibold">Test Cross-Browser</span>
                  <p className="text-sm text-muted-foreground ml-6">Light/dark modes, desktop/mobile, all major browsers</p>
                </li>
              </ol>
            </CardContent>
          </Card>
        </section>

        {/* Call to Action */}
        <section className="mb-12">
          <div className="text-center space-y-6">
            <div>
              <h2 className="text-3xl font-heading font-bold mb-2">Ready for Phase 1?</h2>
              <p className="text-muted-foreground">Design system complete and locked. Start building features.</p>
            </div>
            <div className="flex gap-4 justify-center flex-wrap">
              <Button variant="brutal" size="lg">View Components</Button>
              <Button variant="outline-glow" size="lg" asChild>
                <Link href="/showcase">Showcase</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer Info */}
      <footer className="border-t border-border/40 bg-background/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-8 text-center text-sm text-muted-foreground">
          <p>Ghost Agent Design System v1.0 • Phase 0.6 Complete • Nov 26, 2025</p>
          <p className="mt-2">All components and design tokens are LOCKED - See BRANDING.md for modification protocol</p>
        </div>
      </footer>
    </div>
  );
}
