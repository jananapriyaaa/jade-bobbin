import { useCallback, useState } from 'react';
import GameCanvas from './components/GameCanvas.jsx';
import HUD from './components/HUD.jsx';
import Controls from './components/Controls.jsx';
import MainMenu from './components/MainMenu.jsx';
import TargetPreview from './components/TargetPreview.jsx';
import { LEVELS } from './levels/levels.js';
import { calculateLevelThread } from './game/state.js';
import './App.css';

export default function App() {
  const [screen, setScreen] = useState('menu'); // 'menu' | 'game'
  const [status, setStatus] = useState('idle'); // 'idle' | 'playing' | 'paused' | 'won'
  const [levelIndex, setLevelIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [runId, setRunId] = useState(0);
  const [hintTrigger, setHintTrigger] = useState(0);
  const [matchedKeys, setMatchedKeys] = useState(() => new Set());
  const [feedback, setFeedback] = useState({ type: 'idle', message: '' });
  const initialThread = calculateLevelThread(LEVELS[0]);
  const [threadRemaining, setThreadRemaining] = useState(initialThread);
  const [threadMax, setThreadMax] = useState(initialThread);
  const [settings, setSettings] = useState({
    sfx: true,
    music: true,
    highContrast: false,
  });

  const currentLevel = LEVELS[levelIndex];

  const resetBoardMeta = useCallback((nextLevelIndex = levelIndex) => {
    const nextMax = calculateLevelThread(LEVELS[nextLevelIndex]);
    setMatchedKeys(new Set());
    setFeedback({ type: 'idle', message: '' });
    setHintTrigger(0);
    setThreadMax(nextMax);
    setThreadRemaining(nextMax);
  }, [levelIndex]);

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

  const handleThreadChange = useCallback((remaining, max) => {
    setThreadRemaining(remaining);
    setThreadMax(max);
  }, []);

  const handleHint = useCallback(() => {
    setHintTrigger((count) => count + 1);
  }, []);

  const handleLevelComplete = useCallback(() => {
    if (levelIndex + 1 < LEVELS.length) {
      setStatus('levelComplete');
    } else {
      setStatus('won');
    }
  }, [levelIndex]);

  const handleNextLevel = useCallback(() => {
    const nextIdx = levelIndex + 1;
    if (nextIdx < LEVELS.length) {
      setLevelIndex(nextIdx);
      resetBoardMeta(nextIdx);
      setRunId((id) => id + 1);
      setStatus('playing');
    }
  }, [levelIndex, resetBoardMeta]);

  const handleSelectLevel = useCallback((idx, startImmediately = false) => {
    setLevelIndex(idx);
    setScore(0);
    resetBoardMeta(idx);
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
            threadRemaining={threadRemaining}
            threadMax={threadMax}
          />

          <TargetPreview
            level={currentLevel}
            matchedKeys={matchedKeys}
            feedback={feedback}
          />

          {currentLevel.tutorial && (
            <div className="tutorial-strip" role="note">
              <span><strong>1.</strong> Select a bobbin node</span>
              <span><strong>2.</strong> Wind thread to the next node</span>
              <span><strong>3.</strong> Complete the seam pattern</span>
              <span className="tutorial-safe">Safe stage — no hazards or cracking counterweights</span>
            </div>
          )}

          <div className="canvas-frame">
            <GameCanvas
              key={`${levelIndex}-${runId}`}
              level={currentLevel}
              status={status}
              hintTrigger={hintTrigger}
              onScoreChange={handleScoreChange}
              onLevelComplete={handleLevelComplete}
              onProgressChange={handleProgressChange}
              onFeedback={handleFeedback}
              onThreadChange={handleThreadChange}
            />

            {status !== 'playing' && (
              <div className={`overlay ${status === 'levelComplete' || status === 'won' ? 'overlay-complete' : ''}`}>
                {(status === 'levelComplete' || status === 'won') && (
                  <div className="jade-glow-orb" aria-hidden="true" />
                )}
                <h2>
                  {status === 'idle' && currentLevel.name}
                  {status === 'paused' && 'Paused'}
                  {status === 'levelComplete' && 'Level Completed!'}
                  {status === 'won' && 'All Levels Complete!'}
                </h2>
                <p>
                  {status === 'idle' && currentLevel.description}
                  {status === 'paused' && 'Press Resume to continue.'}
                  {status === 'levelComplete' && `Seam pattern complete · Score: ${score}`}
                  {status === 'won' && `Final score: ${score}`}
                </p>
                {(status === 'levelComplete' || status === 'won') && (
                  <div className="overlay-actions">
                    {status === 'levelComplete' && (
                      <button type="button" className="btn btn-primary" onClick={handleNextLevel}>
                        Next Level
                      </button>
                    )}
                    {status === 'won' && (
                      <button type="button" className="btn btn-primary" onClick={handleReturnToMenu}>
                        Main Menu
                      </button>
                    )}
                    <button type="button" className="btn" onClick={handleRestart}>
                      Replay
                    </button>
                  </div>
                )}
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
            onHint={handleHint}
            onSelectLevel={(idx) => handleSelectLevel(idx, false)}
            onBackToMenu={handleReturnToMenu}
          />
        </section>
      </main>
    </div>
  );
}
