/**
 * Landing page for Ghost Agent
 * Showcases AI-powered code generation platform features
 * @module pages/index
 */

import { useSession, signIn, signOut } from 'next-auth/react';
import { useState, useMemo } from 'react';
import { StarIcon } from '@heroicons/react/24/solid';
import {
  CodeBracketIcon,
  CpuChipIcon,
  BoltIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  RocketLaunchIcon,
  CubeTransparentIcon,
  CommandLineIcon,
  CloudArrowUpIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import { GithubIcon } from '@/components/icons/github-icon';
import { Button } from '../components/ui/button';
import { Navbar } from '../components/layout/navbar';
import { HologramLogo } from '../components/logo/hologram-logo';
import { TerminalSimulator } from '../components/terminal/terminal-simulator';
import {
  Footer,
  FooterContent,
  FooterGrid,
  FooterSection,
  FooterBrand,
  FooterBrandText,
  FooterTitle,
  FooterText,
  FooterLink,
  FooterDivider,
  FooterBottom,
  FooterCopyright,
} from '../components/layout/footer';

/**
 * Home page component
 * @returns {JSX.Element} Landing page with hero, features, and CTA sections
 */
export default function Page(): JSX.Element {
  const { data: session } = useSession();
  const [animationDone, setAnimationDone] = useState(false);

  const terminalLines = useMemo(
    () => [
      { text: 'ghost-agent fix', delay: 0, speed: 40 },
      { text: 'Debugged', delay: 500, speed: 50 },
      { text: 'Refactored', delay: 300, speed: 50 },
      { text: 'Dependencies updated', delay: 300, speed: 40 },
    ],
    []
  );

  async function generate() {
    const res = await fetch(process.env.NEXT_PUBLIC_AGENT_URL + '/generate/project', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ template: 'starter', name: 'my-project' }),
    });
    const data = await res.json();
    // Log to ensure generation was successful
    if (data) {
      alert('Generated: ' + JSON.stringify(data).slice(0, 100));
    }
  }

  const features = [
    {
      icon: CpuChipIcon,
      title: 'Multi-Model AI',
      description: 'Powered by DeepSeek, Qwen, and StarCoder models for optimal code generation',
      gradient: 'from-neon-purple to-neon-blue',
      glow: 'group-hover:shadow-glow-purple',
    },
    {
      icon: BoltIcon,
      title: 'Auto Code Fix',
      description: 'Automatically detect and fix bugs, security issues, and performance problems',
      gradient: 'from-neon-yellow to-brutal-orange',
      glow: 'group-hover:shadow-glow-yellow',
    },
    {
      icon: CubeTransparentIcon,
      title: 'Full-Stack Templates',
      description: 'Generate React, Next.js, Node.js, Python, and more with best practices',
      gradient: 'from-neon-cyan to-neon-blue',
      glow: 'group-hover:shadow-glow-cyan',
    },
    {
      icon: CommandLineIcon,
      title: 'GitHub Integration',
      description: 'Direct integration with GitHub for seamless code deployment and PRs',
      gradient: 'from-neon-pink to-neon-purple',
      glow: 'group-hover:shadow-glow-pink',
    },
    {
      icon: CloudArrowUpIcon,
      title: 'IPFS Storage',
      description: 'Projects stored on IPFS for immutable, distributed file access',
      gradient: 'from-neon-blue to-neon-cyan',
      glow: 'group-hover:shadow-glow-cyan',
    },
    {
      icon: StarIcon,
      title: 'Premium Quality',
      description: 'Enterprise-grade code with tests, documentation, and best practices',
      gradient: 'from-neon-yellow to-neon-pink',
      glow: 'group-hover:shadow-glow-yellow',
    },
  ];

  return (
    <div className="relative w-full min-h-screen bg-background">
      <div className="relative z-10 min-h-screen flex flex-col">
      <Navbar variant="glass">
        {!session ? (
          <Button 
            variant="brutal" 
            size="sm" 
            onClick={() => signIn('github')}
            className="bg-purple-500 dark:bg-purple-600 border-purple-600 dark:border-purple-700 text-white hover:shadow-brutal-lg"
          >
            <GithubIcon className="h-4 w-4" />
            Sign in with GitHub
          </Button>
        ) : (
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:inline">
              {session.user?.email}
            </span>
            <Button variant="ghost" size="sm" onClick={() => signOut()}>
              Sign out
            </Button>
          </div>
        )}
      </Navbar>

      <main className="relative flex-1 pt-32 pb-20 px-4 flex flex-col">
        <div className="w-full max-w-6xl mx-auto flex flex-col">
          <section className="w-full text-center mb-32 flex flex-col items-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-neon-purple/10 dark:bg-neon-purple/20 border border-neon-purple/30 text-neon-purple text-sm font-medium mb-8">
              <SparklesIcon className="h-4 w-4" />
              AI-Powered Code Generation
            </div>
            
            <h1 className="text-5xl md:text-7xl font-heading font-black mb-6 leading-tight">
              <span className="text-foreground">Build Faster with</span>
              <br />
              <span className="gradient-text">Ghost Agent</span>
            </h1>
            
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
              Transform your ideas into production-ready code with the power of AI.
              Generate full-stack projects, fix bugs automatically, and ship faster than ever.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button 
                variant="brutal" 
                size="lg" 
                onClick={() => (session ? generate() : signIn('github'))}
                suppressHydrationWarning
                className={animationDone ? 'cta-highlight' : ''}
              >
                <RocketLaunchIcon className="h-5 w-5" />
                {session ? 'BUILD NOW' : 'START BUILD'}
              </Button>
              <Button variant="outline-glow" size="lg">
                <CodeBracketIcon className="h-5 w-5" />
                View Demo
              </Button>
            </div>

            <div className="flex items-center justify-center gap-6 mt-10 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <CheckCircleIcon className="h-5 w-5 text-brutal-success" />
                Free Tier
              </div>
              <div className="flex items-center gap-2">
                <CheckCircleIcon className="h-5 w-5 text-brutal-success" />
                Usage-based
              </div>
              <div className="flex items-center gap-2">
                <CheckCircleIcon className="h-5 w-5 text-brutal-success" />
                GitHub Native
              </div>
            </div>
          </section>

          <section id="features" className="mb-32">
            <div className="text-center mb-16">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brutal-yellow text-brutal-black text-sm font-bold uppercase tracking-wide border-2 border-brutal-black shadow-brutal-sm mb-6">
                Features
              </div>
              <h2 className="text-4xl md:text-5xl font-heading font-black mb-4">
                Everything you need to <span className="gradient-text">ship fast</span>
              </h2>
              <p className="text-lg text-muted-foreground max-w-xl mx-auto">
                Powerful AI capabilities wrapped in a beautiful, intuitive interface
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((feature, idx) => (
                <div
                  key={idx}
                  className={`group relative p-6 rounded-2xl bg-card/50 dark:bg-card/30 backdrop-blur-sm border border-neon-purple/20 dark:border-white/10 transition-all duration-300 hover:border-neon-purple/50 dark:hover:border-white/20 hover:-translate-y-1 ${feature.glow} card-shine`}
                >
                  <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${feature.gradient} mb-4`}>
                    <feature.icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-xl font-heading font-bold text-foreground mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="mb-32">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-heading font-black mb-4 gradient-text">
                Watch It In Action
              </h2>
              <p className="text-muted-foreground mb-8">See Ghost Agent fix code in real-time</p>
            </div>
            <div className="flex flex-col items-center gap-8">
              <TerminalSimulator
                lines={terminalLines}
                className="max-w-md w-full"
                onComplete={() => setAnimationDone(true)}
              />
              {animationDone && (
                <button
                  onClick={() => (session ? generate() : signIn('github'))}
                  className="px-6 py-3 bg-brutal-yellow text-black font-bold rounded-lg hover:bg-yellow-400 transition-all duration-300 scale-104 shadow-[0_0_30px_rgba(250,204,21,0.6)] dark:shadow-[0_0_30px_rgba(168,85,247,0.6)]"
                >
                  🚀 {session ? 'BUILD NOW' : 'START BUILD'}
                </button>
              )}
            </div>
          </section>

          <section id="how-it-works" className="mb-32">
            <div className="text-center mb-16">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-neon-cyan/10 dark:bg-neon-cyan/20 border border-neon-cyan/30 text-neon-cyan text-sm font-medium mb-6">
                <RocketLaunchIcon className="h-4 w-4" />
                How It Works
              </div>
              <h2 className="text-4xl md:text-5xl font-heading font-black mb-4">
                From idea to code in <span className="gradient-text">seconds</span>
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {[
                { num: '01', title: 'Describe Your Project', desc: 'Tell Ghost Agent what you want to build in plain English', color: 'text-neon-purple', border: 'border-neon-purple/30 dark:border-neon-purple/20 hover:border-neon-purple/60 dark:hover:border-neon-purple/40', shadow: 'hover:shadow-glow-purple' },
                { num: '02', title: 'AI Generates Code', desc: 'Our multi-model AI creates production-ready code instantly', color: 'text-neon-cyan', border: 'border-neon-cyan/30 dark:border-neon-cyan/20 hover:border-neon-cyan/60 dark:hover:border-neon-cyan/40', shadow: 'hover:shadow-glow-cyan' },
                { num: '03', title: 'Deploy & Iterate', desc: 'Download, deploy to GitHub, and continue improving with AI', color: 'text-brutal-yellow', border: 'border-brutal-yellow/30 dark:border-brutal-yellow/20 hover:border-brutal-yellow/60 dark:hover:border-brutal-yellow/40', shadow: 'hover:shadow-glow-yellow' },
              ].map((step, idx) => (
                <div
                  key={idx}
                  className={`relative p-8 rounded-2xl bg-card/50 dark:bg-card/30 backdrop-blur-sm border ${step.border} transition-all duration-300 ${step.shadow}`}
                >
                  <div className={`text-6xl font-heading font-black ${step.color} mb-4 opacity-80`}>
                    {step.num}
                  </div>
                  <h3 className="text-xl font-heading font-bold mb-2">{step.title}</h3>
                  <p className="text-muted-foreground">{step.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="w-full text-center flex flex-col items-center">
            <div className="relative p-8 md:p-12 rounded-3xl overflow-hidden w-full">
              <div className="absolute inset-0 bg-gradient-to-br dark:from-neon-purple/20 dark:via-neon-blue/10 dark:to-neon-cyan/20 from-neon-purple/15 via-neon-blue/10 to-neon-cyan/15" />
              <div className="absolute inset-0 border border-neon-purple/20 dark:border-white/10 rounded-3xl" />
              
              <div className="relative z-10 flex flex-col items-center">
                <h2 className="text-4xl md:text-5xl font-heading font-black mb-4">
                  Ready to build something <span className="gradient-text">amazing</span>?
                </h2>
                <p className="text-lg text-muted-foreground mb-8">
                  Join developers worldwide who are shipping faster with Ghost Agent
                </p>
                <Button
                  variant="brutal"
                  size="lg"
                  onClick={() => (session ? generate() : signIn('github'))}
                  suppressHydrationWarning
                >
                  {session ? 'BUILD NOW' : 'START BUILD'}
                  <ArrowRightIcon className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </section>
        </div>
      </main>
      </div>

      <Footer>
        <FooterContent>
          <FooterGrid>
            <FooterSection>
              <FooterBrand>
                <HologramLogo className="h-6 w-6" />
                <FooterBrandText>
                  <FooterTitle className="text-lg">Ghost Agent</FooterTitle>
                  <FooterText>AI-Powered Code Generation</FooterText>
                </FooterBrandText>
              </FooterBrand>
            </FooterSection>

            <FooterSection>
              <FooterTitle>Product</FooterTitle>
              <FooterLink href="#features">Features</FooterLink>
              <FooterLink href="#showcase">Components</FooterLink>
              <FooterLink href="/design-system">Design System</FooterLink>
              <FooterLink href="#pricing">Pricing</FooterLink>
            </FooterSection>

            <FooterSection>
              <FooterTitle>Developers</FooterTitle>
              <FooterLink href="#api">API Docs</FooterLink>
              <FooterLink href="#github">GitHub</FooterLink>
              <FooterLink href="#examples">Examples</FooterLink>
              <FooterLink href="#support">Support</FooterLink>
            </FooterSection>

            <FooterSection>
              <FooterTitle>Legal</FooterTitle>
              <FooterLink href="#privacy">Privacy Policy</FooterLink>
              <FooterLink href="#terms">Terms of Service</FooterLink>
              <FooterLink href="#security">Security</FooterLink>
              <FooterLink href="#contact">Contact</FooterLink>
            </FooterSection>
          </FooterGrid>

          <FooterDivider />

          <FooterBottom>
            <FooterCopyright>© 2025 Ghost Agent. All rights reserved. • Built with AI & Passion</FooterCopyright>
          </FooterBottom>
        </FooterContent>
      </Footer>
    </div>
  );
}
