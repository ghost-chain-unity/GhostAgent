import { SessionProvider } from 'next-auth/react';
import { ThemeProvider } from '../lib/theme-provider';
import { TooltipProvider } from '../components/ui/tooltip';
import '../styles/globals.css';

export default function App({ Component, pageProps: { session, ...pageProps } }) {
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
