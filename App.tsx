import React, { useState } from 'react';
import { Sprout, Mic, Search as SearchIcon, Camera } from 'lucide-react';
import { AppMode } from './types';
import LiveAudioSession from './components/LiveAudioSession';
import SearchAdvice from './components/SearchAdvice';
import CropAnalyzer from './components/CropAnalyzer';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.LIVE_VOICE);

  const renderContent = () => {
    switch (mode) {
      case AppMode.LIVE_VOICE:
        return <LiveAudioSession />;
      case AppMode.SEARCH_ADVICE:
        return <SearchAdvice />;
      case AppMode.CROP_VISION:
        return <CropAnalyzer />;
      default:
        return <LiveAudioSession />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      {/* Header */}
      <header className="bg-white border-b border-green-100 px-6 py-4 sticky top-0 z-50">
        <div className="flex items-center justify-between max-w-4xl mx-auto">
          <div className="flex items-center space-x-2">
            <div className="bg-green-100 p-2 rounded-lg">
                <Sprout className="w-6 h-6 text-green-700" />
            </div>
            <h1 className="text-xl font-bold text-gray-800 tracking-tight">AgriVoice</h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto relative">
        {renderContent()}
      </main>

      {/* Bottom Navigation */}
      <nav className="bg-white border-t border-gray-200 fixed bottom-0 w-full z-50 pb-safe">
        <div className="flex justify-around items-center max-w-4xl mx-auto px-2 py-2">
          <button
            onClick={() => setMode(AppMode.LIVE_VOICE)}
            className={`flex flex-col items-center p-3 rounded-xl transition-all ${
              mode === AppMode.LIVE_VOICE ? 'text-green-700 bg-green-50' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <Mic className="w-6 h-6 mb-1" />
            <span className="text-xs font-medium">Voice</span>
          </button>
          
          <button
            onClick={() => setMode(AppMode.CROP_VISION)}
            className={`flex flex-col items-center p-3 rounded-xl transition-all ${
              mode === AppMode.CROP_VISION ? 'text-green-700 bg-green-50' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <Camera className="w-6 h-6 mb-1" />
            <span className="text-xs font-medium">Vision</span>
          </button>

          <button
            onClick={() => setMode(AppMode.SEARCH_ADVICE)}
            className={`flex flex-col items-center p-3 rounded-xl transition-all ${
              mode === AppMode.SEARCH_ADVICE ? 'text-green-700 bg-green-50' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <SearchIcon className="w-6 h-6 mb-1" />
            <span className="text-xs font-medium">Search</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default App;