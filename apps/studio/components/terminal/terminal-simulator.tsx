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
  const { displayLines, cursorVisible } = useTerminalTypewriter(lines, { onComplete });
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <div
      className={`relative p-6 rounded-xl bg-black/80 backdrop-blur-sm border border-brutal-yellow/40 shadow-2xl overflow-hidden ${className}`}
      suppressHydrationWarning
    >
      {/* Terminal header */}
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-brutal-yellow/20">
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
                <span>{line}</span>
              </div>
            ))}

            {/* Blinking cursor */}
            {displayLines.length > 0 && (
              <div className={`h-5 ${cursorVisible ? 'opacity-100' : 'opacity-0'} transition-opacity`}>
                <span className="text-yellow-500 font-bold">█</span>
              </div>
            )}
          </>
        ) : (
          <div className="text-yellow-600/40">$ ghost-agent fix</div>
        )}

        {/* Button inside terminal */}
        {animationDone && (
          <div className="mt-6 pt-4 border-t border-brutal-yellow/20">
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
