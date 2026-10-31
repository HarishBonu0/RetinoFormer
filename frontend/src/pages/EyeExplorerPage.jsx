import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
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
  Activity,
  Image as ImageIcon,
  Flame,
  Crosshair,
  ArrowRight,
  Heart,
  Brain,
  CircleDot,
  Footprints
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
  const hasPatientScan = !!(state.result && (state.uploadedImage?.dataUrl || state.result?.fundus_image_url || state.result?.heatmap_base64));
  const initialStage = diagnosedGrade !== undefined ? (STAGES[diagnosedGrade] || 'normal') : 'normal';

  const [stage, setStage] = useState(initialStage);
  const [selectedPart, setSelectedPart] = useState('retina');
  const [dimension, setDimension] = useState('3d'); // '3d' | '2d'
  const [renderMode, setRenderMode] = useState('clinical'); // 'clinical' | 'hologram' | 'xray'
  const [viewPreset, setViewPreset] = useState(() => hasPatientScan ? 'fundus' : 'cross_section');
  const [autoRotate, setAutoRotate] = useState(false);
  const [zoomTrigger, setZoomTrigger] = useState(null);
  const [projectionLayer, setProjectionLayer] = useState(() => hasPatientScan ? 'scan' : 'textbook');
  const isPatientActive = hasPatientScan && projectionLayer !== 'textbook' && !!state.result;

  // Patient Biomarker Telemetry
  const darkSpotsTotal = state.result?.dark_spots_total ?? 0;
  const microaneurysmsCount = state.result?.microaneurysms_count ?? Math.round(darkSpotsTotal * 0.75);
  const hemorrhagesCount = state.result?.hemorrhages_count ?? (darkSpotsTotal - microaneurysmsCount);
  const exudatesCount = state.result?.exudates_count ?? 0;
  const macularThreat = state.result?.macular_threat || (diagnosedGrade >= 3 ? 'Macular Threat Detected' : 'Preserved Foveal Zone');
  const quadrants = state.result?.quadrant_distribution || {
    superior_temporal: 0,
    inferior_temporal: 0,
    superior_nasal: 0,
    inferior_nasal: 0
  };
  const nextOrgan = state.result?.next_organ_at_risk;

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

        {/* 3D Retinal Projection Layer Switcher (When Patient Scan is Available) */}
        {dimension === '3d' && hasPatientScan && (
          <div className="explorer-pill-group">
            <button
              className={`explorer-pill-btn ${projectionLayer === 'scan' ? 'active' : ''}`}
              onClick={() => setProjectionLayer('scan')}
              title="Project patient's real fundus photo onto 3D retina"
            >
              <ImageIcon size={14} />
              <span>Patient Scan</span>
            </button>
            <button
              className={`explorer-pill-btn ${projectionLayer === 'heatmap' ? 'active' : ''}`}
              onClick={() => setProjectionLayer('heatmap')}
              title="Project AI Grad-CAM attention heatmap onto 3D retina"
            >
              <Flame size={14} />
              <span>Grad-CAM</span>
            </button>
            <button
              className={`explorer-pill-btn ${projectionLayer === 'overlay' ? 'active' : ''}`}
              onClick={() => setProjectionLayer('overlay')}
              title="Project detected lesion overlay onto 3D retina"
            >
              <Crosshair size={14} />
              <span>Lesion Map</span>
            </button>
            <button
              className={`explorer-pill-btn ${projectionLayer === 'textbook' ? 'active' : ''}`}
              onClick={() => setProjectionLayer('textbook')}
              title="View textbook reference anatomy"
            >
              <Sparkles size={14} />
              <span>Textbook</span>
            </button>
          </div>
        )}

        {/* 3D Camera Angles */}
        {dimension === '3d' && (
          <div className="explorer-pill-group">
            <button
              className={`explorer-pill-btn ${viewPreset === 'fundus' ? 'active' : ''}`}
              onClick={() => setViewPreset('fundus')}
              title="Direct ophthalmic inspection of the concave retina"
            >
              Fundus View
            </button>
            <button
              className={`explorer-pill-btn ${viewPreset === 'cross_section' ? 'active' : ''}`}
              onClick={() => setViewPreset('cross_section')}
              title="Cross-sectional anatomical cutaway"
            >
              Cross-Section
            </button>
            <button
              className={`explorer-pill-btn ${viewPreset === 'front' ? 'active' : ''}`}
              onClick={() => setViewPreset('front')}
              title="Anterior pole looking through the pupil"
            >
              Anterior Pole
            </button>
            <button
              className={`explorer-pill-btn ${viewPreset === 'side' ? 'active' : ''}`}
              onClick={() => setViewPreset('side')}
              title="Lateral side profile"
            >
              Lateral
            </button>
          </div>
        )}

        {/* 3D Shading Mode Switcher */}
        {dimension === '3d' && (
          <div className="explorer-pill-group">
            <button
              className={`explorer-pill-btn ${renderMode === 'clinical' ? 'active' : ''}`}
              onClick={() => setRenderMode('clinical')}
            >
              <Sparkles size={14} />
              <span>Clinical Glass</span>
            </button>
            <button
              className={`explorer-pill-btn ${renderMode === 'hologram' ? 'active' : ''}`}
              onClick={() => setRenderMode('hologram')}
            >
              <Zap size={14} />
              <span>Hologram</span>
            </button>
            <button
              className={`explorer-pill-btn ${renderMode === 'xray' ? 'active' : ''}`}
              onClick={() => setRenderMode('xray')}
            >
              <Eye size={14} />
              <span>X-Ray</span>
            </button>
          </div>
        )}
      </div>

      {/* ── Active 3D Projection Status Pill ─────────────────────── */}
      {dimension === '3d' && hasPatientScan && projectionLayer !== 'textbook' && (
        <div style={{
          position: 'absolute',
          top: '76px',
          left: '420px',
          zIndex: 15,
          pointerEvents: 'none'
        }}>
          <div style={{
            background: 'rgba(15, 23, 42, 0.88)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(6, 214, 160, 0.4)',
            padding: '6px 14px',
            borderRadius: '20px',
            fontSize: '11px',
            fontWeight: 600,
            color: '#FFFFFF',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.2)'
          }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#06D6A0', boxShadow: '0 0 8px #06D6A0' }} />
            <span>
              Live 3D Patient Projection Active: {state.result?.grade_label || `Grade ${diagnosedGrade}`} • {darkSpotsTotal} Lesions Mapped into 3D Retina
            </span>
          </div>
        </div>
      )}

      {/* ── 3D Viewport Bottom Toolbar ───────────────────────────── */}
      {dimension === '3d' && (
        <div className="explorer-bottom-bar">
          <div className="explorer-hint-badge">
            <Compass size={15} style={{ color: 'var(--accent-primary)' }} />
            <span>360° 3D Eye Orbit • Drag to rotate globe • Scroll to zoom • Hover 3D lesion spheres to inspect</span>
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
            patientResult={state.result}
            uploadedImage={state.uploadedImage}
            projectionLayer={projectionLayer}
            hasScan={hasPatientScan}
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
          width: '420px',
          maxWidth: '92vw',
          overflowY: 'auto'
        }}
      >
        <button
          className="btn btn-ghost btn-sm mb-3"
          onClick={() => navigate(state.result ? '/result' : '/')}
          style={{ width: 'fit-content' }}
        >
          <ArrowLeft size={16} /> {state.result ? 'Back to Report' : t('common.back')}
        </button>

        <h1 className="text-h2 mb-1">{t('eye_explorer.title')}</h1>
        <p className="text-caption mb-3">{t('eye_explorer.subtitle')}</p>

        {/* ── 1. Patient Retinal Scan 3D Telemetry Card ── */}
        {hasPatientScan && (
          <div style={{
            padding: '14px',
            marginBottom: '16px',
            background: 'linear-gradient(135deg, rgba(6, 214, 160, 0.08) 0%, rgba(59, 130, 246, 0.08) 100%)',
            border: '1.5px solid rgba(6, 214, 160, 0.35)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: '0 4px 16px rgba(6, 214, 160, 0.12)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#06D6A0' }}>
                📍 Analyzed Patient Scan Telemetry
              </span>
              <span className="badge" style={{ backgroundColor: 'rgba(59, 130, 246, 0.15)', color: '#3B82F6', fontSize: '10px', fontWeight: 700 }}>
                {state.result?.grade_label || `Grade ${diagnosedGrade}`}
              </span>
            </div>

            {/* 3D Lesion Breakdown */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', margin: '8px 0 10px' }}>
              <div style={{ background: 'rgba(239, 68, 68, 0.08)', padding: '6px 8px', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(239, 68, 68, 0.2)', textAlign: 'center' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#EF4444' }}>{microaneurysmsCount}</div>
                <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>Microaneurysms</div>
              </div>
              <div style={{ background: 'rgba(153, 27, 27, 0.08)', padding: '6px 8px', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(153, 27, 27, 0.2)', textAlign: 'center' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#991B1B' }}>{hemorrhagesCount}</div>
                <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>Hemorrhages</div>
              </div>
              <div style={{ background: 'rgba(245, 158, 11, 0.08)', padding: '6px 8px', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(245, 158, 11, 0.2)', textAlign: 'center' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#F59E0B' }}>{exudatesCount}</div>
                <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>Hard Exudates</div>
              </div>
            </div>

            {/* Quadrant Distribution */}
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '8px', lineHeight: 1.4 }}>
              <strong>4-Quadrant Microvascular Spread:</strong>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                <span className="badge" style={{ fontSize: '9px', backgroundColor: 'rgba(0,0,0,0.04)' }}>
                  ST: {quadrants.superior_temporal || 0}
                </span>
                <span className="badge" style={{ fontSize: '9px', backgroundColor: 'rgba(0,0,0,0.04)' }}>
                  IT: {quadrants.inferior_temporal || 0}
                </span>
                <span className="badge" style={{ fontSize: '9px', backgroundColor: 'rgba(0,0,0,0.04)' }}>
                  SN: {quadrants.superior_nasal || 0}
                </span>
                <span className="badge" style={{ fontSize: '9px', backgroundColor: 'rgba(0,0,0,0.04)' }}>
                  IN: {quadrants.inferior_nasal || 0}
                </span>
              </div>
            </div>

            {/* Linked Systemic Cascade */}
            {nextOrgan && (
              <div style={{
                marginTop: '10px',
                paddingTop: '8px',
                borderTop: '1px solid rgba(0,0,0,0.06)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px'
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '10px', fontWeight: 700, color: '#EF4444', textTransform: 'uppercase' }}>
                    Next Vulnerable Organ:
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {nextOrgan.organ_name || 'Systemic Network'}
                  </div>
                </div>
                <button
                  className="btn btn-xs btn-primary"
                  onClick={() => navigate('/body-explorer')}
                  style={{ fontSize: '10px', display: 'inline-flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}
                >
                  <span>3D Body Model</span>
                  <ArrowRight size={12} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── 2. DR Progression Stage Selector (When in Textbook Mode) ── */}
        {(projectionLayer === 'textbook' || !hasPatientScan) && (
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
        )}

        {/* ── 3. Selected Anatomical Structure Detail Card ── */}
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
                {isPatientActive ? `Patient Retinal Findings (${stage.toUpperCase()})` : `Impact in Stage: ${stage.toUpperCase()}`}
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

        {/* ── 4. Anatomical Parts List Selector ── */}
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
