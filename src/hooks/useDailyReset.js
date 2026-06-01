import { useState, useEffect, useRef } from 'react';
import { msUntilMidnight, formatCountdown, localDayKey } from '../lib/dateUtils';

export function useDailyReset(onReset) {
  const [display, setDisplay] = useState(() => formatCountdown(msUntilMidnight()));
  const lastDayRef = useRef(localDayKey());
  const onResetRef = useRef(onReset);

  useEffect(() => {
    onResetRef.current = onReset;
  }, [onReset]);

  useEffect(() => {
    const tick = () => {
      const currentDay = localDayKey();
      if (currentDay !== lastDayRef.current) {
        lastDayRef.current = currentDay;
        onResetRef.current?.();
      }

      setDisplay(formatCountdown(msUntilMidnight()));
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return display;
}
