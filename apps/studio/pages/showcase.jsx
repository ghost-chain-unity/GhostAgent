import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown';
import { HologramLogo } from '@/components/logo/hologram-logo';
import { ExclamationCircleIcon, CheckCircleIcon, InformationCircleIcon } from '@heroicons/react/24/outline';
import { CodeBlock } from '@/components/ui/code-block';

export default function ShowcasePage() {
  const [copied, setCopied] = useState(null);

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/40 bg-background/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <HologramLogo className="h-8 w-8" />
            <div>
              <h1 className="text-2xl font-heading font-bold">Ghost Agent</h1>
              <p className="text-sm text-muted-foreground">Component Showcase</p>
            </div>
          </div>
          <Badge variant="brutal">Phase 0.6</Badge>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-12">
        {/* Buttons Section */}
        <section className="mb-12">
          <h2 className="text-3xl font-heading font-bold mb-2">Buttons</h2>
          <p className="text-muted-foreground mb-6">All button variants with interactive states</p>
          
          <Card className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-mono uppercase">Brutal</p>
                <Button variant="brutal" className="w-full">Get Started Free</Button>
              </div>
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-mono uppercase">Gradient</p>
                <Button variant="gradient" className="w-full">Start Building</Button>
              </div>
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-mono uppercase">Outline Glow</p>
                <Button variant="outline-glow" className="w-full">View Demo</Button>
              </div>
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-mono uppercase">Glass</p>
                <Button variant="glass" className="w-full">Toggle Theme</Button>
              </div>
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-mono uppercase">Neon</p>
                <Button variant="neon" className="w-full">Neon Action</Button>
              </div>
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-mono uppercase">Default</p>
                <Button className="w-full">Standard Button</Button>
              </div>
            </div>
          </Card>
        </section>

        {/* Cards Section */}
        <section className="mb-12">
          <h2 className="text-3xl font-heading font-bold mb-2">Cards</h2>
          <p className="text-muted-foreground mb-6">Card variants with different styles</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card variant="glass">
              <CardHeader>
                <CardTitle>Glass Card</CardTitle>
                <CardDescription>Semi-transparent with backdrop blur</CardDescription>
              </CardHeader>
              <CardContent>
                <p>Perfect for layered UI and modern design patterns</p>
              </CardContent>
            </Card>

            <Card variant="gradient">
              <CardHeader>
                <CardTitle>Gradient Card</CardTitle>
                <CardDescription>Purple to pink gradient background</CardDescription>
              </CardHeader>
              <CardContent>
                <p>Great for feature highlights and important content</p>
              </CardContent>
            </Card>

            <Card variant="brutal">
              <CardHeader>
                <CardTitle>Brutal Card</CardTitle>
                <CardDescription>Bold borders with shadow offset</CardDescription>
              </CardHeader>
              <CardContent>
                <p>Neobrutalist aesthetic for maximum impact</p>
              </CardContent>
            </Card>

            <Card variant="elevated">
              <CardHeader>
                <CardTitle>Elevated Card</CardTitle>
                <CardDescription>Subtle shadow elevation</CardDescription>
              </CardHeader>
              <CardContent>
                <p>Professional and clean presentation</p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Badges Section */}
        <section className="mb-12">
          <h2 className="text-3xl font-heading font-bold mb-2">Badges</h2>
          <p className="text-muted-foreground mb-6">Status and category indicators</p>
          
          <Card className="p-6">
            <div className="flex flex-wrap gap-3">
              <Badge variant="brutal">Features</Badge>
              <Badge variant="glass">AI-Powered</Badge>
              <Badge variant="gradient">Premium</Badge>
              <Badge variant="brutal-success">Success</Badge>
              <Badge variant="brutal-error">Error</Badge>
              <Badge variant="outline">Outline</Badge>
            </div>
          </Card>
        </section>

        {/* Alerts Section */}
        <section className="mb-12">
          <h2 className="text-3xl font-heading font-bold mb-2">Alerts</h2>
          <p className="text-muted-foreground mb-6">Status and notification messages</p>
          
          <div className="space-y-3">
            <Alert variant="success">
              <CheckCircleIcon className="h-5 w-5 animate-bounce" style={{ animationDelay: '0ms' }} />
              <div>
                <AlertTitle>Success</AlertTitle>
                <AlertDescription>Your project was created successfully!</AlertDescription>
              </div>
            </Alert>

            <Alert variant="destructive">
              <ExclamationCircleIcon className="h-5 w-5 animate-pulse" />
              <div>
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>Something went wrong. Please try again.</AlertDescription>
              </div>
            </Alert>

            <Alert variant="warning">
              <ExclamationCircleIcon className="h-5 w-5 animate-bounce" style={{ animationDelay: '100ms' }} />
              <div>
                <AlertTitle>Warning</AlertTitle>
                <AlertDescription>This action cannot be undone.</AlertDescription>
              </div>
            </Alert>

            <Alert variant="info">
              <InformationCircleIcon className="h-5 w-5 animate-pulse" />
              <div>
                <AlertTitle>Information</AlertTitle>
                <AlertDescription>Check out our documentation for more details.</AlertDescription>
              </div>
            </Alert>
          </div>
        </section>

        {/* Tabs Section */}
        <section className="mb-12">
          <h2 className="text-3xl font-heading font-bold mb-2">Tabs</h2>
          <p className="text-muted-foreground mb-6">Tabbed content interface</p>
          
          <Card>
            <CardContent className="pt-6 overflow-hidden">
              <Tabs defaultValue="overview" className="w-full">
                <div className="overflow-x-auto">
                  <TabsList>
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="documentation">Documentation</TabsTrigger>
                    <TabsTrigger value="examples">Examples</TabsTrigger>
                  </TabsList>
                </div>
                <TabsContent value="overview" className="mt-6">
                  <p>Welcome to the component overview. Here you can see all available components and their variants.</p>
                </TabsContent>
                <TabsContent value="documentation" className="mt-6">
                  <p>Complete documentation for each component including usage examples and API reference.</p>
                </TabsContent>
                <TabsContent value="examples" className="mt-6">
                  <p>Real-world examples showing how to combine components for common UI patterns.</p>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </section>

        {/* Dropdown Section */}
        <section className="mb-12">
          <h2 className="text-3xl font-heading font-bold mb-2">Dropdown Menu</h2>
          <p className="text-muted-foreground mb-6">Context menus and dropdown selections</p>
          
          <Card className="p-6">
            <DropdownMenu>
              <Button variant="outline-glow" asChild>
                <DropdownMenuTrigger>Open Menu</DropdownMenuTrigger>
              </Button>
              <DropdownMenuContent align="start" className="w-56">
                <DropdownMenuItem>
                  <span>New Project</span>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <span>Open Project</span>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <span>Settings</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </Card>
        </section>

        {/* Code Block Example */}
        <section className="mb-12">
          <h2 className="text-3xl font-heading font-bold mb-2">Code Block</h2>
          <p className="text-muted-foreground mb-6">Syntax-highlighted code display</p>
          
          <CodeBlock
            code={`import { Button } from '@/components/ui/button'

export default function Example() {
  return (
    <Button variant="brutal" size="lg">
      Click Me
    </Button>
  )
}`}
            language="javascript"
            showLineNumbers={true}
          />
        </section>

        {/* Typography Section */}
        <section className="mb-12">
          <h2 className="text-3xl font-heading font-bold mb-2">Typography</h2>
          <p className="text-muted-foreground mb-6">Font stack and text hierarchy</p>
          
          <div className="space-y-6">
            <div>
              <p className="text-xs text-muted-foreground font-mono uppercase mb-2">Heading (Space Grotesk)</p>
              <h1 className="text-5xl font-heading font-bold">This is a Heading</h1>
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-mono uppercase mb-2">Body (Manrope)</p>
              <p className="text-lg font-sans">This is body text using Manrope font. It provides excellent readability and a modern, elegant aesthetic.</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-mono uppercase mb-2">Code (JetBrains Mono)</p>
              <code className="font-mono bg-muted p-2 rounded">{'const message = "Hello World"'}</code>
            </div>
          </div>
        </section>

        {/* Colors Section */}
        <section className="mb-12">
          <h2 className="text-3xl font-heading font-bold mb-2">Color Palette</h2>
          <p className="text-muted-foreground mb-6">Neon and Brutal color tokens</p>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="space-y-2">
              <div className="h-16 rounded-lg bg-neon-purple border border-border"></div>
              <p className="text-xs font-mono">Neon Purple</p>
              <p className="text-xs text-muted-foreground">#7C3AED</p>
            </div>
            <div className="space-y-2">
              <div className="h-16 rounded-lg bg-neon-cyan border border-border"></div>
              <p className="text-xs font-mono">Neon Cyan</p>
              <p className="text-xs text-muted-foreground">#0891B2</p>
            </div>
            <div className="space-y-2">
              <div className="h-16 rounded-lg bg-neon-pink border border-border"></div>
              <p className="text-xs font-mono">Neon Pink</p>
              <p className="text-xs text-muted-foreground">#DB2777</p>
            </div>
            <div className="space-y-2">
              <div className="h-16 rounded-lg bg-brutal-yellow border border-border"></div>
              <p className="text-xs font-mono">Brutal Yellow</p>
              <p className="text-xs text-muted-foreground">#FACC15</p>
            </div>
            <div className="space-y-2">
              <div className="h-16 rounded-lg bg-brutal-success border border-border"></div>
              <p className="text-xs font-mono">Success Green</p>
              <p className="text-xs text-muted-foreground">#22C55E</p>
            </div>
          </div>
        </section>

        {/* Call to Action */}
        <section className="mb-12 text-center">
          <Card className="p-12 gradient text-white">
            <h2 className="text-3xl font-heading font-bold mb-4">Ready to Build?</h2>
            <p className="text-lg mb-6 max-w-2xl mx-auto">
              Start creating amazing projects with Ghost Agent. All components are production-ready and fully documented.
            </p>
            <div className="flex gap-4 justify-center flex-wrap">
              <Button variant="brutal" size="lg">Get Started</Button>
              <Button variant="glass" size="lg">View Docs</Button>
            </div>
          </Card>
        </section>
      </main>
    </div>
  );
}
