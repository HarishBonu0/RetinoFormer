import React from 'react';
import {
  RotateCcw,
  Play,
  Pause,
  Sparkles,
  Zap,
  Eye,
  Tag,
  Compass,
  Maximize2
} from 'lucide-react';
import { CAMERA_VIEW_PRESETS } from './anatomyData';

export default function AnatomyControls({
  viewPreset,
  onSelectViewPreset,
  renderMode,
  onSelectRenderMode,
  autoRotate,
  onToggleAutoRotate,
  onResetCamera,
  showLabels,
  onToggleLabels,
}) {
  return (
    <>
      {/* ── Top Floating Viewport Toolbar ── */}
      <div className="anatomy-top-toolbar">
        {/* Shading Render Modes */}
        <div className="anatomy-toolbar-pill-group">
          <button
            className={`anatomy-toolbar-btn ${renderMode === 'clinical' ? 'active' : ''}`}
            onClick={() => onSelectRenderMode('clinical')}
            title="Clinical Glass & Realistic Organ Textures"
          >
            <Sparkles size={13} />
            <span>Clinical Glass</span>
          </button>
          <button
            className={`anatomy-toolbar-btn ${renderMode === 'hologram' ? 'active' : ''}`}
            onClick={() => onSelectRenderMode('hologram')}
            title="Cyan Luminescent Cyber Hologram"
          >
            <Zap size={13} />
            <span>Hologram</span>
          </button>
          <button
            className={`anatomy-toolbar-btn ${renderMode === 'xray' ? 'active' : ''}`}
            onClick={() => onSelectRenderMode('xray')}
            title="Deep Radiographic X-Ray Visualization"
          >
            <Eye size={13} />
            <span>X-Ray</span>
          </button>
        </div>

        {/* Camera View Angle Presets */}
        <div className="anatomy-toolbar-pill-group">
          {CAMERA_VIEW_PRESETS.map((preset) => (
            <button
              key={preset.id}
              className={`anatomy-toolbar-btn ${viewPreset === preset.id ? 'active' : ''}`}
              onClick={() => onSelectViewPreset(preset.id)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Toggle Organ Labels */}
        <div className="anatomy-toolbar-pill-group">
          <button
            className={`anatomy-toolbar-btn ${showLabels ? 'active' : ''}`}
            onClick={onToggleLabels}
            title="Toggle 3D Floating Organ Badges"
          >
            <Tag size={13} />
            <span>{showLabels ? 'Labels On' : 'Labels Off'}</span>
          </button>
        </div>
      </div>

      {/* ── Bottom Floating Viewport Toolbar ── */}
      <div className="anatomy-bottom-toolbar">
        <div className="anatomy-hint-badge">
          <Compass size={14} style={{ color: 'var(--accent-primary)' }} />
          <span>Rotate 360° • Pinch / Scroll to Zoom • Right-Click / Two-Finger Drag to Pan • Click any organ to isolate</span>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className={`anatomy-action-btn ${autoRotate ? 'active' : ''}`}
            onClick={onToggleAutoRotate}
            title={autoRotate ? 'Pause 360° Orbit' : 'Start 360° Orbit'}
          >
            {autoRotate ? <Pause size={15} /> : <Play size={15} />}
          </button>
          <button
            className="anatomy-action-btn"
            onClick={onResetCamera}
            title="Reset Camera to Anatomical Center"
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </div>
    </>
  );
}

