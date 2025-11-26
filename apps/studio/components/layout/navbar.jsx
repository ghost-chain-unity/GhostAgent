import * as React from 'react';
import { useTheme } from 'next-themes';
import {
  SunIcon,
  MoonIcon,
  Bars3Icon,
  XMarkIcon,
  CodeBracketIcon,
  RocketLaunchIcon,
} from '@heroicons/react/24/outline';
import { cn } from '../../lib/utils';
import { HologramLogo } from '../logo/hologram-logo';
import { Button } from '../ui/button';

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
          'fixed top-0 left-0 right-0 z-50 px-4 py-4 w-full',
          variant === 'glass' && 'bg-white dark:bg-gray-900 border-b-2 border-black',
          variant === 'solid' && 'bg-white dark:bg-gray-900 border-b-2 border-black',
          variant === 'transparent' && 'bg-transparent',
          className
        )}
        {...props}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Premium Hologram Logo */}
            <div className="flex items-center justify-center">
              <HologramLogo className="h-8 w-8" />
            </div>
            <span className="text-xl font-heading font-bold text-black dark:text-white">
              Ghost Agent
            </span>
          </div>

          <div className="hidden md:flex items-center gap-1">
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
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="p-2 border border-black/20 dark:border-white/20 rounded-lg text-black/60 dark:text-white/80 hover:text-black dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 hover:border-black/40 dark:hover:border-white/40 transition-all hover:translate-y-1"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? (
                  <SunIcon className="h-5 w-5" />
                ) : (
                  <MoonIcon className="h-5 w-5" />
                )}
              </button>
            )}
            
            <div className="hidden md:flex items-center gap-2">
              {children}
            </div>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 border border-black/20 dark:border-white/20 rounded-lg text-black/60 dark:text-white/80 hover:text-black dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 hover:border-black/40 dark:hover:border-white/40 transition-all hover:translate-y-1"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <XMarkIcon className="h-5 w-5" />
              ) : (
                <Bars3Icon className="h-5 w-5" />
              )}
            </button>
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
        'flex items-center gap-2 text-sm font-medium transition-all duration-200',
        mobile
          ? 'text-black/60 dark:text-white/70 hover:text-black dark:hover:text-white py-2'
          : 'text-black/60 dark:text-white/70 hover:text-black dark:hover:text-white px-4 py-2 rounded-lg border border-transparent hover:border-black/20 dark:hover:border-white/20 hover:bg-black/5 dark:hover:bg-white/5 hover:translate-y-1',
        className
      )}
      {...props}
    >
      {children}
    </a>
  );
}

export { Navbar, NavLink };
