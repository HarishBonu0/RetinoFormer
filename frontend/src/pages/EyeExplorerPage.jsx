import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Info,
  Shield,
  ArrowLeft,
  Box,
  Layers,
  Sparkles,
  Zap,
  Eye,
  Compass,
  Play,
  Pause,
  AlertTriangle,
  Activity
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useAppState } from '../context/AppStateContext';
import { navigate } from '../router';
import EyeModel3D from '../components/EyeModel3D';
import './Explorer.css';

const EYE_PARTS = [
  { key: 'cornea', position: [0.0, 0.0, 1.85], color: '#38BDF8' },
  { key: 'lens', position: [0.0, 0.0, 1.05], color: '#06D6A0' },
  { key: 'vitreous', position: [0.6, 0.4, 0.3], color: '#818CF8' },
  { key: 'retina', position: [0.8, 0.8, -1.0], color: '#EF4444' },
  { key: 'macula', position: [-0.2, 0.0, -1.45], color: '#F59E0B' },
  { key: 'optic_nerve', position: [0.55, 0.0, -1.95], color: '#FBBF24' },
  { key: 'blood_vessels', position: [0.7, -0.6, -0.9], color: '#DC2626' },
];

const STAGES = ['normal', 'mild', 'moderate', 'severe', 'proliferative'];

export default function EyeExplorerPage() {
  const { t } = useLanguage();
  const { state } = useAppState();
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const diagnosedGrade = state.result?.predicted_class;
  const initialStage = diagnosedGrade !== undefined ? (STAGES[diagnosedGrade] || 'normal') : 'normal';
  
  const [stage, setStage] = useState(initialStage);
  const [selectedPart, setSelectedPart] = useState('retina');
  const [dimension, setDimension] = useState('3d'); // '3d' | '2d'
  const [renderMode, setRenderMode] = useState('clinical'); // 'clinical' | 'hologram' | 'xray'
  const [viewPreset, setViewPreset] = useState('cross_section'); // 'cross_section' | 'front' | 'side' | 'posterior' | 'interior'
  const [autoRotate, setAutoRotate] = useState(false);
  const [zoomTrigger, setZoomTrigger] = useState(null);

  // ── 2D Canvas Fallback ────────────────────────────────────
  const drawEye2D = useCallback((ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) / 400;

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(cx, cy);

    const scleraR = 140 * scale;
    const corneaOffset = -110 * scale;

    // Sclera
    ctx.beginPath();
    ctx.arc(0, 0, scleraR, 0, Math.PI * 2);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Vitreous
    ctx.beginPath();
    ctx.arc(0, 0, scleraR - 8 * scale, 0, Math.PI * 2);
    ctx.fillStyle = selectedPart === 'vitreous' ? 'rgba(6, 214, 160, 0.2)' : 'rgba(15, 23, 42, 0.9)';
    ctx.fill();

    // Retina
    ctx.beginPath();
    ctx.arc(0, 0, scleraR - 8 * scale, -Math.PI * 0.65, Math.PI * 0.65);
    ctx.strokeStyle = selectedPart === 'retina' ? 'var(--accent-primary)' : '#EF4444';
    ctx.lineWidth = 6 * scale;
    ctx.stroke();

    // Macula
    const mx = Math.cos(Math.PI * 0.1) * (scleraR - 8 * scale);
    const my = Math.sin(Math.PI * 0.1) * (scleraR - 8 * scale);
    ctx.beginPath();
    ctx.arc(mx, my, 12 * scale, 0, Math.PI * 2);
    ctx.fillStyle = selectedPart === 'macula' ? 'rgba(6, 214, 160, 0.8)' : '#F59E0B';
    ctx.fill();

    // Optic Nerve
    const nerveX = scleraR - 5 * scale;
    ctx.beginPath();
    ctx.rect(nerveX, -15 * scale, 40 * scale, 30 * scale);
    ctx.fillStyle = selectedPart === 'optic_nerve' ? 'rgba(6, 214, 160, 0.8)' : '#FDE68A';
    ctx.fill();

    // Lens
    const lensX = corneaOffset + 40 * scale;
    ctx.beginPath();
    ctx.ellipse(lensX, 0, 16 * scale, 45 * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = selectedPart === 'lens' ? 'rgba(6, 214, 160, 0.6)' : 'rgba(255, 255, 255, 0.85)';
    ctx.fill();

    // Cornea
    ctx.beginPath();
    ctx.arc(corneaOffset, 0, 80 * scale, -Math.PI * 0.35, Math.PI * 0.35);
    ctx.strokeStyle = selectedPart === 'cornea' ? 'var(--accent-primary)' : 'rgba(56, 189, 248, 0.8)';
    ctx.lineWidth = 4 * scale;
    ctx.stroke();

    ctx.restore();
  }, [selectedPart]);

  useEffect(() => {
    if (dimension !== '2d') return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = container.clientWidth;
      const h = container.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);
      drawEye2D(ctx, w, h);
    };

    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [dimension, drawEye2D]);

  const selected = EYE_PARTS.find(p => p.key === selectedPart) || EYE_PARTS[0];

  const bgThemeClass =
    dimension === '2d'
      ? ''
      : renderMode === 'hologram'
      ? 'explorer-3d-bg-hologram'
      : renderMode === 'xray'
      ? 'explorer-3d-bg-xray'
      : 'explorer-3d-bg-clinical';

  return (
    <div className={`explorer-page full-bleed ${bgThemeClass}`}>
      {/* ── 3D Viewport Top Toolbar ──────────────────────────────── */}
      <div className="explorer-top-bar">
        {/* 3D vs 2D Switcher */}
        <div className="explorer-pill-group">
          <button
            className={`explorer-pill-btn ${dimension === '3d' ? 'active' : ''}`}
            onClick={() => setDimension('3d')}
            title="Interactive 3D Ophthalmic Model"
          >
            <Box size={14} />
            <span>{t('eye_explorer.view_3d') || '3D View'}</span>
          </button>
          <button
            className={`explorer-pill-btn ${dimension === '2d' ? 'active' : ''}`}
            onClick={() => setDimension('2d')}
            title="Flat 2D Anatomical Map"
          >
            <Layers size={14} />
            <span>{t('eye_explorer.view_2d') || '2D Map'}</span>
          </button>
        </div>

        {/* 3D Shading Mode Switcher */}
        {dimension === '3d' && (
          <div className="explorer-pill-group">
            <button
              className={`explorer-pill-btn ${renderMode === 'clinical' ? 'active' : ''}`}
              onClick={() => setRenderMode('clinical')}
            >
              <Sparkles size={14} />
              <span>{t('body_explorer.mode_clinical') || 'Clinical Glass'}</span>
            </button>
            <button
              className={`explorer-pill-btn ${renderMode === 'hologram' ? 'active' : ''}`}
              onClick={() => setRenderMode('hologram')}
            >
              <Zap size={14} />
              <span>{t('body_explorer.mode_hologram') || 'Cyber Hologram'}</span>
            </button>
            <button
              className={`explorer-pill-btn ${renderMode === 'xray' ? 'active' : ''}`}
              onClick={() => setRenderMode('xray')}
            >
              <Eye size={14} />
              <span>{t('body_explorer.mode_xray') || 'X-Ray'}</span>
            </button>
          </div>
        )}

        {/* 3D Camera Angles */}
        {dimension === '3d' && (
          <div className="explorer-pill-group">
            <button
              className={`explorer-pill-btn ${viewPreset === 'cross_section' ? 'active' : ''}`}
              onClick={() => setViewPreset('cross_section')}
            >
              Cross-Section
            </button>
            <button
              className={`explorer-pill-btn ${viewPreset === 'front' ? 'active' : ''}`}
              onClick={() => setViewPreset('front')}
            >
              Anterior Pole
            </button>
            <button
              className={`explorer-pill-btn ${viewPreset === 'side' ? 'active' : ''}`}
              onClick={() => setViewPreset('side')}
            >
              Lateral
            </button>
            <button
              className={`explorer-pill-btn ${viewPreset === 'posterior' ? 'active' : ''}`}
              onClick={() => setViewPreset('posterior')}
            >
              Fundus View
            </button>
          </div>
        )}
      </div>

      {/* ── 3D Viewport Bottom Toolbar ───────────────────────────── */}
      {dimension === '3d' && (
        <div className="explorer-bottom-bar">
          <div className="explorer-hint-badge">
            <Compass size={15} style={{ color: 'var(--accent-primary)' }} />
            <span>360° 3D Eye Orbit • Drag to rotate globe • Scroll to zoom in/out • Click structures to inspect</span>
          </div>

          <div style={{ display: 'flex', gap: '8px', pointerEvents: 'auto', alignItems: 'center' }}>
            <button
              className="explorer-action-btn"
              onClick={() => setZoomTrigger({ type: 'in', ts: Date.now() })}
              title="Zoom In (Close Inspection)"
            >
              <ZoomIn size={16} />
            </button>
            <button
              className="explorer-action-btn"
              onClick={() => setZoomTrigger({ type: 'out', ts: Date.now() })}
              title="Zoom Out"
            >
              <ZoomOut size={16} />
            </button>
            <button
              className={`explorer-action-btn ${autoRotate ? 'active' : ''}`}
              onClick={() => setAutoRotate(!autoRotate)}
              title="Toggle Auto-Rotation"
            >
              {autoRotate ? <Pause size={16} /> : <Play size={16} />}
            </button>
            <button
              className="explorer-action-btn"
              onClick={() => {
                setViewPreset('cross_section');
                setAutoRotate(false);
                setZoomTrigger({ type: 'reset', ts: Date.now() });
              }}
              title="Reset View"
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
      )}

      {/* ── Viewport Canvas (3D or 2D) ────────────────────────────── */}
      <div className="explorer-canvas-container" ref={containerRef}>
        {dimension === '3d' ? (
          <EyeModel3D
            parts={EYE_PARTS}
            selectedPart={selectedPart}
            onSelectPart={setSelectedPart}
            stage={stage}
            renderMode={renderMode}
            autoRotate={autoRotate}
            viewPreset={viewPreset}
            zoomTrigger={zoomTrigger}
            t={t}
          />
        ) : (
          <canvas ref={canvasRef} className="explorer-canvas" />
        )}
      </div>

      {/* ── Left Sidebar Glass Controls & Information ────────────── */}
      <div
        className="explorer-panel animate-slide-left"
        style={{
          left: 0,
          right: 'auto',
          borderRight: '1px solid var(--glass-border)',
          borderLeft: 'none',
          width: '400px',
          maxWidth: '90vw',
          overflowY: 'auto'
        }}
      >
        <button
          className="btn btn-ghost btn-sm mb-4"
          onClick={() => navigate(state.result ? '/result' : '/')}
          style={{ width: 'fit-content' }}
        >
          <ArrowLeft size={16} /> {state.result ? 'Back to Report' : t('common.back')}
        </button>

        <h1 className="text-h2 mb-1">{t('eye_explorer.title')}</h1>
        <p className="text-caption mb-3">{t('eye_explorer.subtitle')}</p>

        {/* DR Progression Stage Selector */}
        <div style={{ marginBottom: '16px', padding: '12px', background: 'rgba(0,0,0,0.02)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Diabetic Retinopathy Stage Simulation
            </span>
            {diagnosedGrade !== undefined && (
              <span className="badge" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3B82F6', fontSize: '10px' }}>
                Diagnosed: Grade {diagnosedGrade}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: '4px', overflowX: 'auto', paddingBottom: '4px' }}>
            {STAGES.map((s, idx) => (
              <button
                key={s}
                className={`btn btn-xs ${stage === s ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setStage(s)}
                style={{ fontSize: '10px', padding: '4px 8px', whiteSpace: 'nowrap' }}
              >
                G{idx}: {t(`eye_explorer.stage_${s}`)}
              </button>
            ))}
          </div>
        </div>

        {/* Selected Anatomical Structure Detail Card */}
        <div
          className="explorer-info card mb-6"
          style={{
            borderColor: selected.color || 'var(--border-light)',
            boxShadow: `0 8px 24px ${selected.color}20`,
            padding: '16px'
          }}
        >
          <div className="animate-fade-in">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <div style={{
                width: 38,
                height: 38,
                borderRadius: 'var(--radius-md)',
                backgroundColor: selected.color + '25',
                color: selected.color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700
              }}>
                <Eye size={20} />
              </div>
              <div>
                <h3 className="text-h4" style={{ margin: 0 }}>
                  {t(`eye_explorer.${selectedPart}`)}
                </h3>
                <span style={{ fontSize: '11px', color: selected.color, fontWeight: 700, textTransform: 'uppercase' }}>
                  3D Anatomical Inspection
                </span>
              </div>
            </div>

            <p className="text-body text-xs mb-3" style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {t(`eye_explorer.${selectedPart}_desc`)}
            </p>

            {/* Pathological Impact at Current Simulated Stage */}
            <div style={{
              padding: '10px 12px',
              background: 'rgba(0,0,0,0.025)',
              borderRadius: 'var(--radius-md)',
              borderLeft: `3px solid ${selected.color}`,
              fontSize: '11px',
              color: 'var(--text-secondary)',
              lineHeight: 1.4
            }}>
              <strong style={{ color: selected.color, display: 'block', marginBottom: '3px' }}>
                Impact in Stage: {stage.toUpperCase()}
              </strong>
              {selectedPart === 'retina' && stage === 'normal' && 'Healthy neurosensory retina with intact photoreceptor layer and sealed microcirculation.'}
              {selectedPart === 'retina' && stage === 'mild' && 'Isolated microaneurysms appearing as small red dots on the 3D retina surface.'}
              {selectedPart === 'retina' && stage === 'moderate' && 'Lipid deposits (hard exudates) and dot-blot hemorrhages spreading across the inner limiting membrane.'}
              {selectedPart === 'retina' && stage === 'severe' && 'Multiple cotton-wool spots indicating retinal nerve fiber layer ischemia from extensive capillary occlusion.'}
              {selectedPart === 'retina' && stage === 'proliferative' && 'Neovascularization fronds arborizing from the inner retina into the vitreous body.'}
              {selectedPart === 'macula' && (stage === 'moderate' || stage === 'severe' || stage === 'proliferative' ? 'High risk of Diabetic Macular Edema (DME) and hard exudate rings compromising central acuity.' : 'Central foveal avascular zone is preserved.')}
              {selectedPart === 'optic_nerve' && 'Serves as the structural anchor for retinal vessels and the physiological exit for ganglion cell axons.'}
              {selectedPart === 'lens' && 'Fluctuating hyperglycemia alters osmotic equilibrium, inducing refractive shifts and accelerating diabetic cataracts.'}
              {selectedPart === 'cornea' && 'Diabetic keratopathy may manifest with decreased corneal nerve sensitivity and epithelial healing delay.'}
              {selectedPart === 'vitreous' && (stage === 'proliferative' ? 'Vitreous cavity experiences bleeding from traction on neovascular fronds.' : 'Clear vitreous humor transmitting light unimpeded.')}
              {selectedPart === 'blood_vessels' && 'Endothelial damage and pericyte dropout trigger focal leakage and capillary non-perfusion.'}
            </div>
          </div>
        </div>

        {/* Anatomical Parts List Selector */}
        <div className="anatomy-list mb-6">
          {EYE_PARTS.map((part) => {
            const isCurrent = selectedPart === part.key;
            return (
              <button
                key={part.key}
                className="anatomy-item"
                onClick={() => setSelectedPart(part.key)}
                style={
                  isCurrent
                    ? {
                        color: part.color,
                        background: part.color + '15',
                        borderLeft: `3px solid ${part.color}`,
                        fontWeight: 700,
                        paddingLeft: 'var(--space-4)',
                      }
                    : {}
                }
              >
                <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: part.color, display: 'inline-block', marginRight: '8px' }} />
                {t(`eye_explorer.${part.key}`)}
              </button>
            );
          })}
        </div>

        <div className="disclaimer mt-auto">
          <Shield size={14} className="disclaimer-icon" />
          <span>{t('eye_explorer.edu_disclaimer')}</span>
        </div>
      </div>
    </div>
  );
}
