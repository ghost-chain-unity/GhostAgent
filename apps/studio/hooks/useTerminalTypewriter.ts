import { useState, useEffect, useRef } from 'react';

export interface TerminalLineConfig {
  text: string;
  delay?: number;
  speed?: number;
}

export function useTerminalTypewriter(
  lines: TerminalLineConfig[],
  options?: { onComplete?: () => void }
) {
  const [displayLines, setDisplayLines] = useState<string[]>([]);
  const [isComplete, setIsComplete] = useState(false);
  const [cursorVisible, setCursorVisible] = useState(true);
  const [activeLineIdx, setActiveLineIdx] = useState<number>(-1);
  const mountedRef = useRef(true);
  const callbackRef = useRef(options?.onComplete);

  // Update callback ref without triggering effect
  useEffect(() => {
    callbackRef.current = options?.onComplete;
  }, [options?.onComplete]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Main animation effect - only depends on lines array content
  useEffect(() => {
    if (!lines || lines.length === 0) return;

    const timeouts: NodeJS.Timeout[] = [];
    let currentTime = 0;
    const lineStates = new Array(lines.length).fill('');

    // Build timeline of all character events
    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
      const line = lines[lineIdx];
      const speed = line.speed ?? 50;
      const delay = line.delay ?? 0;

      currentTime += delay;

      for (let charIdx = 0; charIdx < line.text.length; charIdx++) {
        const char = line.text[charIdx];
        const eventTime = currentTime;

        const timeout = setTimeout(() => {
          if (!mountedRef.current) return;
          lineStates[lineIdx] += char;
          setActiveLineIdx(lineIdx);
          setDisplayLines([...lineStates]);
        }, eventTime);

        timeouts.push(timeout);
        currentTime += speed;
      }
    }

    // Completion callback
    const completeTimeout = setTimeout(() => {
      if (mountedRef.current) {
        setIsComplete(true);
        callbackRef.current?.();
      }
    }, currentTime + 100);
    timeouts.push(completeTimeout);

    return () => {
      timeouts.forEach(clearTimeout);
    };
  }, [JSON.stringify(lines)]); // Deep compare lines array

  // Cursor blink
  useEffect(() => {
    const interval = setInterval(() => {
      if (mountedRef.current) {
        setCursorVisible((v) => !v);
      }
    }, 500);

    return () => clearInterval(interval);
  }, []);

  return { displayLines, isComplete, cursorVisible, activeLineIdx };
}
