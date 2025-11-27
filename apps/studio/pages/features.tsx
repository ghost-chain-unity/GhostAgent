/**
 * Features page for Ghost Agent
 * Showcases all AI-powered code generation features
 * @module pages/features
 */

import {
  CpuChipIcon,
  BoltIcon,
  CubeTransparentIcon,
  CommandLineIcon,
  CloudArrowUpIcon,
  SparklesIcon,
  CheckIcon,
} from '@heroicons/react/24/outline';
import { Button } from '../components/ui/button';
import { Navbar } from '../components/layout/navbar';
import { Footer, FooterContent, FooterGrid, FooterSection, FooterBrand, FooterBrandText, FooterTitle, FooterText, FooterLink, FooterDivider, FooterBottom, FooterCopyright } from '../components/layout/footer';
import { HologramLogo } from '../components/logo/hologram-logo';
import { useSession, signIn } from 'next-auth/react';

export default function FeaturesPage(): JSX.Element {
  const { data: session } = useSession();

  const features = [
    {
      icon: CpuChipIcon,
      title: 'Multi-Model AI',
      description: 'Powered by DeepSeek, Qwen, and StarCoder models for optimal code generation',
      details: ['Automatic model selection', 'Fallback chains for reliability', 'Best model for each task']
    },
    {
      icon: BoltIcon,
      title: 'Auto Code Fix',
      description: 'Automatically detect and fix bugs, security issues, and performance problems',
      details: ['Real-time bug detection', 'Security vulnerability scanning', 'Performance optimization']
    },
    {
      icon: CubeTransparentIcon,
      title: 'Full-Stack Templates',
      description: 'Generate React, Next.js, Node.js, Python, and more with best practices',
      details: ['13+ project templates', 'Best practices included', 'Production-ready code']
    },
    {
      icon: CommandLineIcon,
      title: 'GitHub Integration',
      description: 'Direct integration with GitHub for seamless code deployment and PRs',
      details: ['Automatic repository creation', 'Direct GitHub commits', 'Pull request generation']
    },
    {
      icon: CloudArrowUpIcon,
      title: 'IPFS Storage',
      description: 'Projects stored on IPFS for immutable, distributed file access',
      details: ['Decentralized storage', 'Content-addressable files', 'Immutable history']
    },
    {
      icon: SparklesIcon,
      title: 'Premium Quality',
      description: 'Enterprise-grade code with tests, documentation, and best practices',
      details: ['Unit tests included', 'API documentation', 'Code comments']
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
              Sign in with GitHub
            </Button>
          ) : (
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground hidden sm:inline">
                {session.user?.email}
              </span>
            </div>
          )}
        </Navbar>

        <main className="relative flex-1 pt-32 pb-20 px-4 flex flex-col">
          <div className="w-full max-w-6xl mx-auto flex flex-col">
            <section className="w-full text-center mb-20 flex flex-col items-center">
              <h1 className="text-5xl md:text-6xl font-heading font-black mb-6 leading-tight">
                <span className="text-foreground">Powerful Features for</span>
                <br />
                <span className="gradient-text">Next-Generation Development</span>
              </h1>
              
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Ghost Agent is packed with AI capabilities designed to accelerate your development workflow and ship production-ready code faster than ever.
              </p>
            </section>

            <section className="mb-20">
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {features.map((feature, idx) => (
                  <div key={idx} className="p-8 rounded-2xl bg-card/50 dark:bg-card/30 backdrop-blur-sm border-2 border-neon-purple/20 dark:border-white/10 hover:border-neon-purple/50 dark:hover:border-white/20 transition-all">
                    <div className="inline-flex p-3 rounded-xl bg-gradient-to-br from-neon-purple to-neon-blue mb-4">
                      <feature.icon className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="text-2xl font-heading font-bold text-foreground mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-muted-foreground mb-4">
                      {feature.description}
                    </p>
                    <ul className="space-y-2">
                      {feature.details.map((detail, didx) => (
                        <li key={didx} className="flex items-center gap-2 text-sm text-muted-foreground">
                          <CheckIcon className="h-4 w-4 text-neon-purple" />
                          {detail}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section className="relative p-12 rounded-3xl overflow-hidden w-full text-center flex flex-col items-center mb-20">
              <div className="absolute inset-0 bg-gradient-to-br dark:from-neon-purple/20 dark:via-neon-blue/10 dark:to-neon-cyan/20 from-neon-purple/15 via-neon-blue/10 to-neon-cyan/15" />
              <div className="absolute inset-0 border border-neon-purple/20 dark:border-white/10 rounded-3xl" />
              
              <div className="relative z-10 flex flex-col items-center">
                <h2 className="text-4xl md:text-5xl font-heading font-black mb-4">
                  Ready to experience <span className="gradient-text">the future of development</span>?
                </h2>
                <p className="text-lg text-muted-foreground mb-8 max-w-2xl">
                  Join thousands of developers shipping faster with Ghost Agent
                </p>
                <Button 
                  variant="brutal" 
                  size="lg" 
                  onClick={() => session ? window.location.href = '/' : signIn('github')}
                >
                  {session ? 'Go to Dashboard' : 'Get Started Free'}
                </Button>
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
              <FooterLink href="/features">Features</FooterLink>
              <FooterLink href="/pricing">Pricing</FooterLink>
              <FooterLink href="/support">Support</FooterLink>
            </FooterSection>

            <FooterSection>
              <FooterTitle>Company</FooterTitle>
              <FooterLink href="/">Home</FooterLink>
              <FooterLink href="/contact">Contact</FooterLink>
              <FooterLink href="#github">GitHub</FooterLink>
            </FooterSection>

            <FooterSection>
              <FooterTitle>Legal</FooterTitle>
              <FooterLink href="#privacy">Privacy Policy</FooterLink>
              <FooterLink href="#terms">Terms of Service</FooterLink>
              <FooterLink href="#security">Security</FooterLink>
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
