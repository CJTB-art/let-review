import { useState }          from 'react';
import { useAppStore }        from '../../store/appStore';
import { useScheduleStore }   from '../../store/scheduleStore';
import { usePdfStore }        from '../../store/pdfStore';
import { useMockStore }       from '../../store/mockStore';
import { PdfPicker }          from './PdfPicker';
import { CATEGORIES, CAT_KEY } from '../../lib/constants';
import { longDayLabel }       from '../../lib/dateUtils';
import { loadProblemsForPdf } from '../../lib/pdfManifest';
import { formatTopicSummary, getAssignmentTopics } from '../../lib/topicUtils';
import { buildClaudeProblemPrompt } from '../../lib/claudePrompt';
import { emitSfx } from '../../lib/audioEvents';

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M12 4.75a.75.75 0 0 1 .75.75v5.75h5.75a.75.75 0 0 1 0 1.5h-5.75v5.75a.75.75 0 0 1-1.5 0v-5.75H5.5a.75.75 0 0 1 0-1.5h5.75V5.5a.75.75 0 0 1 .75-.75Z"/>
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
function ReadIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M4.75 4.25A2.25 2.25 0 0 1 7 2h12.25v15.75H7a2.25 2.25 0 0 0-2.25 2.25V4.25Zm2.25-.75a.75.75 0 0 0-.75.75v12.13c.24-.08.49-.13.75-.13h10.75V3.5H7Zm-.75 16.5c0 .41.34.75.75.75h12.25a.75.75 0 0 0 0-1.5H7a.75.75 0 0 0-.75.75Z"/>
    </svg>
  );
}
function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M8 2.75h9.25a2 2 0 0 1 2 2V14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4.75a2 2 0 0 1 2-2Zm0 1.5a.5.5 0 0 0-.5.5V14a.5.5 0 0 0 .5.5h9.25a.5.5 0 0 0 .5-.5V4.75a.5.5 0 0 0-.5-.5H8ZM4.75 7.5a.75.75 0 0 1 .75.75v9.5c0 .55.45 1 1 1H15a.75.75 0 0 1 0 1.5H6.5a2.5 2.5 0 0 1-2.5-2.5v-9.5a.75.75 0 0 1 .75-.75Z"/>
    </svg>
  );
}
function UploadIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M12 3.25a.75.75 0 0 1 .53.22l4 4a.75.75 0 1 1-1.06 1.06l-2.72-2.72V15a.75.75 0 0 1-1.5 0V5.81L8.53 8.53a.75.75 0 0 1-1.06-1.06l4-4a.75.75 0 0 1 .53-.22ZM5 14.25a.75.75 0 0 1 .75.75v3c0 .41.34.75.75.75h11c.41 0 .75-.34.75-.75v-3a.75.75 0 0 1 1.5 0v3A2.25 2.25 0 0 1 17.5 20.25h-11A2.25 2.25 0 0 1 4.25 18v-3a.75.75 0 0 1 .75-.75Z"/>
    </svg>
  );
}
function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M9 3.25h6a.75.75 0 0 1 .67.41l.8 1.59h3.03a.75.75 0 0 1 0 1.5H4.5a.75.75 0 0 1 0-1.5h3.03l.8-1.59A.75.75 0 0 1 9 3.25Zm.46 2h5.08l-.25-.5H9.71l-.25.5ZM6.25 8.5A.75.75 0 0 1 7 7.75h10a.75.75 0 0 1 .75.75v9.75A2.75 2.75 0 0 1 15 21H9a2.75 2.75 0 0 1-2.75-2.75V8.5Zm1.5.75v9A1.25 1.25 0 0 0 9 19.5h6a1.25 1.25 0 0 0 1.25-1.25v-9h-8.5Zm2.75 1.75a.75.75 0 0 1 .75.75V17a.75.75 0 0 1-1.5 0v-5.25a.75.75 0 0 1 .75-.75Zm3 0a.75.75 0 0 1 .75.75V17a.75.75 0 0 1-1.5 0v-5.25a.75.75 0 0 1 .75-.75Z"/>
    </svg>
  );
}
function XIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M7.72 7.72a.75.75 0 0 1 1.06 0L12 10.94l3.22-3.22a.75.75 0 1 1 1.06 1.06L13.06 12l3.22 3.22a.75.75 0 1 1-1.06 1.06L12 13.06l-3.22 3.22a.75.75 0 1 1-1.06-1.06L10.94 12 7.72 8.78a.75.75 0 0 1 0-1.06Z"/>
    </svg>
  );
}

export function DetailPanel({ dayKey, onClose }) {
  const { openReader, openPractice } = useAppStore();
  const {
    assignments, pdfs,
    setAssignment, addTopic, removeTopic, toggleTopicDone, isTopicDone, removePdf,
  } = useScheduleStore();
  const { files, getCount, uploadProblems, deleteUploadedProblems, uploadedQuestionPaths } = usePdfStore();
  const { importProblems, removeProblemsByIds } = useMockStore();

  const [showPicker, setShowPicker]   = useState(false);
  const [loadingPdf, setLoadingPdf]   = useState(null);
  const [copiedPromptPath, setCopiedPromptPath] = useState('');
  const [topicDraftState, setTopicDraftState] = useState({ dayKey: '', category: '', value: '' });

  const assignment  = assignments[dayKey] || {};
  const topics      = getAssignmentTopics(assignment);
  const assignedPdfs = pdfs[dayKey] || [];
  const topicDraft  =
    topicDraftState.dayKey === dayKey && topicDraftState.category === assignment.category
      ? topicDraftState.value
      : '';

  function setTopicDraft(value) {
    setTopicDraftState({ dayKey, category: assignment.category || '', value });
  }

  function handleAddTopic() {
    const topic = topicDraft.trim();
    if (!topic) return;
    addTopic(dayKey, topic);
    setTopicDraft('');
  }

  function handleTopicKeyDown(event) {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    handleAddTopic();
  }

  async function handlePractice(pdfPath) {
    setLoadingPdf(pdfPath);
    const pdfFile = files.find(f => f.path === pdfPath);
    const problems = await loadProblemsForPdf(pdfPath);
    setLoadingPdf(null);
    if (!problems.length) {
      alert('No questions found for this PDF yet. Drop a .json file with the same name next to the PDF.');
      return;
    }
    openPractice(problems, pdfFile?.title || pdfPath, pdfPath);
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

  async function handleCopyPrompt(pdfFile) {
    const prompt = buildClaudeProblemPrompt({
      pdfTitle: pdfFile?.title,
      pdfPath: pdfFile?.path,
      category: assignment.category,
      topics,
    });
    try {
      await copyText(prompt);
      emitSfx('success');
      setCopiedPromptPath(pdfFile.path);
      window.setTimeout(() => setCopiedPromptPath(''), 1600);
    } catch {
      alert('Could not copy the prompt. Try again from the browser.');
    }
  }

  async function handleUploadQuestions(pdfPath, event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const problems = uploadProblems(pdfPath, text);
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

  function clearSavedPracticeData(pdfPath) {
    try {
      const attempts = JSON.parse(localStorage.getItem('let-practice-attempts-v1') || '{}');
      delete attempts[pdfPath];
      localStorage.setItem('let-practice-attempts-v1', JSON.stringify(attempts));
    } catch {
      localStorage.removeItem('let-practice-attempts-v1');
    }

    try {
      const memory = JSON.parse(localStorage.getItem('let-practice-problem-memory-v1') || '{}');
      const prefix = `${pdfPath}::`;
      for (const key of Object.keys(memory)) {
        if (key.startsWith(prefix)) delete memory[key];
      }
      localStorage.setItem('let-practice-problem-memory-v1', JSON.stringify(memory));
    } catch {
      localStorage.removeItem('let-practice-problem-memory-v1');
    }
  }

  async function handleDeleteUploadedQuestions(pdfPath, title) {
    const ok = window.confirm(`Delete the uploaded JSON for "${title}"?\n\nThis removes its questions from Practice and Mock Board.`);
    if (!ok) return;

    try {
      const deleted = await deleteUploadedProblems(pdfPath);
      const deletedIds = deleted.map(problem => problem.id).filter(Boolean);
      removeProblemsByIds(deletedIds);
      clearSavedPracticeData(pdfPath);
      emitSfx('success');
      alert(`${deleted.length} uploaded questions deleted.`);
    } catch {
      emitSfx('error');
      alert('Could not delete that uploaded JSON.');
    }
  }

  if (!dayKey) {
    return (
      <div className="sch-detail-panel">
        {onClose && (
          <button
            type="button"
            className="detail-close-btn"
            onClick={onClose}
            aria-label="Close day details"
            title="Close"
          >
            <XIcon />
          </button>
        )}
        <p className="detail-empty-copy">
          Select a day to edit
        </p>
      </div>
    );
  }

  return (
    <div className="sch-detail-panel">
      <div className="detail-head">
        <div>
          <p className="detail-date-label">{longDayLabel(dayKey)}</p>
          <p className="detail-title">
            {assignment.category
              ? `${assignment.category} - ${formatTopicSummary(assignment)}`
              : 'No topic assigned'}
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            className="detail-close-btn"
            onClick={onClose}
            aria-label="Close day details"
            title="Close"
          >
            <XIcon />
          </button>
        )}
      </div>

      <div className="detail-divider" />

      {/* Category */}
      <div>
        <span className="detail-section-label">Category</span>
        <div className="cat-selector">
          {CATEGORIES.map(cat => {
            const key = CAT_KEY[cat];
            const active = assignment.category === cat;
            return (
              <button
                key={cat}
                className={`cat-btn ${active ? `active-${key}` : ''}`}
                onClick={() => setAssignment(dayKey, active ? '' : cat, [])}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Topics */}
      {assignment.category && (
        <div>
          <span className="detail-section-label">Topics</span>
          {topics.length > 0 && (
            <div className="topic-list">
              {topics.map(topic => {
                const complete = isTopicDone(dayKey, topic);
                return (
                  <div className={`topic-row ${complete ? 'is-complete' : ''}`} key={topic}>
                    <span className="topic-row-name">{topic}</span>
                    <label className="topic-toggle-switch" aria-label={`Mark ${topic} as done`}>
                      <input
                        type="checkbox"
                        checked={complete}
                        onChange={() => toggleTopicDone(dayKey, topic)}
                      />
                      <span className="topic-toggle-track" />
                      <span className="topic-toggle-knob" />
                    </label>
                    <button
                      className="topic-row-remove"
                      onClick={() => removeTopic(dayKey, topic)}
                      aria-label={`Remove ${topic}`}
                    >
                      <XIcon />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          <div className="topic-entry-row">
            <input
              className="topic-input"
              value={topicDraft}
              placeholder="Type a topic..."
              autoComplete="off"
              onChange={e => setTopicDraft(e.target.value)}
              onKeyDown={handleTopicKeyDown}
            />
            <button
              className="add-topic-btn"
              onClick={handleAddTopic}
              disabled={!topicDraft.trim()}
              aria-label="Add topic"
            >
              <PlusIcon />
            </button>
          </div>
        </div>
      )}

      <div className="detail-divider" />

      {/* PDF assignments */}
      <div>
        <span className="detail-section-label">PDF Reviewers</span>
        <div className="pdf-list">
          {assignedPdfs.map(path => {
            const file   = files.find(f => f.path === path);
            const count  = getCount(path);
            const title  = file?.title || path.split('/').pop();
            const hasQuestions = count !== null && count > 0;
            const hasUploadedQuestions = Boolean(uploadedQuestionPaths[path]);
            const uploadInputId = `pdf-json-${dayKey}-${path.replace(/[^a-z0-9_-]/gi, '-')}`;
            const promptTitle = copiedPromptPath === path ? 'Copied prompt' : 'Copy Claude prompt';
            return (
              <div key={path} className="pdf-chip">
                <span className="pdf-chip-icon"><FileIcon /></span>
                <span className="pdf-chip-name" title={title}>{title}</span>
                {count !== null && (
                  <span className={`pdf-chip-qcount ${hasQuestions ? '' : 'no-questions'}`}>
                    {hasQuestions ? `${count} Qs` : 'Needs JSON'}
                  </span>
                )}
                <span className="pdf-chip-actions">
                  <button
                    className="pdf-chip-read is-icon-only"
                    onClick={() => openReader({ path, url: `/reviewers/${path}`, title }, dayKey)}
                    aria-label="Read PDF"
                    title="Read PDF"
                  >
                    <ReadIcon />
                  </button>
                  {hasQuestions ? (
                    <>
                      <button
                        className="pdf-chip-read is-practice"
                        onClick={() => handlePractice(path)}
                        disabled={loadingPdf === path}
                      >
                        {loadingPdf === path ? '...' : 'Practice'}
                      </button>
                      {hasUploadedQuestions && (
                        <button
                          className="pdf-chip-read is-delete-json"
                          onClick={() => handleDeleteUploadedQuestions(path, title)}
                          aria-label="Delete uploaded JSON"
                          title="Delete uploaded JSON"
                        >
                          <TrashIcon />
                          JSON
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <button
                        className={`pdf-chip-read is-copy is-icon-only ${copiedPromptPath === path ? 'is-copied' : ''}`}
                        onClick={() => handleCopyPrompt(file || { path, title })}
                        aria-label={promptTitle}
                        title={promptTitle}
                      >
                        <CopyIcon />
                      </button>
                      <input
                        id={uploadInputId}
                        type="file"
                        accept=".json,application/json"
                        hidden
                        onChange={event => handleUploadQuestions(path, event)}
                      />
                      <label
                        className="pdf-chip-read is-upload is-icon-only"
                        htmlFor={uploadInputId}
                        aria-label="Upload JSON"
                        title="Upload JSON"
                      >
                        <UploadIcon />
                      </label>
                    </>
                  )}
                  <button
                    className="pdf-chip-remove"
                    onClick={() => removePdf(dayKey, path)}
                    aria-label="Remove PDF"
                  >
                    <XIcon />
                  </button>
                </span>
              </div>
            );
          })}

          <button className="add-pdf-btn" onClick={() => setShowPicker(true)}>
            <PlusIcon /> Add PDF Reviewer
          </button>
        </div>
      </div>

      {showPicker && (
        <PdfPicker dayKey={dayKey} onClose={() => setShowPicker(false)} />
      )}
    </div>
  );
}
