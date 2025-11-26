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
      const result: string[] = new Array(lines.length).fill('');

      for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
        const line = lines[lineIdx];
        const lineDelay = line.delay ?? 0;
        const typeSpeed = line.speed ?? 50;

        // Wait before typing this line
        if (lineDelay > 0) {
          await new Promise<void>((resolve) => {
            const timeout = setTimeout(resolve, lineDelay);
            timeouts.push(timeout);
          });
        }

        // Type each character of this line
        for (let charIdx = 0; charIdx < line.text.length; charIdx++) {
          if (!isMounted) return;

          await new Promise<void>((resolve) => {
            const timeout = setTimeout(() => {
              if (isMounted) {
                result[lineIdx] += line.text.charAt(charIdx);
                setDisplayLines([...result]);
              }
              resolve();
            }, typeSpeed);
            timeouts.push(timeout);
          });
        }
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
