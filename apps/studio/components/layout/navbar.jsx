import * as React from 'react';
import { useTheme } from 'next-themes';
import {
  SunIcon,
  MoonIcon,
  Bars3Icon,
  XMarkIcon,
  SparklesIcon,
  CodeBracketIcon,
  RocketLaunchIcon,
} from '@heroicons/react/24/outline';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import { IconButton } from '../ui/icon-button';

const Navbar = React.forwardRef(
  ({ className, variant = 'glass', children, ...props }, ref) => {
    const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
    const { theme, setTheme } = useTheme();
    const [mounted, setMounted] = React.useState(false);

    React.useEffect(() => {
      setMounted(true);
    }, []);

    return (
      <nav
        ref={ref}
        className={cn(
          'fixed top-0 left-0 right-0 z-50 px-4 py-3',
          variant === 'glass' && 'glass',
          variant === 'solid' && 'bg-background border-b',
          variant === 'transparent' && 'bg-transparent',
          className
        )}
        {...props}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-gradient-primary">
                <SparklesIcon className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-heading font-bold gradient-text">
                Ghost Agent
              </span>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-6">
            <NavLink href="#features">
              <CodeBracketIcon className="h-4 w-4" />
              Features
            </NavLink>
            <NavLink href="#how-it-works">
              <RocketLaunchIcon className="h-4 w-4" />
              How It Works
            </NavLink>
          </div>

          <div className="flex items-center gap-3">
            {mounted && (
              <IconButton
                icon={theme === 'dark' ? SunIcon : MoonIcon}
                variant="ghost"
                size="icon-sm"
                label="Toggle theme"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="text-foreground/70 hover:text-foreground"
              />
            )}
            
            <div className="hidden md:flex items-center gap-2">
              {children}
            </div>

            <IconButton
              icon={mobileMenuOpen ? XMarkIcon : Bars3Icon}
              variant="ghost"
              size="icon-sm"
              label="Toggle menu"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden text-foreground/70 hover:text-foreground"
            />
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden mt-4 pb-4 border-t border-white/10 pt-4">
            <div className="flex flex-col gap-4">
              <NavLink href="#features" mobile>
                <CodeBracketIcon className="h-4 w-4" />
                Features
              </NavLink>
              <NavLink href="#how-it-works" mobile>
                <RocketLaunchIcon className="h-4 w-4" />
                How It Works
              </NavLink>
              <div className="pt-4 border-t border-white/10">
                {children}
              </div>
            </div>
          </div>
        )}
      </nav>
    );
  }
);
Navbar.displayName = 'Navbar';

function NavLink({ href, children, mobile = false, className, ...props }) {
  return (
    <a
      href={href}
      className={cn(
        'flex items-center gap-2 text-sm font-medium transition-colors',
        mobile
          ? 'text-foreground/80 hover:text-foreground py-2'
          : 'text-foreground/70 hover:text-foreground',
        className
      )}
      {...props}
    >
      {children}
    </a>
  );
}

export { Navbar, NavLink };
