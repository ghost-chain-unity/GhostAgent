/**
 * Pricing page for Ghost Agent
 * Showcases pricing plans and billing information
 * @module pages/pricing
 */

import { CheckIcon } from '@heroicons/react/24/outline';
import { Button } from '../components/ui/button';
import { Navbar } from '../components/layout/navbar';
import { Footer, FooterContent, FooterGrid, FooterSection, FooterBrand, FooterBrandText, FooterTitle, FooterText, FooterLink, FooterDivider, FooterBottom, FooterCopyright } from '../components/layout/footer';
import { HologramLogo } from '../components/logo/hologram-logo';
import { useSession, signIn } from 'next-auth/react';

export default function PricingPage(): JSX.Element {
  const { data: session } = useSession();

  const plans = [
    {
      name: 'Free Tier',
      price: '$0',
      description: 'Perfect for trying Ghost Agent',
      features: [
        'Up to 5 projects/month',
        'Basic AI models',
        'Community support',
        'GitHub integration',
      ],
      cta: 'Get Started',
      highlighted: false,
    },
    {
      name: 'Pro',
      price: '$29',
      period: '/month',
      description: 'For active developers',
      features: [
        'Unlimited projects',
        'All AI models',
        'Priority support',
        'Advanced analytics',
        'Custom templates',
        'API access',
      ],
      cta: 'Start Free Trial',
      highlighted: true,
    },
    {
      name: 'Enterprise',
      price: 'Custom',
      description: 'For teams and organizations',
      features: [
        'Everything in Pro',
        'Dedicated support',
        'Custom AI training',
        'On-premise option',
        'Team management',
        'SLA guarantee',
      ],
      cta: 'Contact Sales',
      highlighted: false,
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
                <span className="text-foreground">Simple, Transparent</span>
                <br />
                <span className="gradient-text">Pricing for Everyone</span>
              </h1>
              
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Choose the perfect plan for your development needs. No hidden fees, cancel anytime.
              </p>
            </section>

            <section className="mb-20">
              <div className="grid md:grid-cols-3 gap-8">
                {plans.map((plan, idx) => (
                  <div 
                    key={idx} 
                    className={`p-8 rounded-2xl backdrop-blur-sm border-2 transition-all ${
                      plan.highlighted
                        ? 'bg-gradient-to-br from-neon-purple/10 to-neon-blue/10 border-neon-purple/50 scale-105 shadow-glow-purple'
                        : 'bg-card/50 dark:bg-card/30 border-neon-purple/20 dark:border-white/10'
                    }`}
                  >
                    <h3 className="text-2xl font-heading font-bold text-foreground mb-2">
                      {plan.name}
                    </h3>
                    <div className="mb-4">
                      <div className="text-4xl font-black text-foreground">{plan.price}</div>
                      {plan.period && <div className="text-muted-foreground">{plan.period}</div>}
                      <p className="text-sm text-muted-foreground mt-2">{plan.description}</p>
                    </div>

                    <Button 
                      variant={plan.highlighted ? 'brutal' : 'outline-glow'}
                      size="lg" 
                      className="w-full mb-8"
                      onClick={() => session ? window.location.href = '/' : signIn('github')}
                    >
                      {plan.cta}
                    </Button>

                    <ul className="space-y-3">
                      {plan.features.map((feature, fidx) => (
                        <li key={fidx} className="flex items-center gap-3 text-muted-foreground">
                          <CheckIcon className="h-5 w-5 text-neon-purple flex-shrink-0" />
                          <span>{feature}</span>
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
                  Have questions about <span className="gradient-text">pricing</span>?
                </h2>
                <p className="text-lg text-muted-foreground mb-8">
                  Our team is here to help. Contact us for custom quotes and special offers.
                </p>
                <Button variant="brutal" size="lg" onClick={() => window.location.href = '/contact'}>
                  Contact Sales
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
