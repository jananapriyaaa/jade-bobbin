import { CANVAS_HEIGHT, CANVAS_WIDTH, makeEdgeKey } from '../game/state.js';

export default function TargetPreview({ level, matchedKeys, feedback }) {
  const nodeMap = new Map(level.nodes.map((node) => [node.id, node]));
  const total = level.guides.length;
  const matchedCount = matchedKeys.size;

  return (
    <div className="target-bar">
      <div className="target-preview-box">
        <div className="target-preview-header">
          <span className="target-title">Target Pattern</span>
          <span className="target-progress">
            {matchedCount} / {total} seams
          </span>
        </div>
        <svg
          className="target-svg"
          viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
          aria-label="Target seam pattern preview"
        >
          <rect x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} rx="18" fill="#081e18" />
          {level.guides.map(([from, to]) => {
            const a = nodeMap.get(from);
            const b = nodeMap.get(to);
            if (!a || !b) return null;
            const key = makeEdgeKey(from, to);
            const isMatched = matchedKeys.has(key);
            return (
              <line
                key={key}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={isMatched ? '#34d399' : '#d4af37'}
                strokeWidth={isMatched ? 16 : 12}
                strokeLinecap="round"
                strokeDasharray={isMatched ? undefined : '20 16'}
                opacity={isMatched ? 1 : 0.68}
              />
            );
          })}
          {level.nodes.map((node) => (
            <circle
              key={node.id}
              cx={node.x}
              cy={node.y}
              r={node.type === 'bobbin' ? 22 : 14}
              fill={node.type === 'bobbin' ? '#f2d16b' : '#6ee7b7'}
              stroke="#0a2920"
              strokeWidth="6"
            />
          ))}
        </svg>
      </div>

      <div className={`feedback-banner feedback-${feedback?.type || 'idle'}`}>
        {feedback?.message || 'Match all golden guide seams shown in the target preview.'}
      </div>
    </div>
  );
}
