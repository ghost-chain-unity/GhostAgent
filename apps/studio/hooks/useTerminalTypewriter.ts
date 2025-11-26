import { useState, useEffect } from 'react';

export interface TerminalLineConfig {
  text: string;
  delay?: number; // delay before typing this line
  speed?: number; // typing speed in ms per character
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
      let currentDelay = 0;

      for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
        const line = lines[lineIdx];
        const lineDelay = line.delay ?? 0;
        const typeSpeed = line.speed ?? 50;

        // Wait before typing this line
        await new Promise((resolve) => {
          const timeout = setTimeout(resolve, currentDelay + lineDelay);
          timeouts.push(timeout);
        });

        // Type each character
        for (let charIdx = 0; charIdx < line.text.length; charIdx++) {
          if (!isMounted) return;

          await new Promise((resolve) => {
            const timeout = setTimeout(() => {
              if (isMounted) {
                result[lineIdx] = (result[lineIdx] ?? '') + line.text.charAt(charIdx);
                setDisplayLines([...result]);
              }
              resolve(null);
            }, typeSpeed);
            timeouts.push(timeout);
          });
        }

        currentDelay = 0;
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
