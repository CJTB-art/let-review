export function BackBtn({ onClick, label = 'Back', className = '' }) {
  return (
    <button
      type="button"
      className={`reader-back-btn ${className}`}
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path fill="currentColor"
          d="M14.78 5.22a.75.75 0 0 1 0 1.06L9.06 12l5.72 5.72a.75.75 0 1 1-1.06 1.06l-6.25-6.25a.75.75 0 0 1 0-1.06l6.25-6.25a.75.75 0 0 1 1.06 0Z"
        />
      </svg>
    </button>
  );
}
