import { useEffect, useRef } from 'react';
import {
  handleBoardClick,
  handleBoardHover,
  handleBoardKeyDown,
  handleBoardLeave,
  renderGame,
  triggerHint,
} from '../game/engine.js';
import { CANVAS_HEIGHT, CANVAS_WIDTH, createInitialGameState } from '../game/state.js';

function getCanvasCoords(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = CANVAS_WIDTH / rect.width;
  const scaleY = CANVAS_HEIGHT / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

export default function GameCanvas({
  level,
  status,
  hintTrigger,
  onScoreChange,
  onLevelComplete,
  onProgressChange,
  onFeedback,
  onThreadChange,
}) {
  const canvasRef = useRef(null);
  const stateRef = useRef(createInitialGameState(level));
  const statusRef = useRef(status);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    if (!hintTrigger || statusRef.current !== 'playing') return;
    const hint = triggerHint(stateRef.current);
    if (hint) {
      onFeedback?.('info', `Hint: Connect Bobbin ${hint.fromLabel} to Bobbin ${hint.toLabel}.`);
    }
  }, [hintTrigger, onFeedback]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let animationId = 0;

    const frame = (now) => {
      renderGame(ctx, stateRef.current, now);
      animationId = requestAnimationFrame(frame);
    };

    animationId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animationId);
  }, [level]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (statusRef.current !== 'playing') return;
      handleBoardKeyDown(stateRef.current, event, {
        onScoreChange,
        onLevelComplete,
        onProgressChange,
        onFeedback,
        onThreadChange,
      });
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onScoreChange, onLevelComplete, onProgressChange, onFeedback, onThreadChange]);

  const handlePointerMove = (event) => {
    if (statusRef.current !== 'playing') return;
    const canvas = canvasRef.current;
    const { x, y } = getCanvasCoords(canvas, event);
    const overNode = handleBoardHover(stateRef.current, x, y);
    canvas.style.cursor = overNode ? 'pointer' : 'default';
  };

  const handlePointerDown = (event) => {
    if (statusRef.current !== 'playing') return;
    const canvas = canvasRef.current;
    const { x, y } = getCanvasCoords(canvas, event);
    handleBoardClick(stateRef.current, x, y, {
      onScoreChange,
      onLevelComplete,
      onProgressChange,
      onFeedback,
      onThreadChange,
    });
  };

  const handlePointerLeave = () => {
    const canvas = canvasRef.current;
    handleBoardLeave(stateRef.current);
    canvas.style.cursor = 'default';
  };

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      className="game-canvas"
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerLeave={handlePointerLeave}
    />
  );
}
