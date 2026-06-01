import { useMemo } from 'react';
import { parseDayKey, localDayKey, monthLabel } from '../../lib/dateUtils';
import { CAT_KEY, LET_DATE } from '../../lib/constants';
import { useScheduleStore } from '../../store/scheduleStore';
import { getAssignmentTopics } from '../../lib/topicUtils';

const DOW = ['MON','TUE','WED','THU','FRI','SAT','SUN'];

function buildCells(monthKey) {
  const base = parseDayKey(`${monthKey}-01`);
  const offset = (base.getDay() + 6) % 7; // Mon=0
  const daysInMonth = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  const total = Math.ceil((offset + daysInMonth) / 7) * 7;
  const start = new Date(base);
  start.setDate(base.getDate() - offset);

  return Array.from({ length: total }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return {
      date: d,
      dayKey: `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,
      outside: d.getMonth() !== base.getMonth(),
    };
  });
}

export function CalendarGrid({ onSelectDay }) {
  const { monthKey, setMonthKey, selectedDay, assignments, isDayDone, isTopicDone } = useScheduleStore();
  const today = localDayKey();
  const examDay = localDayKey(LET_DATE);
  const cells = useMemo(() => buildCells(monthKey), [monthKey]);

  function shiftMonth(offset) {
    const [y, m] = monthKey.split('-').map(Number);
    const d = new Date(y, m - 1 + offset, 1);
    setMonthKey(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);
  }

  return (
    <div className="sch-calendar-shell">
      {/* Header */}
      <div className="sch-main-header">
        <h2 className="sch-month-title">{monthLabel(monthKey)}</h2>
        <div className="sch-month-nav">
          <button className="sch-arrow-btn" onClick={() => shiftMonth(-1)} aria-label="Previous month">
            <svg viewBox="0 0 24 24" fill="none"><path fill="currentColor" d="M14.78 5.22a.75.75 0 0 1 0 1.06L9.06 12l5.72 5.72a.75.75 0 1 1-1.06 1.06l-6.25-6.25a.75.75 0 0 1 0-1.06l6.25-6.25a.75.75 0 0 1 1.06 0Z"/></svg>
          </button>
          <button className="sch-arrow-btn" onClick={() => shiftMonth(1)} aria-label="Next month">
            <svg viewBox="0 0 24 24" fill="none"><path fill="currentColor" d="M9.22 18.78a.75.75 0 0 1 0-1.06L14.94 12 9.22 6.28a.75.75 0 1 1 1.06-1.06l6.25 6.25a.75.75 0 0 1 0 1.06l-6.25 6.25a.75.75 0 0 1-1.06 0Z"/></svg>
          </button>
        </div>
      </div>

      {/* Weekday labels */}
      <div className="sch-weekdays">
        {DOW.map(d => <div className="sch-weekday" key={d}>{d}</div>)}
      </div>

      {/* Grid */}
      <div className="sch-calendar-grid">
        {cells.map(({ date, dayKey, outside }) => {
          const assignment = assignments[dayKey];
          const isDone     = isDayDone(dayKey);
          const isToday    = dayKey === today;
          const isExamDay  = dayKey === examDay;
          const isSelected = dayKey === selectedDay;
          const catKey     = assignment ? CAT_KEY[assignment.category] || 'free' : '';
          const topics     = getAssignmentTopics(assignment);

          return (
            <button
              key={dayKey}
              className={[
                'sch-day-cell',
                outside    ? 'is-outside'  : '',
                isToday    ? 'is-today'    : '',
                isExamDay  ? 'is-exam-day' : '',
                isSelected ? 'is-selected' : '',
                isDone     ? 'is-done'     : '',
              ].filter(Boolean).join(' ')}
              onClick={() => onSelectDay(dayKey)}
              aria-label={`${dayKey}${assignment ? `, ${assignment.category}${topics.length ? `, ${topics.join(', ')}` : ''}` : ''}`}
              aria-current={isToday ? 'date' : undefined}
            >
              <span className="sch-day-num">{date.getDate()}</span>
              {isExamDay && <span className="sch-exam-label">Exam day</span>}
              {assignment && (
                <>
                  <span className={`sch-day-pill cat-${catKey}`}>
                    {assignment.category}
                  </span>
                  {topics.length > 0 && (
                    <span className="sch-day-topic-list">
                      {topics.map(topic => (
                        <span
                          className={`sch-day-topic-label ${isTopicDone(dayKey, topic) ? 'is-topic-done' : ''}`}
                          key={topic}
                        >
                          {topic}
                        </span>
                      ))}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
