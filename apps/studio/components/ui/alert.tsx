import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
interface AlertProps {
  className?: string;
  variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info' | 'glass';
  children?: React.ReactNode;
  [key: string]: any;
}

const alertVariants = cva(
  'relative w-full rounded-lg border px-4 py-3 text-sm flex flex-col gap-2 [&>svg]:h-5 [&>svg]:w-5 [&>svg]:flex-shrink-0 [&>svg]:text-current',
  {
    variants: {
      variant: {
        default: 'bg-background text-foreground border-border',
        destructive:
          'border-destructive/50 text-destructive dark:border-destructive [&>svg]:text-destructive',
        success:
          'border-brutal-success/50 text-brutal-success dark:border-brutal-success [&>svg]:text-brutal-success',
        warning:
          'border-brutal-yellow/50 text-brutal-yellow dark:border-brutal-yellow [&>svg]:text-brutal-yellow',
        info:
          'border-neon-cyan/50 text-neon-cyan dark:border-neon-cyan [&>svg]:text-neon-cyan',
        glass:
          'glass border-neon-purple/30 text-white',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

const Alert = React.forwardRef<HTMLDivElement, AlertProps>(({ className, variant, ...props }: AlertProps, ref: React.ForwardedRef<HTMLDivElement>) => (
  <div
    ref={ref}
    role="alert"
    className={cn(alertVariants({ variant }), className)}
    {...props}
  />
));
Alert.displayName = 'Alert';

const AlertTitle = React.forwardRef<HTMLHeadingElement, AlertProps>(({ className, ...props }: AlertProps, ref: React.ForwardedRef<HTMLHeadingElement>) => (
  <h5
    ref={ref}
    className={cn('font-heading font-bold leading-none tracking-tight', className)}
    {...props}
  />
));
AlertTitle.displayName = 'AlertTitle';

const AlertDescription = React.forwardRef<HTMLDivElement, AlertProps>(({ className, ...props }: AlertProps, ref: React.ForwardedRef<HTMLDivElement>) => (
  <div
    ref={ref}
    className={cn('text-sm [&_p]:leading-relaxed', className)}
    {...props}
  />
));
AlertDescription.displayName = 'AlertDescription';

export { Alert, AlertTitle, AlertDescription, alertVariants };
