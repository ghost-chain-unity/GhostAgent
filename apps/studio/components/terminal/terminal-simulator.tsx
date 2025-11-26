/**
 * Terminal Simulator Component
 * Displays an animated terminal with non-looping typewriter effect
 */

import React, { useState, useEffect } from 'react';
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

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <div
      className={`relative p-6 rounded-none bg-black border-4 border-brutal-yellow shadow-brutal overflow-hidden ${className}`}
      suppressHydrationWarning
    >
      {/* Terminal header */}
      <div className="flex items-center gap-2 mb-4 pb-3 border-b-2 border-brutal-yellow">
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-red-500" />
          <div className="w-3 h-3 rounded-full bg-yellow-500" />
          <div className="w-3 h-3 rounded-full bg-green-500" />
        </div>
        <span className="text-xs font-mono text-yellow-600/60 ml-auto">Terminal</span>
      </div>

      {/* Terminal content */}
      <div className="font-mono text-sm text-green-500 space-y-1">
        {isMounted && displayLines.length > 0 ? (
          <>
            {displayLines.map((line, idx) => (
              <div key={idx} className="flex items-start gap-2">
                {idx === 0 && <span className="text-yellow-500 font-bold">$</span>}
                {idx > 0 && <span className="text-green-500 font-bold">✓</span>}
                <span className="inline-block">
                  {line}
                  {/* Cursor at end of active line */}
                  {activeLineIdx === idx && (
                    <span
                      className={`inline-block w-2 h-4 bg-yellow-500 ml-0.5 align-text-bottom ${
                        cursorVisible ? 'opacity-100' : 'opacity-0'
                      } transition-opacity`}
                    />
                  )}
                </span>
              </div>
            ))}
          </>
        ) : (
          <div className="text-yellow-600/40">$ ghost-agent fix</div>
        )}

        {/* Button inside terminal */}
        {animationDone && (
          <div className="mt-6 pt-4 border-t-2 border-brutal-yellow">
            <Button
              variant="brutal"
              size="lg"
              onClick={onButtonClick}
              className="w-full"
            >
              {isLoggedIn ? 'BUILD NOW' : 'START BUILD'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
