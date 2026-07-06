import { useState } from 'react';
import { CameraView } from './components/CameraView';
import { GestureManager } from './components/GestureManager';
import { useGestures } from './hooks/useGestures';
import { Hand, Settings } from 'lucide-react';

function App() {
  const { gestures, loading, addGesture, updateGesture, deleteGesture } = useGestures();
  const [showManager, setShowManager] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-700 font-medium">Loading gestures...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Hand className="text-blue-600" size={32} />
              <h1 className="text-2xl font-bold text-gray-900">Sign Language Translator</h1>
            </div>
            <button
              onClick={() => setShowManager(!showManager)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              <Settings size={20} />
              {showManager ? 'Camera View' : 'Manage Gestures'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!showManager ? (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">How to Use</h2>
              <ul className="space-y-2 text-gray-700">
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 font-bold">1.</span>
                  <span>Click "Start Camera" to begin hand gesture detection</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 font-bold">2.</span>
                  <span>Show your hand to the camera with fingers up or down</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 font-bold">3.</span>
                  <span>Hold the gesture steady for 1.2 seconds to speak the phrase</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 font-bold">4.</span>
                  <span>Use "Manage Gestures" to customize your dictionary</span>
                </li>
              </ul>
            </div>

            <CameraView gestures={gestures} />

            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Available Gestures</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {gestures.map((gesture) => (
                  <div key={gesture.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <span className="font-mono text-sm font-bold text-blue-600 min-w-[60px]">
                      {gesture.binary_code}
                    </span>
                    <span className="text-gray-700 text-sm">{gesture.phrase}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <GestureManager
            gestures={gestures}
            onAdd={addGesture}
            onUpdate={updateGesture}
            onDelete={deleteGesture}
          />
        )}
      </main>

      <footer className="bg-white mt-12 border-t">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 text-center text-gray-600">
          <p>AI-Based Sign Language to Voice Application</p>
          <p className="text-sm mt-1">Pocket-Based Assistive Communication System</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
