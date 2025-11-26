import * as React from 'react';
import { cn } from '../../lib/utils';
import { Button } from './button';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
interface IconButtonProps {
  className?: string;
  variant?: string;
  size?: string;
  icon?: React.ComponentType<{ className?: string }>;
  label?: string;
  [key: string]: any;
}

const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className, variant = 'ghost', size = 'icon', icon: Icon, label, ...props }: IconButtonProps, ref: React.ForwardedRef<HTMLButtonElement>) => {
    return (
      <Button
        ref={ref}
        variant={variant}
        size={size}
        className={cn('relative', className)}
        aria-label={label}
        {...props}
      >
        {Icon && <Icon className="h-5 w-5" />}
      </Button>
    );
  }
);
IconButton.displayName = 'IconButton';

export { IconButton };
