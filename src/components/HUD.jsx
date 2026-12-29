export default function HUD({
  level,
  levelNumber,
  totalLevels,
  score,
  status,
  threadRemaining,
  threadMax,
}) {
  const pct = threadMax > 0 ? Math.max(0, Math.min(100, Math.round((threadRemaining / threadMax) * 100))) : 100;
  const isLow = pct <= 25;

  return (
    <div className="hud">
      <div className="hud-group">
        <span>
          <span className="hud-label">Level:</span>
          <span className="hud-value">
            {levelNumber} / {totalLevels} ({level.name})
          </span>
        </span>
        <span>
          <span className="hud-label">Score:</span>
          <span className="hud-value">{score}</span>
        </span>
      </div>

      <div className="spool-meter" aria-label={`Thread remaining ${pct}%`}>
        <span className="hud-label">Spool:</span>
        <div className="spool-track">
          <div
            className={`spool-fill ${isLow ? 'is-low' : ''}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className={`hud-value ${isLow ? 'spool-low-text' : ''}`}>{pct}%</span>
        {isLow && <span className="spool-warning">Low thread!</span>}
      </div>

      <div>
        <span className="hud-label">Status:</span>
        <span className="hud-value">{status}</span>
      </div>
    </div>
  );
}
