/**
 * Contact page for Ghost Agent
 * Get in touch with the Ghost Agent team
 * @module pages/contact
 */

import { useState } from 'react';
import { EnvelopeIcon, PhoneIcon, MapPinIcon, ClockIcon } from '@heroicons/react/24/outline';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Navbar } from '../components/layout/navbar';
import { GhostAgentFooter } from '../components/layout/footer';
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
                We typically respond within 24 hours. Choose your preferred contact method below.
              </p>
            </section>

            <section className="grid md:grid-cols-2 gap-12 mb-20">
              {/* Quick Contact Options */}
              <div className="space-y-4">
                <h3 className="text-2xl font-heading font-bold text-foreground mb-4">Quick Contact</h3>
                <a href="mailto:hello@ghostagent.dev" className="block p-6 rounded-xl border-4 border-neon-purple dark:border-yellow-300 bg-neon-purple/20 dark:bg-yellow-300 hover:shadow-brutal-lg transition-all">
                  <div className="flex items-center gap-2 font-heading font-bold text-neon-purple dark:text-black mb-2">
                    <EnvelopeIcon className="h-5 w-5" />
                    Email Support
                  </div>
                  <div className="text-sm text-neon-purple/70 dark:text-black/70">hello@ghostagent.dev</div>
                </a>
                <a href="tel:+15551234567" className="block p-6 rounded-xl border-4 border-neon-purple dark:border-yellow-300 bg-neon-purple/20 dark:bg-yellow-300 hover:shadow-brutal-lg transition-all">
                  <div className="flex items-center gap-2 font-heading font-bold text-neon-purple dark:text-black mb-2">
                    <PhoneIcon className="h-5 w-5" />
                    Call Us
                  </div>
                  <div className="text-sm text-neon-purple/70 dark:text-black/70">+1 (555) 123-4567</div>
                </a>
                <div className="p-6 rounded-xl border-2 border-neon-purple/30 dark:border-yellow-300/30 bg-card/50 dark:bg-card/30">
                  <div className="flex items-center gap-2 font-heading font-bold text-foreground mb-2">
                    <ClockIcon className="h-5 w-5" />
                    Response Time
                  </div>
                  <div className="text-sm text-muted-foreground">Usually within 1 business day</div>
                </div>
              </div>

              {/* Simplified Contact Form */}
              <div className="p-8 rounded-2xl bg-card/50 dark:bg-card/30 backdrop-blur-sm border-2 border-neon-purple/20 dark:border-yellow-300/20">
                <h2 className="text-2xl font-heading font-bold text-foreground mb-6">
                  Send a message
                </h2>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">Email *</label>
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
                    <label className="block text-sm font-semibold text-foreground mb-2">Subject *</label>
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
                    <label className="block text-sm font-semibold text-foreground mb-2">Message *</label>
                    <Textarea
                      placeholder="Tell us more..."
                      value={formData.message}
                      onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({ ...formData, message: e.target.value })}
                      required
                      className="w-full"
                      rows={4}
                    />
                  </div>

                  <Button type="submit" variant="brutal" size="lg" className="w-full">
                    Send Message
                  </Button>

                  {submitted && (
                    <div className="p-4 rounded-lg bg-neon-purple/20 dark:bg-yellow-300/20 border border-neon-purple dark:border-yellow-300 text-neon-purple dark:text-black text-sm">
                      ✓ Message sent! We'll respond shortly.
                    </div>
                  )}
                </form>
              </div>

              {/* Contact Info */}
              <div className="space-y-0">
                <div className="mb-8">
                  <h2 className="text-2xl font-heading font-bold text-foreground uppercase tracking-wider">
                    Other ways to reach us
                  </h2>
                </div>

                <div className="space-y-0 border-4 border-neon-purple dark:border-yellow-300">
                  {contactInfo.map((info, idx) => (
                    <a
                      key={idx}
                      href={info.href}
                      className={`p-6 flex items-center gap-4 transition-all hover:bg-neon-purple/10 dark:hover:bg-yellow-300/10 group ${
                        idx < contactInfo.length - 1 ? 'border-b-4 border-neon-purple dark:border-yellow-300' : ''
                      }`}
                    >
                      <div className="inline-flex p-3 bg-neon-purple dark:bg-yellow-300 border-2 border-neon-purple dark:border-yellow-300 rounded-none flex-shrink-0">
                        <info.icon className="h-6 w-6 text-white dark:text-black" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-heading font-bold text-foreground group-hover:text-yellow-500 dark:group-hover:text-neon-purple transition-colors uppercase tracking-wide">
                          {info.title}
                        </h3>
                        <p className="text-muted-foreground text-sm mt-1">
                          {info.value}
                        </p>
                      </div>
                      <div className="hidden md:inline text-muted-foreground group-hover:text-foreground transition-colors">
                        →
                      </div>
                    </a>
                  ))}
                </div>

                <div className="mt-6 p-6 bg-neon-purple dark:bg-yellow-300 border-4 border-neon-purple dark:border-yellow-300 rounded-none">
                  <h3 className="text-lg font-heading font-bold text-white dark:text-black mb-2 uppercase tracking-wide">
                    Response Time
                  </h3>
                  <p className="text-white dark:text-black/90 text-sm">
                    We typically respond to all inquiries within 24 hours during business days.
                  </p>
                </div>
              </div>
            </section>

            <section className="relative p-12 rounded-3xl overflow-hidden w-full text-center flex flex-col items-center mb-20">
              <div className="absolute inset-0 bg-gradient-to-br dark:from-neon-purple/20 dark:via-neon-blue/10 dark:to-neon-cyan/20 from-neon-purple/15 via-neon-blue/10 to-neon-cyan/15" />
              <div className="absolute inset-0 border border-neon-purple/20 dark:border-yellow-300/20 rounded-3xl" />
              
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

      <GhostAgentFooter />
    </div>
  );
}
