import React from 'react';
import { cn } from '../../lib/utils';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
interface FooterProps {
  className?: string;
  children?: React.ReactNode;
  [key: string]: any;
}

const Footer = React.forwardRef<HTMLElement, FooterProps>(
  ({ className, children, ...props }: FooterProps, ref: React.ForwardedRef<HTMLElement>) => (
  <footer
    ref={ref}
    className={cn(
      'relative z-40 w-full border-t-4 border-black bg-purple-100 dark:bg-background mt-20',
      className
    )}
    {...props}
  >
    {children}
  </footer>
));
Footer.displayName = 'Footer';

const FooterContent = React.forwardRef<HTMLDivElement, FooterProps>(
  ({ className, children, ...props }: FooterProps, ref: React.ForwardedRef<HTMLDivElement>) => (
  <div
    ref={ref}
    className={cn('mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8', className)}
    {...props}
  >
    {children}
  </div>
));
FooterContent.displayName = 'FooterContent';

const FooterGrid = React.forwardRef<HTMLDivElement, FooterProps>(
  ({ className, children, ...props }: FooterProps, ref: React.ForwardedRef<HTMLDivElement>) => (
  <div
    ref={ref}
    className={cn(
      'grid grid-cols-1 gap-4 mb-8 md:grid-cols-4',
      className
    )}
    {...props}
  >
    {children}
  </div>
));
FooterGrid.displayName = 'FooterGrid';

const FooterSection = React.forwardRef<HTMLDivElement, FooterProps>(
  ({ className, children, ...props }: FooterProps, ref: React.ForwardedRef<HTMLDivElement>) => (
  <div
    ref={ref}
    className={cn('space-y-3 p-4 border-2 border-black bg-card hover:shadow-lg transition-shadow', className)}
    {...props}
  >
    {children}
  </div>
));
FooterSection.displayName = 'FooterSection';

const FooterBrand = React.forwardRef<HTMLDivElement, FooterProps>(
  ({ className, children, ...props }: FooterProps, ref: React.ForwardedRef<HTMLDivElement>) => (
  <div
    ref={ref}
    className={cn('flex items-center gap-2', className)}
    {...props}
  >
    {children}
  </div>
));
FooterBrand.displayName = 'FooterBrand';

const FooterBrandText = React.forwardRef<HTMLDivElement, FooterProps>(
  ({ className, children, ...props }: FooterProps, ref: React.ForwardedRef<HTMLDivElement>) => (
  <div
    ref={ref}
    className={cn('space-y-1', className)}
    {...props}
  >
    {children}
  </div>
));
FooterBrandText.displayName = 'FooterBrandText';

const FooterTitle = React.forwardRef<HTMLHeadingElement, FooterProps>(
  ({ className, children, ...props }: FooterProps, ref: React.ForwardedRef<HTMLHeadingElement>) => (
  <h3
    ref={ref}
    className={cn('font-heading font-bold text-black dark:text-white text-lg uppercase tracking-tight mb-1', className)}
    {...props}
  >
    {children}
  </h3>
));
FooterTitle.displayName = 'FooterTitle';

const FooterText = React.forwardRef<HTMLParagraphElement, FooterProps>(
  ({ className, children, ...props }: FooterProps, ref: React.ForwardedRef<HTMLParagraphElement>) => (
  <p
    ref={ref}
    className={cn('text-sm text-black/70 dark:text-white/80', className)}
    {...props}
  >
    {children}
  </p>
));
FooterText.displayName = 'FooterText';

const FooterLink = React.forwardRef<HTMLAnchorElement, FooterProps>(
  ({ className, children, ...props }: FooterProps, ref: React.ForwardedRef<HTMLAnchorElement>) => (
  <a
    ref={ref}
    className={cn(
      'block text-sm text-black/60 dark:text-white/70 hover:text-black dark:hover:text-white transition-all hover:translate-x-1 hover:translate-y-1',
      className
    )}
    {...props}
  >
    {children}
  </a>
));
FooterLink.displayName = 'FooterLink';

const FooterDivider = React.forwardRef<HTMLDivElement, FooterProps>(
  ({ className, children, ...props }: FooterProps, ref: React.ForwardedRef<HTMLDivElement>) => (
  <div
    ref={ref}
    className={cn('border-t-2 border-black py-6', className)}
    {...props}
  >
    {children}
  </div>
));
FooterDivider.displayName = 'FooterDivider';

const FooterBottom = React.forwardRef<HTMLDivElement, FooterProps>(
  ({ className, children, ...props }: FooterProps, ref: React.ForwardedRef<HTMLDivElement>) => (
  <div
    ref={ref}
    className={cn('flex flex-col items-center justify-between gap-4 md:flex-row', className)}
    {...props}
  >
    {children}
  </div>
));
FooterBottom.displayName = 'FooterBottom';

const FooterCopyright = React.forwardRef<HTMLParagraphElement, FooterProps>(
  ({ className, children, ...props }: FooterProps, ref: React.ForwardedRef<HTMLParagraphElement>) => (
  <p
    ref={ref}
    className={cn('text-xs text-black/50 dark:text-white/60', className)}
    {...props}
  >
    {children}
  </p>
));
FooterCopyright.displayName = 'FooterCopyright';

const FooterSocial = React.forwardRef<HTMLDivElement, FooterProps>(
  ({ className, children, ...props }: FooterProps, ref: React.ForwardedRef<HTMLDivElement>) => (
  <div
    ref={ref}
    className={cn('flex items-center gap-4', className)}
    {...props}
  >
    {children}
  </div>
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
