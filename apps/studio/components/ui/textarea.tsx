import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const textareaVariants = cva(
  'flex min-h-[120px] w-full text-sm placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 transition-all resize-none',
  {
    variants: {
      variant: {
        default:
          'rounded-lg border border-input bg-background px-3 py-2 ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        glass:
          'rounded-xl glass text-white px-4 py-3 placeholder:text-white/50 focus:bg-white/15 focus:ring-2 focus:ring-white/30',
        brutal:
          'brutal-border bg-white text-brutal-black px-4 py-3 placeholder:text-black/50 focus:shadow-brutal-sm rounded-none font-medium',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement> & { variant?: 'default' | 'glass' | 'brutal' }>(({ className, variant, ...props }, ref) => {
  return (
    <textarea
      className={cn(textareaVariants({ variant, className }))}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = 'Textarea';

export { Textarea, textareaVariants };
