import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
interface ButtonProps {
  className?: string;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link' | 'brutal' | 'brutal-outline' | 'outline-glow' | 'gradient' | 'gradient-outline' | 'neon' | 'glass';
  size?: 'default' | 'sm' | 'lg' | 'xl' | 'icon' | 'icon-sm' | 'icon-lg';
  asChild?: boolean;
  [key: string]: any;
}

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-md hover:bg-primary/90 hover:shadow-lg rounded-xl',
        destructive:
          'bg-destructive text-destructive-foreground shadow-md hover:bg-destructive/90 rounded-xl',
        outline:
          'border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground rounded-xl',
        secondary:
          'bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80 rounded-xl',
        ghost: 'hover:bg-accent hover:text-accent-foreground rounded-xl',
        link: 'text-primary underline-offset-4 hover:underline',
        brutal:
          'bg-brutal-yellow text-brutal-black font-black uppercase tracking-wider border-4 border-brutal-black shadow-brutal brutal-transition hover:translate-x-1 hover:translate-y-1 hover:shadow-brutal-hover rounded-none',
        'brutal-outline':
          'bg-transparent text-foreground font-black uppercase tracking-wider border-4 border-brutal-black shadow-brutal brutal-transition hover:translate-x-1 hover:translate-y-1 hover:shadow-brutal-hover hover:bg-brutal-yellow hover:text-brutal-black rounded-none',
        'outline-glow':
          'bg-transparent text-foreground font-semibold border-2 border-neon-purple/50 rounded-xl hover:border-neon-purple hover:shadow-glow-purple hover:bg-neon-purple/10 transition-all duration-300',
        gradient:
          'bg-gradient-to-r from-neon-purple to-neon-pink text-white font-semibold rounded-xl shadow-md hover:shadow-glow-purple hover:scale-[1.02] transition-all duration-300',
        'gradient-outline':
          'bg-transparent text-foreground font-semibold rounded-xl relative overflow-hidden before:absolute before:inset-0 before:p-[2px] before:rounded-xl before:bg-gradient-to-r before:from-neon-purple before:via-neon-blue before:to-neon-cyan before:-z-10 after:absolute after:inset-[2px] after:rounded-[10px] after:bg-background after:-z-10 hover:shadow-glow-purple transition-all duration-300',
        neon:
          'bg-neon-cyan/20 text-neon-cyan font-semibold border border-neon-cyan/50 rounded-xl hover:bg-neon-cyan/30 hover:border-neon-cyan hover:shadow-glow-cyan transition-all duration-300',
        glass:
          'glass text-white rounded-xl px-4 py-2 focus:bg-white/15 focus:ring-2 focus:ring-white/30 hover:bg-white/10 transition-all',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 px-3 text-xs',
        lg: 'h-12 px-8 text-base',
        xl: 'h-14 px-10 text-lg',
        icon: 'h-10 w-10',
        'icon-sm': 'h-8 w-8',
        'icon-lg': 'h-12 w-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

function Button({ className, variant, size, asChild = false, ...props }: ButtonProps): JSX.Element {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
