import { useState, useEffect } from 'react';

export interface TerminalLineConfig {
  text: string;
  delay?: number;
  speed?: number;
}

export function useTerminalTypewriter(
  lines: TerminalLineConfig[],
  options: { onComplete?: () => void } = {}
) {
  const [displayLines, setDisplayLines] = useState<string[]>([]);
  const [isComplete, setIsComplete] = useState(false);
  const [cursorVisible, setCursorVisible] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const timeouts: NodeJS.Timeout[] = [];

    // Type each line sequentially
    (async () => {
      const result: string[] = [];
      let totalElapsed = 0;

      for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
        const line = lines[lineIdx];
        const speed = line.speed ?? 50;
        const lineDelay = line.delay ?? 0;

        // Wait for line delay
        totalElapsed += lineDelay;
        
        await new Promise<void>((resolve) => {
          const t = setTimeout(resolve, lineDelay);
          timeouts.push(t);
        });

        // Type each character
        result[lineIdx] = '';
        for (let charIdx = 0; charIdx < line.text.length; charIdx++) {
          await new Promise<void>((resolve) => {
            const t = setTimeout(() => {
              if (isMounted) {
                result[lineIdx] += line.text[charIdx];
                setDisplayLines([...result]);
              }
              resolve();
            }, speed);
            timeouts.push(t);
          });
        }
      }

      if (isMounted) {
        setIsComplete(true);
        setCursorVisible(false);
        options.onComplete?.();
      }
    })();

    // Cursor animation
    const cursorInterval = setInterval(() => {
      setCursorVisible((prev) => !prev);
    }, 500);

    return () => {
      isMounted = false;
      timeouts.forEach(clearTimeout);
      clearInterval(cursorInterval);
    };
  }, [lines, options]);

  return {
    displayLines,
    isComplete,
    cursorVisible,
  };
}
