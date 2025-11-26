import * as React from 'react';
import { cn } from '../../lib/utils';
import { Button, buttonVariants } from './button';

const IconButton = React.forwardRef(
  ({ className, variant = 'ghost', size = 'icon', icon: Icon, label, ...props }, ref) => {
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
