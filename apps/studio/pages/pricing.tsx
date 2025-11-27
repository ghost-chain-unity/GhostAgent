/**
 * Pricing page for Ghost Agent
 * Showcases pricing plans and billing information
 * @module pages/pricing
 */

import { useState } from 'react';
import { CheckIcon } from '@heroicons/react/24/outline';
import { Button } from '../components/ui/button';
import { Navbar } from '../components/layout/navbar';
import { GhostAgentFooter } from '../components/layout/footer';
import { useSession, signIn } from 'next-auth/react';

export default function PricingPage(): JSX.Element {
  const { data: session } = useSession();
  const [annual, setAnnual] = useState(false);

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
      price: '$0.99',
      period: '/generation',
      description: 'Pay only for what you use',
      features: [
        'Unlimited projects',
        'All AI models',
        'Priority support',
        'Advanced analytics',
        'Custom templates',
        'API access',
      ],
      cta: 'Start Building',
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

            <section className="mb-12 flex justify-center items-center gap-4">
              <span className={`font-semibold ${!annual ? 'text-foreground' : 'text-muted-foreground'}`}>Monthly</span>
              <button 
                onClick={() => setAnnual(!annual)} 
                className="relative inline-flex h-8 w-14 items-center rounded-full border-2 border-black dark:border-white bg-neon-purple dark:bg-yellow-300 transition-all"
              >
                <span className={`inline-block h-6 w-6 transform rounded-full bg-white dark:bg-black transition ${annual ? 'translate-x-7' : 'translate-x-1'}`} />
              </button>
              <span className={`font-semibold ${annual ? 'text-foreground' : 'text-muted-foreground'}`}>Annual <span className="text-yellow-500">-20%</span></span>
            </section>

            <section className="mb-20">
              <div className="grid md:grid-cols-3 gap-6">
                {plans.map((plan, idx) => (
                  <div 
                    key={idx} 
                    className={`relative p-6 transition-all ${
                      plan.highlighted
                        ? 'rounded-none border-4 border-neon-purple/50 dark:border-yellow-300 bg-neon-purple/20 dark:bg-yellow-300 scale-105 shadow-brutal-lg'
                        : 'rounded-2xl border-2 border-neon-purple/20 dark:border-white/10 backdrop-blur-sm bg-card/50 dark:bg-card/30'
                    }`}
                  >
                    {plan.highlighted && (
                      <div className="absolute -top-3 -right-3 bg-neon-purple dark:bg-yellow-300 text-white dark:text-black px-3 py-1 rounded-none border-2 border-neon-purple dark:border-yellow-300 font-heading font-black uppercase text-xs">
                        Best Value
                      </div>
                    )}
                    <h3 className={`text-xl font-heading font-black mb-2 uppercase tracking-wider ${plan.highlighted ? 'text-neon-purple dark:text-black' : 'text-foreground'}`}>
                      {plan.name}
                    </h3>
                    <div className="mb-4">
                      <div className={`text-4xl font-black mb-1 ${plan.highlighted ? 'text-neon-purple dark:text-black' : 'text-foreground'}`}>
                        {plan.price}
                      </div>
                      {plan.period && <div className={`font-heading font-bold uppercase tracking-wide text-xs ${plan.highlighted ? 'text-neon-purple/70 dark:text-black/70' : 'text-muted-foreground'}`}>{plan.period}</div>}
                      <p className={`text-xs mt-1 ${plan.highlighted ? 'text-neon-purple/60 dark:text-black/60' : 'text-muted-foreground'}`}>{plan.description}</p>
                    </div>

                    <Button 
                      variant="brutal" 
                      size="sm"
                      className={`w-full mb-5 ${plan.highlighted ? 'bg-neon-purple dark:bg-yellow-300 text-white dark:text-black border-2 border-neon-purple dark:border-yellow-300' : ''}`}
                      onClick={() => session ? window.location.href = '/' : signIn('github')}
                    >
                      {plan.cta}
                    </Button>

                    <ul className={`space-y-2 ${plan.highlighted ? 'text-neon-purple dark:text-black' : ''}`}>
                      {plan.features.map((feature, fidx) => (
                        <li key={fidx} className="flex items-center gap-2">
                          <CheckIcon className={`h-4 w-4 flex-shrink-0 ${plan.highlighted ? 'text-neon-purple dark:text-black' : 'text-neon-purple'}`} />
                          <span className={`text-sm ${plan.highlighted ? 'text-neon-purple/80 dark:text-black/80' : 'text-muted-foreground'}`}>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section className="mb-20">
              <h2 className="text-4xl font-heading font-black text-foreground mb-8 text-center">Frequently Asked Questions</h2>
              <div className="grid gap-4 max-w-2xl mx-auto">
                {[
                  { q: 'Can I switch plans anytime?', a: 'Yes! Switch or cancel your plan at any time. No long-term contracts required.' },
                  { q: 'Do you offer discounts for annual billing?', a: 'Yes! Annual plans come with 20% discount compared to monthly billing.' },
                  { q: 'What payment methods do you accept?', a: 'We accept all major credit cards, PayPal, and wire transfers for enterprise.' },
                  { q: 'Is there a free trial?', a: 'Yes! Free Tier includes 5 projects/month. No credit card required to start.' },
                ].map((faq, idx) => (
                  <div key={idx} className="p-4 rounded-xl border-2 border-neon-purple/30 dark:border-yellow-300/30 bg-card/50 dark:bg-card/30">
                    <h3 className="font-heading font-bold text-foreground mb-2">{faq.q}</h3>
                    <p className="text-sm text-muted-foreground">{faq.a}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="relative p-12 rounded-3xl overflow-hidden w-full text-center flex flex-col items-center mb-20">
              <div className="absolute inset-0 bg-gradient-to-br dark:from-neon-purple/20 dark:via-neon-blue/10 dark:to-neon-cyan/20 from-neon-purple/15 via-neon-blue/10 to-neon-cyan/15" />
              <div className="absolute inset-0 border border-neon-purple/20 dark:border-yellow-300/20 rounded-3xl" />
              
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

      <GhostAgentFooter />
    </div>
  );
}
