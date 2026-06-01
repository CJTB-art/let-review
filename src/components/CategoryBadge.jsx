import { CAT_KEY } from '../lib/constants';

const ICONS = {
  'Math Major': '∑',
  'ProfEd':     '📖',
  'GenEd':      '🌐',
  'Free':       '☕',
};

export function CategoryBadge({ category, className = '' }) {
  const key = CAT_KEY[category] || 'free';
  return (
    <span className={`sch-day-pill cat-${key} ${className}`}>
      {category}
    </span>
  );
}

export function CategoryIcon({ category, className = '' }) {
  const key = CAT_KEY[category] || 'none';
  return (
    <span className={`today-card-icon cat-${key} ${className}`}>
      {ICONS[category] || '📅'}
    </span>
  );
}
