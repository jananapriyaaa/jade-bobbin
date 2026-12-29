export default function HUD({ level, levelNumber, totalLevels, score, status }) {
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
      <div>
        <span className="hud-label">Status:</span>
        <span className="hud-value">{status}</span>
      </div>
    </div>
  );
}
