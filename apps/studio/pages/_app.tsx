/**
 * Next.js App Component
 * Root component for all pages with providers setup
 * @module pages/_app
 */

import type { AppProps } from 'next/app';
import { SessionProvider } from 'next-auth/react';
import { ThemeProvider } from '../lib/theme-provider';
import { TooltipProvider } from '../components/ui/tooltip';
import '../styles/globals.css';

/**
 * App component wrapper with all providers
 * @param {AppProps} props - Next.js app props
 * @param {React.ComponentType} props.Component - Current page component
 * @param {Object} props.pageProps - Page-specific props
 * @param {Object} props.pageProps.session - NextAuth session
 * @returns {React.ReactElement} App with all providers
 */
export default function App({ Component, pageProps: { session, ...pageProps } }: AppProps) {
  return (
    <SessionProvider session={session}>
      <ThemeProvider>
        <TooltipProvider>
          <Component {...pageProps} />
        </TooltipProvider>
      </ThemeProvider>
    </SessionProvider>
  );
}
