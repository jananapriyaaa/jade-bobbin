export default function Controls({
  status,
  levels,
  levelIndex,
  onStart,
  onPauseToggle,
  onRestart,
  onHint,
  onSelectLevel,
  onBackToMenu,
}) {
  return (
    <div className="controls">
      <div className="button-row">
        {onBackToMenu && (
          <button type="button" className="btn" onClick={onBackToMenu}>
            Menu
          </button>
        )}
        {status === 'idle' && (
          <button type="button" className="btn btn-primary" onClick={onStart}>
            Start Game
          </button>
        )}
        {(status === 'playing' || status === 'paused') && (
          <button type="button" className="btn btn-primary" onClick={onPauseToggle}>
            {status === 'playing' ? 'Pause' : 'Resume'}
          </button>
        )}
        {status === 'playing' && onHint && (
          <button type="button" className="btn btn-gold" onClick={onHint}>
            Hint
          </button>
        )}
        <button type="button" className="btn" onClick={onRestart}>
          Restart
        </button>
      </div>

      <label className="level-select">
        <span>Level:</span>
        <select
          value={levelIndex}
          onChange={(event) => onSelectLevel(Number(event.target.value))}
        >
          {levels.map((lvl, idx) => (
            <option key={lvl.id} value={idx}>
              {lvl.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
