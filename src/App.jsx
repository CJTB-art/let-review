import { useEffect }       from 'react';
import { useAppStore }     from './store/appStore';
import { usePdfStore }     from './store/pdfStore';
import Home                from './screens/Home/index';
import Schedule            from './screens/Schedule/index';
import PdfReader           from './screens/PdfReader/index';
import Practice            from './screens/Practice/index';
import MockBoard           from './screens/MockBoard/index';
import { AudioEngine }      from './components/AudioEngine';

export default function App() {
  const screen = useAppStore(s => s.screen);
  const loadPdfs = usePdfStore(s => s.load);

  useEffect(() => {
    document.documentElement.dataset.theme = 'dark';
    document.documentElement.style.colorScheme = 'dark';
    loadPdfs();
  }, [loadPdfs]);

  let content;
  switch (screen) {
    case 'home':     content = <Home />; break;
    case 'schedule': content = <Schedule />; break;
    case 'reader':   content = <PdfReader />; break;
    case 'practice': content = <Practice />; break;
    case 'mock':     content = <MockBoard />; break;
    default:         content = <Home />;
  }

  return (
    <>
      <AudioEngine />
      {content}
    </>
  );
}
