import * as React from 'react';
import { HologramLogo } from '../logo/hologram-logo';
import { cn } from '../../lib/utils';

const Footer = React.forwardRef(({ className, ...props }, ref) => (
  <footer
    ref={ref}
    className={cn(
      'w-full border-t border-border/40 bg-background/80 backdrop-blur-sm',
      className
    )}
    {...props}
  />
));
Footer.displayName = 'Footer';

const FooterContent = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8', className)}
    {...props}
  />
));
FooterContent.displayName = 'FooterContent';

const FooterGrid = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'grid grid-cols-1 gap-8 mb-8 md:grid-cols-4',
      className
    )}
    {...props}
  />
));
FooterGrid.displayName = 'FooterGrid';

const FooterSection = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('space-y-4', className)}
    {...props}
  />
));
FooterSection.displayName = 'FooterSection';

const FooterBrand = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex items-center gap-2', className)}
    {...props}
  />
));
FooterBrand.displayName = 'FooterBrand';

const FooterBrandText = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('space-y-1', className)}
    {...props}
  />
));
FooterBrandText.displayName = 'FooterBrandText';

const FooterTitle = React.forwardRef(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn('font-heading font-bold text-foreground', className)}
    {...props}
  />
));
FooterTitle.displayName = 'FooterTitle';

const FooterText = React.forwardRef(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn('text-sm text-muted-foreground', className)}
    {...props}
  />
));
FooterText.displayName = 'FooterText';

const FooterLink = React.forwardRef(({ className, ...props }, ref) => (
  <a
    ref={ref}
    className={cn(
      'text-sm text-muted-foreground transition-colors hover:text-foreground',
      className
    )}
    {...props}
  />
));
FooterLink.displayName = 'FooterLink';

const FooterDivider = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('border-t border-border/40 py-6', className)}
    {...props}
  />
));
FooterDivider.displayName = 'FooterDivider';

const FooterBottom = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex flex-col items-center justify-between gap-4 md:flex-row', className)}
    {...props}
  />
));
FooterBottom.displayName = 'FooterBottom';

const FooterCopyright = React.forwardRef(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn('text-xs text-muted-foreground', className)}
    {...props}
  />
));
FooterCopyright.displayName = 'FooterCopyright';

const FooterSocial = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex items-center gap-4', className)}
    {...props}
  />
));
FooterSocial.displayName = 'FooterSocial';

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
}; // Fixed exports - all components included
