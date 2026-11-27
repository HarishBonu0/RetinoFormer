import React from 'react';
import {
  Sparkles,
  Heart,
  CircleDot,
  Brain,
  Zap,
  Wind,
  Activity,
  Footprints,
  Search,
  Layers,
  Sliders,
  Eye,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { BODY_SYSTEMS, ANATOMICAL_LAYERS } from './anatomyData';

const SYSTEM_ICONS = {
  Sparkles,
  Heart,
  CircleDot,
  Brain,
  Zap,
  Wind,
  Activity,
  Footprints
};

export default function BodySystemNavigation({
  selectedSystemId,
  onSelectSystem,
  searchQuery,
  onSearchChange,
  organs,
  selectedOrganId,
  onSelectOrgan,
  layerStates,
  onToggleLayer,
  onChangeLayerOpacity,
  nextOrganId,
}) {
  const filteredOrgans = organs.filter((organ) => {
    const matchesSystem = selectedSystemId === 'all' || organ.systemId === selectedSystemId;
    const matchesSearch =
      !searchQuery.trim() ||
      organ.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      organ.latinName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      organ.associatedRetinalBiomarkers.some((b) => b.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSystem && matchesSearch;
  });

  return (
    <div className="anatomy-nav-sidebar">
      {/* ── Search Input ── */}
      <div className="anatomy-search-box">
        <Search size={15} className="anatomy-search-icon" />
        <input
          type="text"
          placeholder="Search organs, biomarkers, systems..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="anatomy-search-input"
        />
        {searchQuery && (
          <button className="anatomy-search-clear" onClick={() => onSearchChange('')}>
            ×
          </button>
        )}
      </div>

      {/* ── Body System Categories ── */}
      <div className="anatomy-section-title">
        <span>Body Systems</span>
      </div>
      <div className="anatomy-system-pills">
        {BODY_SYSTEMS.map((system) => {
          const Icon = SYSTEM_ICONS[system.icon] || Sparkles;
          const isActive = selectedSystemId === system.id;
          return (
            <button
              key={system.id}
              className={`anatomy-system-btn ${isActive ? 'active' : ''}`}
              onClick={() => onSelectSystem(system.id)}
            >
              <Icon size={13} style={{ color: isActive ? '#FFFFFF' : system.color }} />
              <span>{system.name.replace(' System', '')}</span>
            </button>
          );
        })}
      </div>

      {/* ── Anatomical Layer Controls ── */}
      <div className="anatomy-section-title mt-4">
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Layers size={13} style={{ color: 'var(--accent-primary)' }} />
          <span>Anatomical Layers</span>
        </div>
      </div>
      <div className="anatomy-layers-panel">
        {ANATOMICAL_LAYERS.map((layer) => {
          const state = layerStates[layer.id] || { visible: layer.defaultVisible, opacity: layer.defaultOpacity };
          return (
            <div key={layer.id} className="anatomy-layer-row">
              <label className="anatomy-layer-label">
                <input
                  type="checkbox"
                  checked={state.visible}
                  onChange={(e) => onToggleLayer(layer.id, e.target.checked)}
                  className="anatomy-layer-checkbox"
                />
                <span style={{ opacity: state.visible ? 1 : 0.5 }}>{layer.name}</span>
              </label>
              {state.visible && (
                <div className="anatomy-layer-slider-wrapper">
                  <Sliders size={11} className="text-muted" />
                  <input
                    type="range"
                    min="0.05"
                    max="1.0"
                    step="0.05"
                    value={state.opacity}
                    onChange={(e) => onChangeLayerOpacity(layer.id, parseFloat(e.target.value))}
                    className="anatomy-layer-slider"
                    title={`Opacity: ${Math.round(state.opacity * 100)}%`}
                  />
                  <span className="anatomy-layer-opacity-val">{Math.round(state.opacity * 100)}%</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Filtered Organ List ── */}
      <div className="anatomy-section-title mt-4">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <span>Organs & Structures</span>
          <span className="anatomy-count-badge">{filteredOrgans.length}</span>
        </div>
      </div>
      <div className="anatomy-organ-list">
        {filteredOrgans.map((organ) => {
          const isSelected = selectedOrganId === organ.id;
          const isNext = nextOrganId === organ.id;
          return (
            <button
              key={organ.id}
              className={`anatomy-organ-item ${isSelected ? 'selected' : ''} ${isNext ? 'next-risk' : ''}`}
              onClick={() => onSelectOrgan(organ.id)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  className="anatomy-organ-dot"
                  style={{
                    backgroundColor: organ.color,
                    boxShadow: isSelected ? `0 0 10px ${organ.color}` : 'none',
                  }}
                />
                <div style={{ textAlign: 'left' }}>
                  <div className="anatomy-organ-item-name">{organ.name.split('&')[0].trim()}</div>
                  <div className="anatomy-organ-item-latin">{organ.latinName}</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                {isNext && (
                  <span className="anatomy-badge-next" title="Primary Next Vulnerable Organ Triggered by Scan">
                    Next Risk
                  </span>
                )}
                {organ.riskLevel && (
                  <span
                    className="anatomy-badge-risk"
                    style={{
                      backgroundColor: `${organ.color}20`,
                      color: organ.color,
                      borderColor: `${organ.color}40`,
                    }}
                  >
                    {organ.riskLevel.replace(' Risk', '')}
                  </span>
                )}
              </div>
            </button>
          );
        })}
        {filteredOrgans.length === 0 && (
          <div className="text-xs text-muted p-4 text-center">
            No matching anatomical structures found.
          </div>
        )}
      </div>
    </div>
  );
}

