import { useState }          from 'react';
import { useAppStore }       from '../../store/appStore';
import { useScheduleStore }  from '../../store/scheduleStore';
import { CalendarGrid }      from './CalendarGrid';
import { DetailPanel }       from './DetailPanel';
import { BackBtn }           from '../../components/BackBtn';
import { ReviewSidebar }     from '../../components/ReviewSidebar';

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M4.75 6.25h14.5a.75.75 0 0 1 0 1.5H4.75a.75.75 0 0 1 0-1.5Zm0 5h14.5a.75.75 0 0 1 0 1.5H4.75a.75.75 0 0 1 0-1.5Zm0 5h14.5a.75.75 0 0 1 0 1.5H4.75a.75.75 0 0 1 0-1.5Z"/>
    </svg>
  );
}

export default function Schedule() {
  const { goHome } = useAppStore();
  const { selectedDay, setSelectedDay } = useScheduleStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);

  function handleSelectDay(dayKey) {
    setSelectedDay(dayKey);
    setDetailOpen(true);
  }

  return (
    <div className="schedule-screen">
      <main className="sch-main">
        <div className="sch-main-toolbar">
          <button
            type="button"
            className="schedule-icon-btn schedule-menu-btn"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            title="Open menu"
          >
            <MenuIcon />
          </button>
          <BackBtn onClick={goHome} label="Back to Home" />
          <span className="sch-main-label">Study Schedule</span>
        </div>
        <CalendarGrid onSelectDay={handleSelectDay} />
      </main>

      {sidebarOpen && (
        <div className="schedule-sidebar-layer">
          <button
            type="button"
            className="schedule-scrim"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          />
          <ReviewSidebar active="schedule" onClose={() => setSidebarOpen(false)} />
        </div>
      )}

      {detailOpen && selectedDay && (
        <div className="schedule-detail-layer">
          <button
            type="button"
            className="schedule-scrim"
            onClick={() => setDetailOpen(false)}
            aria-label="Close day details"
          />
          <DetailPanel dayKey={selectedDay} onClose={() => setDetailOpen(false)} />
        </div>
      )}
    </div>
  );
}
