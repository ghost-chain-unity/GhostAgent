import React from 'react';
import { EnvelopeIcon } from '@heroicons/react/24/outline';
import { GithubIcon } from '../icons/github-icon';
import { HologramLogo } from '../logo/hologram-logo';
import { cn } from '../../lib/utils';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
interface FooterProps {
  className?: string;
  children?: React.ReactNode;
  [key: string]: any;
}

function Footer({ className, children, ...props }: FooterProps): JSX.Element {
  return (
    <footer
      className={cn(
        'relative z-40 w-full border-t-4 border-black bg-purple-100 dark:bg-background mt-20',
        className
      )}
      {...props}
    >
      {children}
    </footer>
  );
}
Footer.displayName = 'Footer';

function FooterContent({ className, children, ...props }: FooterProps): JSX.Element {
  return (
    <div
      className={cn('mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8', className)}
      {...props}
    >
      {children}
    </div>
  );
}
FooterContent.displayName = 'FooterContent';

function FooterGrid({ className, children, ...props }: FooterProps): JSX.Element {
  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-4 mb-8 md:grid-cols-4',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
FooterGrid.displayName = 'FooterGrid';

function FooterSection({ className, children, ...props }: FooterProps): JSX.Element {
  return (
    <div
      className={cn('space-y-3 p-4 border-2 border-black bg-card hover:shadow-lg transition-shadow', className)}
      {...props}
    >
      {children}
    </div>
  );
}
FooterSection.displayName = 'FooterSection';

function FooterBrand({ className, children, ...props }: FooterProps): JSX.Element {
  return (
    <div
      className={cn('flex items-center gap-2', className)}
      {...props}
    >
      {children}
    </div>
  );
}
FooterBrand.displayName = 'FooterBrand';

function FooterBrandText({ className, children, ...props }: FooterProps): JSX.Element {
  return (
    <div
      className={cn('space-y-1', className)}
      {...props}
    >
      {children}
    </div>
  );
}
FooterBrandText.displayName = 'FooterBrandText';

function FooterTitle({ className, children, ...props }: FooterProps): JSX.Element {
  return (
    <h3
      className={cn('font-heading font-bold text-black dark:text-white text-lg uppercase tracking-tight mb-1', className)}
      {...props}
    >
      {children}
    </h3>
  );
}
FooterTitle.displayName = 'FooterTitle';

function FooterText({ className, children, ...props }: FooterProps): JSX.Element {
  return (
    <p
      className={cn('text-sm text-black/70 dark:text-white/80', className)}
      {...props}
    >
      {children}
    </p>
  );
}
FooterText.displayName = 'FooterText';

function FooterLink({ className, children, ...props }: FooterProps): JSX.Element {
  return (
    <a
      className={cn(
        'block text-sm text-black/60 dark:text-white/70 hover:text-black dark:hover:text-white transition-all hover:translate-x-1 hover:translate-y-1',
        className
      )}
      {...props}
    >
      {children}
    </a>
  );
}
FooterLink.displayName = 'FooterLink';

function FooterDivider({ className, children, ...props }: FooterProps): JSX.Element {
  return (
    <div
      className={cn('border-t-2 border-black py-6', className)}
      {...props}
    >
      {children}
    </div>
  );
}
FooterDivider.displayName = 'FooterDivider';

function FooterBottom({ className, children, ...props }: FooterProps): JSX.Element {
  return (
    <div
      className={cn('flex flex-col items-center justify-between gap-4 md:flex-row', className)}
      {...props}
    >
      {children}
    </div>
  );
}
FooterBottom.displayName = 'FooterBottom';

function FooterCopyright({ className, children, ...props }: FooterProps): JSX.Element {
  return (
    <p
      className={cn('text-xs text-black/50 dark:text-white/60', className)}
      {...props}
    >
      {children}
    </p>
  );
}
FooterCopyright.displayName = 'FooterCopyright';

function FooterSocial({ className, children, ...props }: FooterProps): JSX.Element {
  return (
    <div
      className={cn('flex items-center gap-4', className)}
      {...props}
    >
      {children}
    </div>
  );
}
FooterSocial.displayName = 'FooterSocial';

function GhostAgentFooter(): JSX.Element {
  return (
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
            <div className="mt-4 pt-3 border-t-2 border-black dark:border-white/20">
              <p className="text-xs font-semibold text-black dark:text-white mb-2 uppercase tracking-wide">Follow us</p>
              <div className="flex gap-3">
                <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="p-2 rounded-none border-2 border-black bg-transparent hover:bg-black hover:text-white transition-all" aria-label="GitHub">
                  <GithubIcon className="h-4 w-4" />
                </a>
                <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="p-2 rounded-none border-2 border-black bg-transparent hover:bg-black hover:text-white transition-all" aria-label="Twitter">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24"><path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2s9 5 20 5a9.5 9.5 0 00-9-5.5c4.75 2.25 7-7 7-7z" /></svg>
                </a>
                <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="p-2 rounded-none border-2 border-black bg-transparent hover:bg-black hover:text-white transition-all" aria-label="LinkedIn">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24"><path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2z" /><circle cx="4" cy="4" r="2" /></svg>
                </a>
                <a href="mailto:hello@ghostagent.dev" className="p-2 rounded-none border-2 border-black bg-transparent hover:bg-black hover:text-white transition-all" aria-label="Email">
                  <EnvelopeIcon className="h-4 w-4" />
                </a>
              </div>
            </div>
          </FooterSection>

          <FooterSection>
            <FooterTitle>Product</FooterTitle>
            <FooterLink href="/features">Features</FooterLink>
            <FooterLink href="/pricing">Pricing</FooterLink>
            <FooterLink href="/support">Support</FooterLink>
            <FooterLink href="/contact">Contact</FooterLink>
          </FooterSection>

          <FooterSection>
            <FooterTitle>Company</FooterTitle>
            <FooterLink href="/">Home</FooterLink>
            <FooterLink href="/design-system">Design System</FooterLink>
            <FooterLink href="#github">GitHub</FooterLink>
            <FooterLink href="/showcase">Showcase</FooterLink>
          </FooterSection>

          <FooterSection>
            <FooterTitle>Legal</FooterTitle>
            <FooterLink href="#privacy">Privacy Policy</FooterLink>
            <FooterLink href="#terms">Terms of Service</FooterLink>
            <FooterLink href="#security">Security</FooterLink>
            <FooterLink href="#cookies">Cookie Policy</FooterLink>
          </FooterSection>
        </FooterGrid>

        <FooterDivider />

        <FooterBottom>
          <FooterCopyright>© 2025 Ghost Agent. All rights reserved. • Built with AI & Passion</FooterCopyright>
        </FooterBottom>
      </FooterContent>
    </Footer>
  );
}
GhostAgentFooter.displayName = 'GhostAgentFooter';

export {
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
  FooterSocial,
  GhostAgentFooter,
};
