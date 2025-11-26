import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-md hover:bg-primary/90 hover:shadow-lg rounded-lg',
        destructive:
          'bg-destructive text-destructive-foreground shadow-md hover:bg-destructive/90 rounded-lg',
        outline:
          'border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground rounded-lg',
        secondary:
          'bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80 rounded-lg',
        ghost: 'hover:bg-accent hover:text-accent-foreground rounded-lg',
        link: 'text-primary underline-offset-4 hover:underline',
        brutal:
          'bg-brutal-yellow text-brutal-black font-black uppercase tracking-wider brutal-border shadow-brutal brutal-transition hover:translate-x-1 hover:translate-y-1 hover:shadow-brutal-hover rounded-none',
        'brutal-outline':
          'bg-transparent text-foreground font-black uppercase tracking-wider brutal-border shadow-brutal brutal-transition hover:translate-x-1 hover:translate-y-1 hover:shadow-brutal-hover hover:bg-brutal-yellow hover:text-brutal-black rounded-none',
        glass:
          'glass text-white font-medium hover:bg-white/20 rounded-xl shadow-glass-sm hover:shadow-glass',
        'glass-primary':
          'bg-gradient-primary text-white font-medium backdrop-blur-sm border border-white/20 rounded-xl shadow-glow hover:shadow-glow-lg hover:scale-[1.02]',
        gradient:
          'bg-gradient-primary text-white font-semibold rounded-xl shadow-md hover:shadow-glow hover:scale-[1.02]',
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

const Button = React.forwardRef(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
