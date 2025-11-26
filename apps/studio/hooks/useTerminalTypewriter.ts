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

    // Flatten everything into a list of timed events
    const flatSequence: Array<{ lineIdx: number; char: string; time: number }> = [];
    let currentTime = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const speed = line.speed ?? 50;
      const delay = line.delay ?? 0;

      currentTime += delay;

      for (let j = 0; j < line.text.length; j++) {
        flatSequence.push({
          lineIdx: i,
          char: line.text[j],
          time: currentTime,
        });
        currentTime += speed;
      }
    }

    // Initialize result array
    const lineStates = new Array(lines.length).fill('');

    // Schedule each character with absolute timing
    flatSequence.forEach((event) => {
      const t = setTimeout(() => {
        if (!isMounted) return;
        lineStates[event.lineIdx] += event.char;
        setDisplayLines([...lineStates]);
      }, event.time);
      timeouts.push(t);
    });

    // Schedule completion
    if (flatSequence.length > 0) {
      const completeT = setTimeout(() => {
        if (isMounted) {
          setIsComplete(true);
          setCursorVisible(false);
          options.onComplete?.();
        }
      }, currentTime + 50);
      timeouts.push(completeT);
    }

    // Cursor blink
    const blinkInterval = setInterval(() => {
      setCursorVisible((v) => !v);
    }, 500);

    return () => {
      isMounted = false;
      timeouts.forEach(clearTimeout);
      clearInterval(blinkInterval);
    };
  }, [lines, options]);

  return { displayLines, isComplete, cursorVisible };
}
