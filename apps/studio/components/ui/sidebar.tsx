import * as React from 'react';
import * as SheetPrimitive from '@radix-ui/react-dialog';
import { Bars3Icon, XMarkIcon } from '@heroicons/react/24/outline';
import { cn } from '../../lib/utils';
import { Button } from './button';

function Sidebar({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): JSX.Element {
  return (
    <aside
      className={cn(
        'flex h-screen w-64 flex-col border-r bg-background',
        className
      )}
      {...props}
    />
  );
}
Sidebar.displayName = 'Sidebar';

function SidebarHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): JSX.Element {
  return (
    <div
      className={cn('border-b px-6 py-4', className)}
      {...props}
    />
  );
}
SidebarHeader.displayName = 'SidebarHeader';

function SidebarContent({ className, ...props }: React.HTMLAttributes<HTMLElement>): JSX.Element {
  return (
    <nav
      className={cn('flex-1 overflow-y-auto px-4 py-6', className)}
      {...props}
    />
  );
}
SidebarContent.displayName = 'SidebarContent';

function SidebarFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): JSX.Element {
  return (
    <div
      className={cn('border-t px-6 py-4', className)}
      {...props}
    />
  );
}
SidebarFooter.displayName = 'SidebarFooter';

function SidebarNav({ className, ...props }: React.HTMLAttributes<HTMLUListElement>): JSX.Element {
  return (
    <ul
      className={cn('space-y-2', className)}
      {...props}
    />
  );
}
SidebarNav.displayName = 'SidebarNav';

function SidebarNavItem({ className, ...props }: React.HTMLAttributes<HTMLLIElement>): JSX.Element {
  return (
    <li
      className={cn('', className)}
      {...props}
    />
  );
}
SidebarNavItem.displayName = 'SidebarNavItem';

function SidebarNavLink({ className, isActive, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { isActive?: boolean }): JSX.Element {
  return (
    <a
      className={cn(
        'block rounded-lg px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground',
        isActive && 'bg-accent text-accent-foreground',
        className
      )}
      {...props}
    />
  );
}
SidebarNavLink.displayName = 'SidebarNavLink';

// Mobile Drawer Sidebar
const SidebarDrawer = SheetPrimitive.Root;

function SidebarDrawerTrigger({ className, ...props }: React.HTMLAttributes<HTMLButtonElement>): JSX.Element {
  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn('md:hidden', className)}
      {...props}
    >
      <Bars3Icon className="h-5 w-5" />
      <span className="sr-only">Toggle sidebar</span>
    </Button>
  );
}
SidebarDrawerTrigger.displayName = 'SidebarDrawerTrigger';

function SidebarDrawerContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): JSX.Element {
  return (
    <SheetPrimitive.Content
      className={cn(
        'fixed inset-y-0 left-0 z-50 w-3/4 gap-4 border-r bg-background p-6 shadow-lg transition ease-in-out data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left duration-300 sm:max-w-sm',
        className
      )}
      {...props}
    >
      <SheetPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-background">
        <XMarkIcon className="h-4 w-4" />
        <span className="sr-only">Close</span>
      </SheetPrimitive.Close>
    </SheetPrimitive.Content>
  );
}
SidebarDrawerContent.displayName = 'SidebarDrawerContent';

export {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarNav,
  SidebarNavItem,
  SidebarNavLink,
  SidebarDrawer,
  SidebarDrawerTrigger,
  SidebarDrawerContent,
};
