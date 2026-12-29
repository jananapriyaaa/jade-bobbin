import { useCallback, useState } from 'react';
import GameCanvas from './components/GameCanvas.jsx';
import HUD from './components/HUD.jsx';
import Controls from './components/Controls.jsx';
import MainMenu from './components/MainMenu.jsx';
import { LEVELS } from './levels/levels.js';
import './App.css';

export default function App() {
  const [screen, setScreen] = useState('menu'); // 'menu' | 'game'
  const [status, setStatus] = useState('idle'); // 'idle' | 'playing' | 'paused' | 'won'
  const [levelIndex, setLevelIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [runId, setRunId] = useState(0);
  const [settings, setSettings] = useState({
    sfx: true,
    music: true,
    highContrast: false,
  });

  const currentLevel = LEVELS[levelIndex];

  const handleStartFromMenu = useCallback(() => {
    setScore(0);
    setRunId((id) => id + 1);
    setStatus('playing');
    setScreen('game');
  }, []);

  const handleReturnToMenu = useCallback(() => {
    setStatus('idle');
    setScreen('menu');
  }, []);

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

  const handleSelectLevel = useCallback((idx, startImmediately = false) => {
    setLevelIndex(idx);
    setScore(0);
    setRunId((id) => id + 1);
    if (startImmediately) {
      setStatus('playing');
      setScreen('game');
    } else {
      setStatus('idle');
    }
  }, []);

  const handleUpdateSettings = useCallback((partial) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  if (screen === 'menu') {
    return (
      <MainMenu
        levels={LEVELS}
        selectedLevelIndex={levelIndex}
        settings={settings}
        onStartGame={handleStartFromMenu}
        onSelectLevel={handleSelectLevel}
        onUpdateSettings={handleUpdateSettings}
      />
    );
  }

  return (
    <div className="game-page">
      <main className="app">
        <header className="app-header">
          <h1>Jade Bobbin</h1>
          <p className="subtitle">Click bobbin nodes to connect them (or use Arrows/Tab + Enter/Space, Esc to clear).</p>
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
            onSelectLevel={(idx) => handleSelectLevel(idx, false)}
            onBackToMenu={handleReturnToMenu}
          />
        </section>
      </main>
    </div>
  );
}
