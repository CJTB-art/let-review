import { useCountdown } from '../../hooks/useCountdown';

const GROUPS = [
  { key: 'days', label: 'Days',    minLen: 3, tone: 'gold' },
  { key: 'hrs',  label: 'Hours',   minLen: 2, tone: 'light' },
  { key: 'mins', label: 'Minutes', minLen: 2, tone: 'gold' },
  { key: 'secs', label: 'Seconds', minLen: 2, tone: 'rose' },
];

export function FlipClock() {
  const parts = useCountdown();

  return (
    <div className="flip-clock" aria-label="Countdown to exam day">
      {GROUPS.map(({ key, label, minLen, tone }) => (
        <div className={`flip-group tone-${tone}`} key={key}>
          <span className="flip-value">
            {String(Math.max(0, parts[key])).padStart(minLen, '0')}
          </span>
          <span className="flip-label">{label}</span>
        </div>
      ))}
    </div>
  );
}
