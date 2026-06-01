import { useAppStore }      from '../store/appStore';
import { useScheduleStore } from '../store/scheduleStore';
import { usePdfStore }      from '../store/pdfStore';
import { REVIEW_START, LET_DATE } from '../lib/constants';
import { localDayKey }      from '../lib/dateUtils';

function CalIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M6.75 2.75a.75.75 0 0 1 .75.75v1h9v-1a.75.75 0 0 1 1.5 0v1h1A2.25 2.25 0 0 1 21.25 6.75V19A2.25 2.25 0 0 1 19 21.25H5A2.25 2.25 0 0 1 2.75 19V6.75A2.25 2.25 0 0 1 5 4.5h1v-1a.75.75 0 0 1 .75-.75ZM4.25 9v10c0 .41.34.75.75.75h14c.41 0 .75-.34.75-.75V9H4.25Z"/>
    </svg>
  );
}

function FolderIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M2.75 6A2.25 2.25 0 0 1 5 3.75h4.09c.5 0 .98.17 1.37.47l1.3 1.03H19A2.25 2.25 0 0 1 21.25 7.5v9.5A2.25 2.25 0 0 1 19 19.25H5A2.25 2.25 0 0 1 2.75 17V6Z"/>
    </svg>
  );
}

function ScanIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M4.25 5.75A2.5 2.5 0 0 1 6.75 3.25h3a.75.75 0 0 1 0 1.5h-3c-.55 0-1 .45-1 1v3a.75.75 0 0 1-1.5 0v-3Zm9.25-1.75a.75.75 0 0 1 .75-.75h3A2.5 2.5 0 0 1 19.75 5.75v3a.75.75 0 0 1-1.5 0v-3c0-.55-.45-1-1-1h-3a.75.75 0 0 1-.75-.75ZM5 14.5a.75.75 0 0 1 .75.75v3c0 .55.45 1 1 1h3a.75.75 0 0 1 0 1.5h-3A2.5 2.5 0 0 1 4.25 18.25v-3A.75.75 0 0 1 5 14.5Zm14 0a.75.75 0 0 1 .75.75v3a2.5 2.5 0 0 1-2.5 2.5h-3a.75.75 0 0 1 0-1.5h3c.55 0 1-.45 1-1v-3a.75.75 0 0 1 .75-.75ZM7.75 8.75h8.5v1.5h-8.5v-1.5Zm0 3h8.5v1.5h-8.5v-1.5Zm0 3h5.5v1.5h-5.5v-1.5Z"/>
    </svg>
  );
}

function MockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M4.25 5A2.75 2.75 0 0 1 7 2.25h10A2.75 2.75 0 0 1 19.75 5v14A2.75 2.75 0 0 1 17 21.75H7A2.75 2.75 0 0 1 4.25 19V5ZM7 3.75c-.69 0-1.25.56-1.25 1.25v14c0 .69.56 1.25 1.25 1.25h10c.69 0 1.25-.56 1.25-1.25V5c0-.69-.56-1.25-1.25-1.25H7Zm1 3.5h8v1.5H8v-1.5Zm0 4h8v1.5H8v-1.5Zm0 4h5v1.5H8v-1.5Z"/>
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M7.72 7.72a.75.75 0 0 1 1.06 0L12 10.94l3.22-3.22a.75.75 0 1 1 1.06 1.06L13.06 12l3.22 3.22a.75.75 0 1 1-1.06 1.06L12 13.06l-3.22 3.22a.75.75 0 1 1-1.06-1.06L10.94 12 7.72 8.78a.75.75 0 0 1 0-1.06Z"/>
    </svg>
  );
}

function buildScheduleDays() {
  const days = [];
  const start = new Date(REVIEW_START);
  const end = new Date(LET_DATE);
  end.setDate(end.getDate() - 1);
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    days.push(localDayKey(new Date(d)));
  }
  return days;
}

export function ReviewSidebar({ active = 'schedule', onClose }) {
  const { goSchedule, goMock } = useAppStore();
  const { assignments, isDayDone } = useScheduleStore();
  const { files, scanning, scanAndReload } = usePdfStore();

  const allDays = buildScheduleDays();
  const doneCount = allDays.filter(d => isDayDone(d)).length;
  const assigned = allDays.filter(d => assignments[d]).length;
  const pct = allDays.length ? Math.round((doneCount / allDays.length) * 100) : 0;

  async function handleScanReviewers() {
    try {
      await scanAndReload();
    } catch {
      alert('Could not scan automatically. Run the app with npm run dev, then try again.');
    }
  }

  function handleScheduleClick() {
    if (active !== 'schedule') goSchedule();
    onClose?.();
  }

  function handleMockClick() {
    if (active !== 'mock') goMock();
    onClose?.();
  }

  return (
    <aside className="sch-sidebar">
      <div className="sch-logo">
        <div className="sch-logo-mark">LET</div>
        <div>
          <span className="sch-logo-title">LET 2026</span>
          <span className="sch-logo-sub">Review Board</span>
        </div>
        {onClose && (
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close menu"
            title="Close"
          >
            <CloseIcon />
          </button>
        )}
      </div>

      <div className="file-count-badge">
        <FolderIcon />
        <span className="file-count-num">{files.length}</span>
        <span>PDFs detected</span>
        <button
          type="button"
          className="scan-pdf-btn"
          onClick={handleScanReviewers}
          disabled={scanning}
          title="Scan public/reviewers for new PDFs"
          aria-label="Scan reviewers folder"
        >
          <ScanIcon />
          {scanning ? 'Scanning' : 'Scan'}
        </button>
      </div>

      <button
        type="button"
        className={`sch-nav-link ${active === 'schedule' ? 'active' : ''}`}
        onClick={handleScheduleClick}
        aria-current={active === 'schedule' ? 'page' : undefined}
      >
        <CalIcon /> Schedule
      </button>
      <button
        type="button"
        className={`sch-nav-link ${active === 'mock' ? 'active' : ''}`}
        onClick={handleMockClick}
        aria-current={active === 'mock' ? 'page' : undefined}
      >
        <MockIcon /> Mock Board
      </button>

      <div className="sch-progress-section">
        <span className="sch-progress-label">Review progress</span>
        <div className="sch-progress-track">
          <div className="sch-progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <p className="sch-progress-copy">
          <strong>{doneCount}</strong> / {allDays.length} days done
          &nbsp;·&nbsp;
          <strong>{assigned}</strong> assigned
        </p>
      </div>
    </aside>
  );
}
