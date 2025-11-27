/**
 * Support page for Ghost Agent
 * Provides help, documentation, and support options
 * @module pages/support
 */

import { QuestionMarkCircleIcon, EnvelopeIcon, DocumentTextIcon } from '@heroicons/react/24/outline';
import { Button } from '../components/ui/button';
import { Navbar } from '../components/layout/navbar';
import { Footer, FooterContent, FooterGrid, FooterSection, FooterBrand, FooterBrandText, FooterTitle, FooterText, FooterLink, FooterDivider, FooterBottom, FooterCopyright } from '../components/layout/footer';
import { HologramLogo } from '../components/logo/hologram-logo';
import { useSession, signIn } from 'next-auth/react';

export default function SupportPage(): JSX.Element {
  const { data: session } = useSession();

  const supportOptions = [
    {
      icon: DocumentTextIcon,
      title: 'Documentation',
      description: 'Browse our comprehensive guides and API documentation',
      action: 'Read Docs',
      href: '#docs',
    },
    {
      icon: QuestionMarkCircleIcon,
      title: 'FAQ',
      description: 'Find answers to common questions about Ghost Agent',
      action: 'View FAQ',
      href: '#faq',
    },
    {
      icon: EnvelopeIcon,
      title: 'Email Support',
      description: 'Get in touch with our support team directly',
      action: 'Email Us',
      href: '/contact',
    },
  ];

  const faqs = [
    {
      question: 'How do I get started with Ghost Agent?',
      answer: 'Sign up with your GitHub account, choose a template, describe your project, and let Ghost Agent generate production-ready code for you.'
    },
    {
      question: 'What AI models does Ghost Agent use?',
      answer: 'We support DeepSeek, Qwen, and StarCoder. The platform automatically selects the best model for your project type.'
    },
    {
      question: 'Can I use Ghost Agent for commercial projects?',
      answer: 'Yes! Ghost Agent is designed for both personal and commercial use. All generated code is yours to use, modify, and deploy.'
    },
    {
      question: 'Is my code private?',
      answer: 'Absolutely. Your code is stored securely on IPFS and is only accessible to you. We never share or use your code for training.'
    },
    {
      question: 'What programming languages are supported?',
      answer: 'Ghost Agent supports React, Next.js, Node.js, Python, Go, Rust, TypeScript, and more. Check our documentation for the full list.'
    },
    {
      question: 'Do you offer a free trial?',
      answer: 'Yes! The Free Tier includes up to 5 projects per month. No credit card required.'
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
                <span className="text-foreground">We're here to</span>
                <br />
                <span className="gradient-text">help you succeed</span>
              </h1>
              
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Get answers, documentation, and support from our team whenever you need it.
              </p>
            </section>

            <section className="mb-20">
              <div className="grid md:grid-cols-3 gap-8">
                {supportOptions.map((option, idx) => (
                  <div key={idx} className="p-8 rounded-2xl bg-card/50 dark:bg-card/30 backdrop-blur-sm border-2 border-neon-purple/20 dark:border-white/10 hover:border-neon-purple/50 dark:hover:border-white/20 transition-all">
                    <div className="inline-flex p-3 rounded-xl bg-gradient-to-br from-neon-purple to-neon-blue mb-4">
                      <option.icon className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="text-2xl font-heading font-bold text-foreground mb-2">
                      {option.title}
                    </h3>
                    <p className="text-muted-foreground mb-6">
                      {option.description}
                    </p>
                    <Button 
                      variant="outline-glow" 
                      size="sm"
                      onClick={() => window.location.href = option.href}
                    >
                      {option.action}
                    </Button>
                  </div>
                ))}
              </div>
            </section>

            <section className="mb-20">
              <div className="mb-12">
                <h2 className="text-4xl font-heading font-black text-foreground mb-4">
                  Frequently Asked Questions
                </h2>
                <p className="text-muted-foreground">
                  Quick answers to common questions about Ghost Agent
                </p>
              </div>

              <div className="space-y-6">
                {faqs.map((faq, idx) => (
                  <div key={idx} className="p-6 rounded-2xl bg-card/50 dark:bg-card/30 backdrop-blur-sm border-2 border-neon-purple/20 dark:border-white/10 hover:border-neon-purple/50 dark:hover:border-white/20 transition-all">
                    <h3 className="text-lg font-heading font-bold text-foreground mb-3">
                      {faq.question}
                    </h3>
                    <p className="text-muted-foreground">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="relative p-12 rounded-3xl overflow-hidden w-full text-center flex flex-col items-center mb-20">
              <div className="absolute inset-0 bg-gradient-to-br dark:from-neon-purple/20 dark:via-neon-blue/10 dark:to-neon-cyan/20 from-neon-purple/15 via-neon-blue/10 to-neon-cyan/15" />
              <div className="absolute inset-0 border border-neon-purple/20 dark:border-white/10 rounded-3xl" />
              
              <div className="relative z-10 flex flex-col items-center">
                <h2 className="text-4xl md:text-5xl font-heading font-black mb-4">
                  Didn't find what you're looking for?
                </h2>
                <p className="text-lg text-muted-foreground mb-8">
                  Contact our support team and we'll be happy to help
                </p>
                <Button variant="brutal" size="lg" onClick={() => window.location.href = '/contact'}>
                  Contact Support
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
