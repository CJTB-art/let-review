import { useState } from 'react';
import { useAppStore }          from '../../store/appStore';
import { usePdfStore }          from '../../store/pdfStore';
import { useScheduleStore }     from '../../store/scheduleStore';
import { useMockStore }         from '../../store/mockStore';
import { loadProblemsForPdf }   from '../../lib/pdfManifest';
import { buildClaudeProblemPrompt } from '../../lib/claudePrompt';
import { getAssignmentTopics }   from '../../lib/topicUtils';
import { BackBtn }              from '../../components/BackBtn';
import { emitSfx }              from '../../lib/audioEvents';

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M6.75 5.74v12.52a.75.75 0 0 0 1.14.64l10-6.26a.75.75 0 0 0 0-1.28l-10-6.26a.75.75 0 0 0-1.14.64Z"/>
    </svg>
  );
}
function FileIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M6.75 2.75h7.19c.2 0 .39.08.53.22l3.56 3.56c.14.14.22.33.22.53v13.19a1 1 0 0 1-1 1H6.75a1 1 0 0 1-1-1V3.75a1 1 0 0 1 1-1Zm7 1.8V7.25h2.7L13.75 4.55Z"/>
    </svg>
  );
}

export default function PdfReader() {
  const { readerPdf, readerDayKey, goSchedule, openPractice } = useAppStore();
  const { getCount, uploadProblems } = usePdfStore();
  const { assignments } = useScheduleStore();
  const { importProblems } = useMockStore();
  const [loading, setLoading] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  async function handlePractice() {
    if (!readerPdf) return;
    setLoading(true);
    const problems = await loadProblemsForPdf(readerPdf.path);
    setLoading(false);
    if (!problems.length) {
      alert(
        'No questions found for this PDF.\n\n' +
        'Generate a JSON file on Claude.ai using the prompt, save it as:\n' +
        `  public/reviewers/${readerPdf.path.replace(/\.pdf$/i, '.json')}`
      );
      return;
    }
    openPractice(problems, readerPdf.title, readerPdf.path);
  }

  async function copyText(text) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    textarea.remove();
  }

  async function handleCopyPrompt() {
    if (!readerPdf) return;
    const assignment = assignments[readerDayKey] || {};
    const prompt = buildClaudeProblemPrompt({
      pdfTitle: readerPdf.title,
      pdfPath: readerPdf.path,
      category: assignment.category,
      topics: getAssignmentTopics(assignment),
    });
    try {
      await copyText(prompt);
      emitSfx('success');
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 1600);
    } catch {
      alert('Could not copy the prompt. Try again from the browser.');
    }
  }

  async function handleUploadQuestions(event) {
    const file = event.target.files?.[0];
    if (!file || !readerPdf) return;
    try {
      const text = await file.text();
      const problems = uploadProblems(readerPdf.path, text);
      importProblems(problems);
      emitSfx('success');
      alert(`${problems.length} questions uploaded, unlocked for Practice, and added to Mock Board.`);
    } catch {
      emitSfx('error');
      alert('Could not read that JSON. Use the copied Claude prompt and upload the generated let-problems.json file.');
    } finally {
      event.target.value = '';
    }
  }

  if (!readerPdf) {
    return (
      <div className="reader-screen">
        <div className="reader-topbar">
          <BackBtn onClick={goSchedule} label="Back to Schedule" />
          <span className="reader-filename">No PDF selected</span>
        </div>
        <div className="reader-no-pdf">
          <FileIcon />
          <p>No PDF loaded.</p>
        </div>
      </div>
    );
  }

  const count = getCount(readerPdf.path);
  const hasQuestions = count !== null && count > 0;

  return (
    <div className="reader-screen">
      <header className="reader-topbar">
        <BackBtn onClick={goSchedule} label="Back to Schedule" />
        <span className="reader-filename" title={readerPdf.title}>
          {readerPdf.title}
        </span>

        {count !== null && (
          <span className="reader-q-badge">
            {count > 0 ? `${count} Qs` : 'No Qs yet'}
          </span>
        )}

        <div className="reader-actions">
          {hasQuestions ? (
            <button
              className="reader-practice-btn"
              onClick={handlePractice}
              disabled={loading}
              title="Start practice session"
            >
              {loading
                ? <span className="spinner" style={{width:'0.9rem',height:'0.9rem',borderWidth:'2px'}} />
                : <PlayIcon />
              }
              {loading ? 'Loading...' : `Practice (${count})`}
            </button>
          ) : (
            <>
              <button
                className={`reader-practice-btn is-copy ${copiedPrompt ? 'is-copied' : ''}`}
                onClick={handleCopyPrompt}
                title="Copy Claude prompt"
              >
                {copiedPrompt ? 'Copied' : 'Copy Prompt'}
              </button>
              <input
                id="reader-json-upload"
                type="file"
                accept=".json,application/json"
                hidden
                onChange={handleUploadQuestions}
              />
              <label className="reader-practice-btn is-upload" htmlFor="reader-json-upload">
                Upload JSON
              </label>
            </>
          )}
        </div>
      </header>

      <div className="reader-iframe-wrap">
        {readerPdf.url ? (
          <iframe
            className="reader-iframe"
            src={readerPdf.url}
            title={readerPdf.title}
          />
        ) : (
          <div className="reader-no-pdf">
            <FileIcon />
            <p>PDF file not found in <code>public/reviewers/</code></p>
          </div>
        )}
      </div>
    </div>
  );
}
