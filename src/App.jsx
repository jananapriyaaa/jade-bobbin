import { useCallback, useState } from 'react';
import GameCanvas from './components/GameCanvas.jsx';
import HUD from './components/HUD.jsx';
import Controls from './components/Controls.jsx';
import MainMenu from './components/MainMenu.jsx';
import TargetPreview from './components/TargetPreview.jsx';
import { LEVELS } from './levels/levels.js';
import { makeEdgeKey } from './game/state.js';
import './App.css';

export default function App() {
  const [screen, setScreen] = useState('menu'); // 'menu' | 'game'
  const [status, setStatus] = useState('idle'); // 'idle' | 'playing' | 'paused' | 'won'
  const [levelIndex, setLevelIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [runId, setRunId] = useState(0);
  const [matchedKeys, setMatchedKeys] = useState(() => new Set());
  const [feedback, setFeedback] = useState({ type: 'idle', message: '' });
  const [settings, setSettings] = useState({
    sfx: true,
    music: true,
    highContrast: false,
  });

  const currentLevel = LEVELS[levelIndex];

  const resetBoardMeta = useCallback(() => {
    setMatchedKeys(new Set());
    setFeedback({ type: 'idle', message: '' });
  }, []);

  const handleStartFromMenu = useCallback(() => {
    setScore(0);
    resetBoardMeta();
    setRunId((id) => id + 1);
    setStatus('playing');
    setScreen('game');
  }, [resetBoardMeta]);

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
    resetBoardMeta();
    setRunId((id) => id + 1);
    setStatus('playing');
  }, [resetBoardMeta]);

  const handleScoreChange = useCallback((nextScore) => {
    setScore(nextScore);
  }, []);

  const handleProgressChange = useCallback((_matchedCount, _total, edgeKey) => {
    setMatchedKeys((prev) => {
      const next = new Set(prev);
      if (edgeKey) next.add(edgeKey);
      return next;
    });
  }, []);

  const handleFeedback = useCallback((type, message) => {
    setFeedback({ type, message });
  }, []);

  const handleLevelComplete = useCallback(() => {
    if (levelIndex + 1 < LEVELS.length) {
      setLevelIndex((idx) => idx + 1);
      resetBoardMeta();
      setRunId((id) => id + 1);
    } else {
      setStatus('won');
    }
  }, [levelIndex, resetBoardMeta]);

  const handleSelectLevel = useCallback((idx, startImmediately = false) => {
    setLevelIndex(idx);
    setScore(0);
    resetBoardMeta();
    setRunId((id) => id + 1);
    if (startImmediately) {
      setStatus('playing');
      setScreen('game');
    } else {
      setStatus('idle');
    }
  }, [resetBoardMeta]);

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

          <TargetPreview
            level={currentLevel}
            matchedKeys={matchedKeys}
            feedback={feedback}
          />

          <div className="canvas-frame">
            <GameCanvas
              key={`${levelIndex}-${runId}`}
              level={currentLevel}
              status={status}
              onScoreChange={handleScoreChange}
              onLevelComplete={handleLevelComplete}
              onProgressChange={handleProgressChange}
              onFeedback={handleFeedback}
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
