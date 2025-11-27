/**
 * Contact page for Ghost Agent
 * Get in touch with the Ghost Agent team
 * @module pages/contact
 */

import { useState } from 'react';
import { EnvelopeIcon, PhoneIcon, MapPinIcon } from '@heroicons/react/24/outline';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Navbar } from '../components/layout/navbar';
import { Footer, FooterContent, FooterGrid, FooterSection, FooterBrand, FooterBrandText, FooterTitle, FooterText, FooterLink, FooterDivider, FooterBottom, FooterCopyright } from '../components/layout/footer';
import { HologramLogo } from '../components/logo/hologram-logo';
import { useSession, signIn } from 'next-auth/react';

export default function ContactPage(): JSX.Element {
  const { data: session } = useSession();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Here you would send the form data to your backend
    console.log('Form submitted:', formData);
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
    setFormData({ name: '', email: '', subject: '', message: '' });
  };

  const contactInfo = [
    {
      icon: EnvelopeIcon,
      title: 'Email',
      value: 'hello@ghostagent.dev',
      href: 'mailto:hello@ghostagent.dev',
    },
    {
      icon: PhoneIcon,
      title: 'Phone',
      value: '+1 (555) 123-4567',
      href: 'tel:+15551234567',
    },
    {
      icon: MapPinIcon,
      title: 'Address',
      value: 'San Francisco, CA',
      href: '#',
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
                <span className="text-foreground">Get in Touch with</span>
                <br />
                <span className="gradient-text">the Ghost Agent Team</span>
              </h1>
              
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Have a question or feedback? We'd love to hear from you. Get in touch with our team.
              </p>
            </section>

            <section className="grid md:grid-cols-2 gap-12 mb-20">
              {/* Contact Form */}
              <div className="p-8 rounded-2xl bg-card/50 dark:bg-card/30 backdrop-blur-sm border-2 border-neon-purple/20 dark:border-white/10">
                <h2 className="text-2xl font-heading font-bold text-foreground mb-6">
                  Send us a message
                </h2>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">Name</label>
                    <Input
                      type="text"
                      placeholder="Your name"
                      value={formData.name}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, name: e.target.value })}
                      required
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">Email</label>
                    <Input
                      type="email"
                      placeholder="you@example.com"
                      value={formData.email}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, email: e.target.value })}
                      required
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">Subject</label>
                    <Input
                      type="text"
                      placeholder="How can we help?"
                      value={formData.subject}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, subject: e.target.value })}
                      required
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">Message</label>
                    <Textarea
                      placeholder="Your message..."
                      value={formData.message}
                      onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({ ...formData, message: e.target.value })}
                      required
                      className="w-full"
                      rows={5}
                    />
                  </div>

                  <Button type="submit" variant="brutal" size="lg" className="w-full">
                    Send Message
                  </Button>

                  {submitted && (
                    <div className="p-4 rounded-lg bg-neon-purple/20 border border-neon-purple text-neon-purple text-sm">
                      ✓ Message sent successfully! We'll get back to you soon.
                    </div>
                  )}
                </form>
              </div>

              {/* Contact Info */}
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-heading font-bold text-foreground mb-6">
                    Other ways to reach us
                  </h2>
                </div>

                {contactInfo.map((info, idx) => (
                  <a
                    key={idx}
                    href={info.href}
                    className="p-6 rounded-2xl bg-card/50 dark:bg-card/30 backdrop-blur-sm border-2 border-neon-purple/20 dark:border-white/10 hover:border-neon-purple/50 dark:hover:border-white/20 transition-all group"
                  >
                    <div className="flex items-start gap-4">
                      <div className="inline-flex p-3 rounded-xl bg-gradient-to-br from-neon-purple to-neon-blue">
                        <info.icon className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-lg font-heading font-bold text-foreground group-hover:text-neon-purple transition-colors">
                          {info.title}
                        </h3>
                        <p className="text-muted-foreground">
                          {info.value}
                        </p>
                      </div>
                    </div>
                  </a>
                ))}

                <div className="p-6 rounded-2xl bg-gradient-to-br from-neon-purple/10 to-neon-blue/10 border-2 border-neon-purple/30">
                  <h3 className="text-lg font-heading font-bold text-foreground mb-2">
                    Response Time
                  </h3>
                  <p className="text-muted-foreground">
                    We typically respond to all inquiries within 24 hours during business days.
                  </p>
                </div>
              </div>
            </section>

            <section className="relative p-12 rounded-3xl overflow-hidden w-full text-center flex flex-col items-center mb-20">
              <div className="absolute inset-0 bg-gradient-to-br dark:from-neon-purple/20 dark:via-neon-blue/10 dark:to-neon-cyan/20 from-neon-purple/15 via-neon-blue/10 to-neon-cyan/15" />
              <div className="absolute inset-0 border border-neon-purple/20 dark:border-white/10 rounded-3xl" />
              
              <div className="relative z-10 flex flex-col items-center">
                <h2 className="text-4xl md:text-5xl font-heading font-black mb-4">
                  Ready to get <span className="gradient-text">started</span>?
                </h2>
                <p className="text-lg text-muted-foreground mb-8">
                  Start building amazing projects with Ghost Agent today
                </p>
                <Button variant="brutal" size="lg" onClick={() => window.location.href = '/'}>
                  Go Home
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
