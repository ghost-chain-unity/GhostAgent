import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
interface CardProps {
  className?: string;
  variant?: 'default' | 'glass' | 'glass-dark' | 'brutal' | 'brutal-dark' | 'gradient' | 'elevated';
  children?: React.ReactNode;
  [key: string]: any;
}

const cardVariants = cva('rounded-xl transition-all', {
  variants: {
    variant: {
      default: 'bg-card text-card-foreground border shadow-sm',
      glass:
        'glass-card text-white hover:bg-white/10 hover:shadow-glow',
      'glass-dark':
        'glass-dark text-white hover:bg-black/40',
      brutal:
        'bg-white dark:bg-brutal-white text-brutal-black brutal-border shadow-brutal hover:translate-x-1 hover:translate-y-1 hover:shadow-brutal-hover brutal-transition',
      'brutal-dark':
        'bg-brutal-black text-brutal-white brutal-border-2 border-white shadow-[6px_6px_0_0_rgba(255,255,255,0.8)]',
      gradient:
        'bg-gradient-primary text-white border-0 shadow-glow',
      elevated:
        'bg-card text-card-foreground shadow-lg border hover:shadow-xl',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

const Card = React.forwardRef<HTMLDivElement, CardProps>(({ className, variant, ...props }: CardProps, ref: React.ForwardedRef<HTMLDivElement>) => (
  <div
    ref={ref}
    className={cn(cardVariants({ variant, className }))}
    {...props}
  />
));
Card.displayName = 'Card';

const CardHeader = React.forwardRef<HTMLDivElement, CardProps>(({ className, ...props }: CardProps, ref: React.ForwardedRef<HTMLDivElement>) => (
  <div
    ref={ref}
    className={cn('flex flex-col space-y-1.5 p-6', className)}
    {...props}
  />
));
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef<HTMLHeadingElement, CardProps>(({ className, ...props }: CardProps, ref: React.ForwardedRef<HTMLHeadingElement>) => (
  <h3
    ref={ref}
    className={cn('text-2xl font-heading font-bold leading-none tracking-tight', className)}
    {...props}
  />
));
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef<HTMLParagraphElement, CardProps>(({ className, ...props }: CardProps, ref: React.ForwardedRef<HTMLParagraphElement>) => (
  <p
    ref={ref}
    className={cn('text-sm text-muted-foreground', className)}
    {...props}
  />
));
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef<HTMLDivElement, CardProps>(({ className, ...props }: CardProps, ref: React.ForwardedRef<HTMLDivElement>) => (
  <div ref={ref} className={cn('p-6 pt-0', className)} {...props} />
));
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef<HTMLDivElement, CardProps>(({ className, ...props }: CardProps, ref: React.ForwardedRef<HTMLDivElement>) => (
  <div
    ref={ref}
    className={cn('flex items-center p-6 pt-0', className)}
    {...props}
  />
));
CardFooter.displayName = 'CardFooter';

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent, cardVariants };
