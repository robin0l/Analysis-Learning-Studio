import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { LandingPage } from './LandingPage';

function App() {
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    // Initialization complete - landing page is ready
    setReady(true);
  }, []);

  if (initError) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-6">
        <div className="max-w-md space-y-3 text-center">
          <h1 className="font-display text-lg font-semibold text-rose-400">
            Data Learning Studio Initialization Failed
          </h1>
          <p className="text-xs text-slate-300 font-mono">{initError}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#0B1120] text-slate-200 gap-3 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-emerald-500" />
        <span>Loading Data Learning Studio...</span>
      </div>
    );
  }

  return <LandingPage />;
}

export default App;