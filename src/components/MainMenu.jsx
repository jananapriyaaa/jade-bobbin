import { useState } from 'react';
import './MainMenu.css';

export default function MainMenu({
  levels,
  selectedLevelIndex,
  settings,
  onStartGame,
  onSelectLevel,
  onUpdateSettings,
}) {
  const [activePanel, setActivePanel] = useState(null); // null | 'levels' | 'howto' | 'settings'

  const closePanel = () => setActivePanel(null);

  return (
    <div className="imperial-menu">
      {/* Decorative Imperial Garden Backdrop */}
      <div className="garden-bg" aria-hidden="true">
        <div className="garden-glow" />
        <div className="garden-moon" />
        <svg className="garden-mountains" viewBox="0 0 1440 420" preserveAspectRatio="none">
          <path
            d="M0,260 C180,190 300,290 520,210 C740,130 920,240 1160,160 C1300,115 1380,140 1440,120 L1440,420 L0,420 Z"
            fill="rgba(11, 46, 36, 0.72)"
          />
          <path
            d="M0,320 C220,240 420,340 680,260 C920,185 1120,300 1440,220 L1440,420 L0,420 Z"
            fill="rgba(7, 31, 25, 0.88)"
          />
          {/* Subtle Pagoda Silhouette */}
          <g transform="translate(1070, 155)" fill="rgba(5, 22, 18, 0.9)">
            <rect x="34" y="65" width="52" height="75" />
            <path d="M10,70 Q60,35 110,70 L98,74 Q60,48 22,74 Z" />
            <path d="M22,45 Q60,15 98,45 L88,49 Q60,26 32,49 Z" />
            <rect x="57" y="4" width="6" height="22" />
          </g>
        </svg>
        <div className="garden-pond" />
        <div className="firefly f1" />
        <div className="firefly f2" />
        <div className="firefly f3" />
        <div className="firefly f4" />
        <div className="firefly f5" />
      </div>

      {/* Gold Corner Filigree */}
      <div className="gold-frame" aria-hidden="true">
        <span className="corner corner-tl" />
        <span className="corner corner-tr" />
        <span className="corner corner-bl" />
        <span className="corner corner-br" />
      </div>

      {/* Center Menu Card */}
      <div className="menu-content">
        <div className="crest" aria-hidden="true">
          <span className="crest-line" />
          <span className="crest-diamond" />
          <span className="crest-line" />
        </div>

        <h1 className="menu-title">JADE BOBBIN</h1>
        <p className="menu-subtitle">Imperial Garden</p>

        <div className="crest crest-small" aria-hidden="true">
          <span className="crest-line" />
          <span className="crest-gem" />
          <span className="crest-line" />
        </div>

        <nav className="menu-nav" aria-label="Main Menu">
          <button
            type="button"
            className="menu-btn menu-btn-primary"
            onClick={onStartGame}
          >
            <span className="btn-ornament" aria-hidden="true">❖</span>
            <span>Start Game</span>
            <span className="btn-ornament" aria-hidden="true">❖</span>
          </button>

          <button
            type="button"
            className="menu-btn"
            onClick={() => setActivePanel('levels')}
          >
            Level Selection
          </button>

          <button
            type="button"
            className="menu-btn"
            onClick={() => setActivePanel('howto')}
          >
            How to Play
          </button>

          <button
            type="button"
            className="menu-btn"
            onClick={() => setActivePanel('settings')}
          >
            Settings
          </button>
        </nav>
      </div>

      {/* Modal Panels */}
      {activePanel && (
        <div className="menu-modal-backdrop" onClick={closePanel}>
          <div
            className="menu-modal"
            role="dialog"
            aria-modal="true"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              onClick={closePanel}
              aria-label="Close panel"
            >
              ✕
            </button>

            {activePanel === 'levels' && (
              <>
                <h2 className="modal-title">Level Selection</h2>
                <div className="level-grid">
                  {levels.map((level, idx) => (
                    <button
                      key={level.id}
                      type="button"
                      className={`level-card ${idx === selectedLevelIndex ? 'is-selected' : ''}`}
                      onClick={() => {
                        onSelectLevel(idx, true);
                        closePanel();
                      }}
                    >
                      <span className="level-card-num">Stage {level.id}</span>
                      <span className="level-card-name">{level.name.replace(/^Level \d+:\s*/, '')}</span>
                      <span className="level-card-desc">{level.description}</span>
                      <span className="level-card-meta">{level.nodes.length} nodes · {level.guides.length} links</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {activePanel === 'howto' && (
              <>
                <h2 className="modal-title">How to Play</h2>
                <ul className="howto-list">
                  <li>
                    <span className="howto-key">W A S D / Arrows</span>
                    <span>Move the golden bobbin across the courtyard.</span>
                  </li>
                  <li>
                    <span className="howto-key">Goal</span>
                    <span>Collect every glowing jade orb to unlock the next garden stage.</span>
                  </li>
                  <li>
                    <span className="howto-key">Obstacles</span>
                    <span>Navigate carefully around the stone beams and lanterns.</span>
                  </li>
                  <li>
                    <span className="howto-key">Controls</span>
                    <span>Use Pause, Restart, or Menu below the canvas at any time.</span>
                  </li>
                </ul>
              </>
            )}

            {activePanel === 'settings' && (
              <>
                <h2 className="modal-title">Settings</h2>
                <div className="settings-list">
                  <label className="setting-row">
                    <span>Sound Effects</span>
                    <input
                      type="checkbox"
                      checked={settings.sfx}
                      onChange={(e) => onUpdateSettings({ sfx: e.target.checked })}
                    />
                  </label>
                  <label className="setting-row">
                    <span>Ambient Garden Music</span>
                    <input
                      type="checkbox"
                      checked={settings.music}
                      onChange={(e) => onUpdateSettings({ music: e.target.checked })}
                    />
                  </label>
                  <label className="setting-row">
                    <span>High-Contrast Orbs</span>
                    <input
                      type="checkbox"
                      checked={settings.highContrast}
                      onChange={(e) => onUpdateSettings({ highContrast: e.target.checked })}
                    />
                  </label>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
