/**
 * Terminal Simulator Component
 * Displays an animated terminal with non-looping typewriter effect
 */

import React, { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { useTerminalTypewriter, type TerminalLineConfig } from '@/hooks/useTerminalTypewriter';
import { Button } from '@/components/ui/button';

export interface TerminalSimulatorProps {
  lines: TerminalLineConfig[];
  className?: string;
  onComplete?: () => void;
  animationDone?: boolean;
  onButtonClick?: () => void;
  isLoggedIn?: boolean;
}

export function TerminalSimulator({
  lines,
  className = '',
  onComplete,
  animationDone = false,
  onButtonClick,
  isLoggedIn = false,
}: TerminalSimulatorProps) {
  const { displayLines, cursorVisible, activeLineIdx } = useTerminalTypewriter(lines, { onComplete });
  const [isMounted, setIsMounted] = useState(false);
  const { theme, systemTheme } = useTheme();
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    // Set theme based on actual theme or systemTheme fallback
    const resolvedTheme = theme === 'system' ? systemTheme : theme;
    setIsDarkMode(resolvedTheme === 'dark');
  }, [theme, systemTheme]);

  const isDark = isDarkMode;
  
  return (
    <div
      className={`relative p-6 rounded-none shadow-brutal overflow-hidden ${
        isDark
          ? 'bg-brutal-yellow border-4 border-black'
          : 'bg-purple-100 border-4 border-neon-purple'
      } ${className}`}
      suppressHydrationWarning
    >
      {/* Terminal header */}
      <div className={`flex items-center gap-2 mb-4 pb-3 border-b-2 ${
        isDark ? 'border-black' : 'border-neon-purple'
      }`}>
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-red-500" />
          <div className="w-3 h-3 rounded-full bg-yellow-500" />
          <div className="w-3 h-3 rounded-full bg-green-500" />
        </div>
        <span className={`text-xs font-mono ml-auto ${
          isDark ? 'text-black/60' : 'text-neon-purple/60'
        }`}>Terminal</span>
      </div>

      {/* Terminal content */}
      <div className={`font-mono text-sm space-y-1 ${
        isDark ? 'text-black' : 'text-neon-purple'
      }`}>
        {isMounted && displayLines.length > 0 ? (
          <>
            {displayLines.map((line, idx) => (
              <div key={idx} className="flex items-start gap-2">
                {idx === 0 && <span className={`font-bold ${isDark ? 'text-black' : 'text-neon-purple'}`}>$</span>}
                {idx > 0 && <span className={`font-bold ${isDark ? 'text-black/70' : 'text-neon-purple/70'}`}>✓</span>}
                <span className="inline-block">
                  {line}
                  {/* Cursor at end of active line */}
                  {activeLineIdx === idx && (
                    <span
                      className={`inline-block w-px h-4 ml-1 align-middle ${
                        isDark ? 'bg-black' : 'bg-neon-purple'
                      } ${
                        cursorVisible ? 'opacity-100' : 'opacity-0'
                      } transition-opacity`}
                    />
                  )}
                </span>
              </div>
            ))}
          </>
        ) : (
          <div className={isDark ? 'text-black/40' : 'text-neon-purple/40'}>$ ghost-agent fix</div>
        )}

        {/* Button inside terminal */}
        <div
          className={`mt-6 pt-4 border-t-2 transition-all duration-700 ease-out ${
            animationDone
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-4 pointer-events-none'
          } ${isDark ? 'border-black' : 'border-neon-purple'}`}
        >
          <Button
            variant="brutal"
            size="lg"
            onClick={onButtonClick}
            className={`w-full ${
              isDark
                ? ''
                : 'bg-neon-purple text-white border-neon-purple hover:shadow-glow-purple'
            }`}
          >
            {isLoggedIn ? 'BUILD NOW' : 'START BUILD'}
          </Button>
        </div>
      </div>
    </div>
  );
}
