import { useAppStore } from '../../store/appStore';
import { FlipClock }   from './FlipClock';

export default function Home() {
  const { goSchedule, goMock } = useAppStore();

  return (
    <div className="home-screen">
      <header className="home-topbar">
        <span className="brand-name">LET 2026 REVIEW BOARD</span>
      </header>

      <main className="home-hero">
        <FlipClock />

        <p className="hero-meta">Days remaining to exam day</p>

        <div className="home-nav">
          <button className="home-nav-btn btn-schedule" onClick={goSchedule}>
            Schedule
          </button>
          <button className="home-nav-btn btn-mock" onClick={goMock}>
            Mock Board
          </button>
        </div>
      </main>
    </div>
  );
}
