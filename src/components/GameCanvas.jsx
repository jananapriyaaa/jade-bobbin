import { useEffect, useRef } from 'react';
import { renderGame, updateGameState } from '../game/engine.js';
import { createInputController } from '../game/input.js';
import { CANVAS_HEIGHT, CANVAS_WIDTH, createInitialGameState } from '../game/state.js';

export default function GameCanvas({ level, status, onScoreChange, onLevelComplete }) {
  const canvasRef = useRef(null);
  const stateRef = useRef(createInitialGameState(level));
  const statusRef = useRef(status);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const input = createInputController();
    input.attach();

    let animationId = 0;
    let lastTime = performance.now();

    const frame = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (statusRef.current === 'playing') {
        updateGameState(stateRef.current, dt, input.getDirection(), {
          onScoreChange,
          onLevelComplete,
        });
      }

      renderGame(ctx, stateRef.current);
      animationId = requestAnimationFrame(frame);
    };

    animationId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animationId);
      input.detach();
    };
  }, [level, onScoreChange, onLevelComplete]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      className="game-canvas"
    />
  );
}
