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
    let timeouts: NodeJS.Timeout[] = [];

    const typeAllLines = async () => {
      const result: string[] = [];
      let totalDelay = 0;

      for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
        const line = lines[lineIdx];
        const lineDelay = line.delay ?? 0;
        const typeSpeed = line.speed ?? 50;

        // Wait before typing this line
        totalDelay += lineDelay;
        
        for (let charIdx = 0; charIdx < line.text.length; charIdx++) {
          if (!isMounted) return;

          await new Promise<void>((resolve) => {
            const timeout = setTimeout(() => {
              if (isMounted) {
                if (!result[lineIdx]) {
                  result[lineIdx] = '';
                }
                result[lineIdx] += line.text.charAt(charIdx);
                setDisplayLines([...result]);
              }
              resolve();
            }, totalDelay + typeSpeed);
            timeouts.push(timeout);
          });

          totalDelay = 0;
        }

        // Add delay before next line only
        totalDelay = lineDelay;
      }

      if (isMounted) {
        setIsComplete(true);
        setCursorVisible(false);
        options.onComplete?.();
      }
    };

    // Cursor blinking animation
    const cursorInterval = setInterval(() => {
      if (!isComplete) {
        setCursorVisible((prev) => !prev);
      }
    }, 500);

    typeAllLines();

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
