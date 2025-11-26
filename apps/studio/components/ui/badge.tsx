import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
interface BadgeProps {
  className?: string;
  variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'glass' | 'brutal' | 'brutal-success' | 'brutal-error' | 'gradient';
  size?: 'default' | 'sm' | 'lg';
  [key: string]: any;
}

const badgeVariants = cva(
  'inline-flex items-center gap-1 font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  {
    variants: {
      variant: {
        default:
          'rounded-full border border-transparent bg-primary text-primary-foreground shadow hover:bg-primary/80',
        secondary:
          'rounded-full border border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80',
        destructive:
          'rounded-full border border-transparent bg-destructive text-destructive-foreground shadow hover:bg-destructive/80',
        outline: 'rounded-full border text-foreground',
        glass:
          'rounded-full glass text-white hover:bg-white/15',
        brutal:
          'bg-brutal-yellow text-brutal-black brutal-border-2 shadow-brutal-sm font-black uppercase tracking-wider rounded-none',
        'brutal-success':
          'bg-brutal-success text-white brutal-border-2 shadow-brutal-sm font-black uppercase tracking-wider rounded-none',
        'brutal-error':
          'bg-brutal-error text-white brutal-border-2 shadow-brutal-sm font-black uppercase tracking-wider rounded-none',
        gradient:
          'rounded-full bg-gradient-primary text-white shadow-glow',
      },
      size: {
        default: 'px-2.5 py-0.5 text-xs',
        sm: 'px-2 py-0.5 text-[10px]',
        lg: 'px-3 py-1 text-sm',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

function Badge({ className, variant, size, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant, size, className }))} {...props} />
  );
}

export { Badge, badgeVariants };
