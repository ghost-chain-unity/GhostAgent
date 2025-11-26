import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
interface InputProps {
  className?: string;
  type?: string;
  variant?: 'default' | 'glass' | 'brutal' | 'underline';
  [key: string]: any;
}

const inputVariants = cva(
  'flex w-full text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 transition-all',
  {
    variants: {
      variant: {
        default:
          'h-10 rounded-lg border border-input bg-background px-3 py-2 ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        glass:
          'h-10 rounded-xl glass text-white px-4 py-2 placeholder:text-white/50 focus:bg-white/15 focus:ring-2 focus:ring-white/30',
        brutal:
          'h-12 brutal-border bg-white text-brutal-black px-4 py-2 placeholder:text-black/50 focus:shadow-brutal-sm rounded-none font-medium',
        underline:
          'h-10 border-b-2 border-input bg-transparent px-1 py-2 focus:border-primary',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, type, variant, ...props }: InputProps, ref: React.ForwardedRef<HTMLInputElement>) => {
  return (
    <input
      type={type}
      className={cn(inputVariants({ variant, className }))}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = 'Input';

export { Input, inputVariants };
