import { usePdfStore }      from '../../store/pdfStore';
import { useScheduleStore }  from '../../store/scheduleStore';

function FileIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M6.75 2.75h7.19c.2 0 .39.08.53.22l3.56 3.56c.14.14.22.33.22.53v13.19a1 1 0 0 1-1 1H6.75a1 1 0 0 1-1-1V3.75a1 1 0 0 1 1-1Zm7 1.8V7.25h2.7L13.75 4.55ZM8 12.25h8v1.5H8v-1.5Zm0 3.25h8V17H8v-1.5Z"/>
    </svg>
  );
}
function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{width:'0.9rem',height:'0.9rem'}}>
      <path fill="currentColor" d="M7.72 7.72a.75.75 0 0 1 1.06 0L12 10.94l3.22-3.22a.75.75 0 1 1 1.06 1.06L13.06 12l3.22 3.22a.75.75 0 1 1-1.06 1.06L12 13.06l-3.22 3.22a.75.75 0 1 1-1.06-1.06L10.94 12 7.72 8.78a.75.75 0 0 1 0-1.06Z"/>
    </svg>
  );
}

export function PdfPicker({ dayKey, onClose }) {
  const { files, getCount }     = usePdfStore();
  const { pdfs, addPdf }        = useScheduleStore();
  const assigned = pdfs[dayKey] || [];

  function toggle(path) {
    if (!assigned.includes(path)) addPdf(dayKey, path);
    onClose();
  }

  return (
    <div className="pdf-picker-overlay" onClick={onClose}>
      <div
        className="pdf-picker-dialog"
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Pick a PDF reviewer"
      >
        <div className="pdf-picker-head">
          <span className="pdf-picker-title">Add PDF Reviewer</span>
          <button className="reader-back-btn" onClick={onClose} aria-label="Close">
            <CloseIcon />
          </button>
        </div>

        {files.length === 0 ? (
          <p className="pdf-picker-empty">
            No PDFs found. Drop files in <code>public/reviewers/</code> and run{' '}
            <code>node scripts/scan-reviewers.js</code>.
          </p>
        ) : (
          <div className="pdf-picker-list">
            {files.map(f => {
              const count     = getCount(f.path);
              const isAssigned = assigned.includes(f.path);
              return (
                <button
                  key={f.path}
                  className={`pdf-picker-item ${isAssigned ? 'is-assigned' : ''}`}
                  onClick={() => toggle(f.path)}
                  title={isAssigned ? 'Already assigned' : 'Add to this day'}
                >
                  <FileIcon />
                  <span className="pdf-picker-item-name">{f.title}</span>
                  <span className="pdf-picker-item-meta">
                    {count !== null ? `${count} Qs` : ''}
                  </span>
                  {isAssigned && <span className="pdf-picker-check">✓</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
