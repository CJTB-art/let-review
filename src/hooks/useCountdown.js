import { useState, useEffect } from 'react';
import { LET_DATE } from '../lib/constants';

function getParts(now = new Date()) {
  const ms   = Math.max(0, LET_DATE - now);
  const days = Math.floor(ms / 86400000);
  const hrs  = Math.floor((ms % 86400000) / 3600000);
  const mins = Math.floor((ms % 3600000)  / 60000);
  const secs = Math.floor((ms % 60000)    / 1000);
  return { days, hrs, mins, secs };
}

export function useCountdown() {
  const [parts, setParts] = useState(getParts);

  useEffect(() => {
    const id = setInterval(() => setParts(getParts()), 1000);
    return () => clearInterval(id);
  }, []);

  return parts;
}
