import * as React from 'react';
import { cn } from '../../lib/utils';
import { Button } from './button';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
interface IconButtonProps {
  className?: string;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link' | 'brutal' | 'brutal-outline' | 'outline-glow' | 'gradient' | 'gradient-outline' | 'neon' | 'glass';
  size?: 'default' | 'sm' | 'lg' | 'xl' | 'icon' | 'icon-sm' | 'icon-lg';
  icon?: React.ComponentType<{ className?: string }>;
  label?: string;
  [key: string]: any;
}

function IconButton({ className, variant = 'ghost', size = 'icon', icon: Icon, label, ...props }: IconButtonProps): JSX.Element {
  return (
    <Button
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

export { IconButton };
