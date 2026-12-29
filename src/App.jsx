import { useCallback, useState } from 'react';
import GameCanvas from './components/GameCanvas.jsx';
import HUD from './components/HUD.jsx';
import Controls from './components/Controls.jsx';
import { LEVELS } from './levels/levels.js';
import './App.css';

export default function App() {
  const [status, setStatus] = useState('idle'); // 'idle' | 'playing' | 'paused' | 'won'
  const [levelIndex, setLevelIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [runId, setRunId] = useState(0);

  const currentLevel = LEVELS[levelIndex];

  const handleStart = useCallback(() => {
    setStatus('playing');
  }, []);

  const handlePauseToggle = useCallback(() => {
    setStatus((prev) => (prev === 'playing' ? 'paused' : 'playing'));
  }, []);

  const handleRestart = useCallback(() => {
    setScore(0);
    setRunId((id) => id + 1);
    setStatus('playing');
  }, []);

  const handleScoreChange = useCallback((nextScore) => {
    setScore(nextScore);
  }, []);

  const handleLevelComplete = useCallback(() => {
    if (levelIndex + 1 < LEVELS.length) {
      setLevelIndex((idx) => idx + 1);
      setRunId((id) => id + 1);
    } else {
      setStatus('won');
    }
  }, [levelIndex]);

  const handleSelectLevel = useCallback((idx) => {
    setLevelIndex(idx);
    setScore(0);
    setRunId((id) => id + 1);
    setStatus('idle');
  }, []);

  return (
    <main className="app">
      <header className="app-header">
        <h1>Jade Bobbin</h1>
        <p className="subtitle">Use Arrow keys or WASD to move and collect the jade orbs.</p>
      </header>

      <section className="game-shell">
        <HUD
          level={currentLevel}
          levelNumber={levelIndex + 1}
          totalLevels={LEVELS.length}
          score={score}
          status={status}
        />

        <div className="canvas-frame">
          <GameCanvas
            key={`${levelIndex}-${runId}`}
            level={currentLevel}
            status={status}
            onScoreChange={handleScoreChange}
            onLevelComplete={handleLevelComplete}
          />

          {status !== 'playing' && (
            <div className="overlay">
              <h2>
                {status === 'idle' && currentLevel.name}
                {status === 'paused' && 'Paused'}
                {status === 'won' && 'All Levels Complete!'}
              </h2>
              <p>
                {status === 'idle' && currentLevel.description}
                {status === 'paused' && 'Press Resume to continue.'}
                {status === 'won' && `Final score: ${score}`}
              </p>
            </div>
          )}
        </div>

        <Controls
          status={status}
          levels={LEVELS}
          levelIndex={levelIndex}
          onStart={handleStart}
          onPauseToggle={handlePauseToggle}
          onRestart={handleRestart}
          onSelectLevel={handleSelectLevel}
        />
      </section>
    </main>
  );
}
