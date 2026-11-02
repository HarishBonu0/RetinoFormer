import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  RotateCcw,
  Shield,
  Eye,
  Brain,
  Heart,
  CircleDot,
  Zap,
  Footprints,
  ArrowLeft,
  Box,
  Layers,
  Sparkles,
  Compass,
  Play,
  Pause,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Stethoscope,
  Activity
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useAppState } from '../context/AppStateContext';
import { navigate } from '../router';
import BodyModel3D from '../components/BodyModel3D';
import './Explorer.css';

const ORGANS = [
  { key: 'eyes', icon: Eye, position: [0.0, 1.90, 0.25], x: 0.5, y: 0.09, color: '#06D6A0', step: 1 },
  { key: 'kidneys', icon: CircleDot, position: [0.18, 0.40, 0.15], x: 0.56, y: 0.40, color: '#FBBF24', step: 2 },
  { key: 'nerves', icon: Zap, position: [0.55, 0.50, 0.15], x: 0.70, y: 0.42, color: '#00B4D8', step: 3 },
  { key: 'heart', icon: Heart, position: [-0.12, 1.08, 0.25], x: 0.44, y: 0.25, color: '#F43F5E', step: 4 },
  { key: 'brain', icon: Brain, position: [0.0, 2.10, 0.08], x: 0.5, y: 0.05, color: '#818CF8', step: 5 },
  { key: 'blood_vessels', icon: CircleDot, position: [-0.14, -0.45, 0.18], x: 0.45, y: 0.58, color: '#D946EF', step: 6 },
  { key: 'feet', icon: Footprints, position: [0.22, -2.15, 0.22], x: 0.56, y: 0.93, color: '#34D399', step: 7 },
];

export default function BodyExplorerPage() {
  const { t } = useLanguage();
  const { state } = useAppState();
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const diagnosedGrade = state.result?.predicted_class ?? 2;
  const hasPatientData = !!state.result;
  const exudatesCount = state.result?.exudates_count ?? 0;
  const hemorrhagesCount = state.result?.hemorrhages_count ?? 0;
  const darkSpotsTotal = state.result?.dark_spots_total ?? 0;

  // Dynamically compute the next vulnerable organ based on patient's retinal biomarkers (Never hardcoded to only kidneys!)
  const nextOrgan = useMemo(() => {
    // 1. If Google Vision AI / API provided an explicit next_organ_at_risk, prioritize it
    if (state.result?.next_organ_at_risk?.organ_key) {
      const gv = state.result.next_organ_at_risk;
      const point = ORGANS.find(p => p.key === gv.organ_key) || ORGANS[1];
      return {
        key: gv.organ_key,
        name: gv.organ_name || t(`body_explorer.${gv.organ_key}`) || 'Target Organ',
        trigger: gv.primary_retinal_trigger || `Observed by Google Vision AI: ${state.result.grade_label}`,
        rationale: gv.clinical_rationale || 'Vascular cascade linkage based on observed fundus lesions.',
        riskLevel: gv.risk_level || (diagnosedGrade >= 3 ? 'Critical Risk' : 'High Risk'),
        riskColor: point.color
      };
    }

    // 2. Multi-feature clinical calculation (Never defaulting to only kidneys)
    const quads = state.result?.quadrant_distribution || {};
    const st = quads.superior_temporal || 0;
    const it = quads.inferior_temporal || 0;
    const sn = quads.superior_nasal || 0;
    const in_q = quads.inferior_nasal || 0;
    const superiorTotal = st + sn;
    const inferiorTotal = it + in_q;
    const macularThreat = state.result?.macular_threat || '';
    const message = (state.result?.message || '').toLowerCase();

    if (diagnosedGrade === 0) {
      return {
        key: 'blood_vessels',
        name: t('body_explorer.blood_vessels') || 'Systemic Endothelium (Blood Vessels)',
        trigger: 'Grade 0: Preserved Retinal Architecture & Intact Blood-Retinal Barrier',
        rationale: 'Retinal microvasculature shows healthy capillary caliber and zero pericyte loss, confirming baseline systemic endothelial integrity.',
        riskLevel: 'Low / Preserved',
        riskColor: '#10B981'
      };
    }

    if (diagnosedGrade >= 4 || hemorrhagesCount >= 12 || darkSpotsTotal >= 30) {
      return {
        key: 'heart',
        name: t('body_explorer.heart') || 'Cardiovascular Network (Heart)',
        trigger: `Proliferative Pan-Retinal Ischemia (${hemorrhagesCount} hemorrhages, ${darkSpotsTotal} dark lesions)`,
        rationale: 'Severe retinal capillary occlusion and elevated VEGF drive strongly correlate with silent myocardial ischemia, coronary microvascular dysfunction, and left ventricular strain.',
        riskLevel: 'Critical Risk',
        riskColor: '#EF4444'
      };
    }

    if (message.includes('cotton wool') || message.includes('arteriol') || (st >= 5 && st >= it && exudatesCount < 6)) {
      return {
        key: 'brain',
        name: t('body_explorer.brain') || 'Cerebrovascular Network (Brain)',
        trigger: `Temporal Arcade Arteriolar Ischemia (${st} lesions in ST quadrant)`,
        rationale: 'Retinal temporal arterioles share embryological and physiological homology with deep penetrating cerebral arteries, predicting elevated silent lacunar stroke and cognitive decline risk.',
        riskLevel: 'High Risk',
        riskColor: '#818CF8'
      };
    }

    if (exudatesCount >= 6 && (exudatesCount >= hemorrhagesCount || exudatesCount >= 8 || macularThreat.includes('High Risk'))) {
      return {
        key: 'kidneys',
        name: t('body_explorer.kidneys') || 'Renal Glomeruli (Kidneys)',
        trigger: `${exudatesCount} Circinate Hard Exudates & Lipid Permeability`,
        rationale: 'Heavy lipoprotein extravasation across damaged tight junctions directly mirrors glomerular podocyte effacement and impending diabetic nephropathy (albuminuria).',
        riskLevel: 'High Risk',
        riskColor: '#F59E0B'
      };
    }

    if (inferiorTotal >= 6 && inferiorTotal > superiorTotal) {
      return {
        key: 'feet',
        name: t('body_explorer.feet') || 'Lower Extremities (Feet)',
        trigger: `Dependent Inferior Quadrant Capillary Stasis (${inferiorTotal} inferior lesions)`,
        rationale: 'Capillaries in the lower retinal hemisphere experience hydrostatic pressure fluctuations mirroring the gravity-dependent hydrostatic venous strain in pedal microvessels, indicating diabetic foot ulcer risk.',
        riskLevel: 'Moderate Risk',
        riskColor: '#34D399'
      };
    }

    if (diagnosedGrade === 1 || (darkSpotsTotal <= 8 && exudatesCount < 3)) {
      return {
        key: 'nerves',
        name: t('body_explorer.nerves') || 'Peripheral Neuropathy (Nerves)',
        trigger: `Early Focal Pericyte Loss (${darkSpotsTotal} microaneurysms, fovea preserved)`,
        rationale: 'Earliest focal retinal pericyte dropout reflects initial aldose reductase/sorbitol pathway hyperactivity, correlating with subclinical distal symmetrical polyneuropathy.',
        riskLevel: 'Moderate Risk',
        riskColor: '#00B4D8'
      };
    }

    return {
      key: 'blood_vessels',
      name: t('body_explorer.blood_vessels') || 'Systemic Endothelium (Blood Vessels)',
      trigger: `Balanced Multi-Quadrant Microaneurysm Spread (${darkSpotsTotal} total lesions)`,
      rationale: 'Multi-quadrant microvascular distribution demonstrates generalized endothelial nitric oxide depletion and systemic capillary hyperpermeability.',
      riskLevel: 'Moderate Risk',
      riskColor: '#D946EF'
    };
  }, [state.result, exudatesCount, darkSpotsTotal, diagnosedGrade, t]);

  // Default selection: If patient has scan data, immediately open the next vulnerable organ!
  const [selectedOrgan, setSelectedOrgan] = useState(() => (hasPatientData && nextOrgan.key ? nextOrgan.key : 'eyes'));
  const [dimension, setDimension] = useState('3d'); // '3d' | '2d'
  const [renderMode, setRenderMode] = useState('clinical'); // 'clinical' | 'hologram' | 'xray'
  const [viewPreset, setViewPreset] = useState('front'); // 'front' | 'side' | 'back' | 'upper' | 'lower'
  const [autoRotate, setAutoRotate] = useState(false);

  // ── 2D Canvas Fallback / Diagram Drawing ──────────────────
  const drawBody2D = useCallback((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2;
    const bodyH = h * 0.85;
    const bodyTop = h * 0.05;
    const scale = bodyH / 600;

    ctx.save();
    ctx.translate(cx, bodyTop);

    // Body silhouette
    const bodyColor = 'rgba(0, 0, 0, 0.04)';
    const bodyStroke = 'rgba(0, 0, 0, 0.15)';
    
    // Head
    ctx.beginPath();
    ctx.ellipse(0, 35 * scale, 30 * scale, 38 * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = bodyColor;
    ctx.fill();
    ctx.strokeStyle = bodyStroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Neck
    ctx.beginPath();
    ctx.rect(-10 * scale, 70 * scale, 20 * scale, 20 * scale);
    ctx.fillStyle = bodyColor;
    ctx.fill();

    // Torso
    ctx.beginPath();
    ctx.moveTo(-60 * scale, 90 * scale);
    ctx.quadraticCurveTo(-70 * scale, 200 * scale, -50 * scale, 300 * scale);
    ctx.lineTo(50 * scale, 300 * scale);
    ctx.quadraticCurveTo(70 * scale, 200 * scale, 60 * scale, 90 * scale);
    ctx.closePath();
    ctx.fillStyle = bodyColor;
    ctx.fill();
    ctx.strokeStyle = bodyStroke;
    ctx.stroke();

    // Arms
    [[-1, 1], [1, 1]].forEach(([side]) => {
      ctx.beginPath();
      ctx.moveTo(side * 60 * scale, 95 * scale);
      ctx.quadraticCurveTo(side * 90 * scale, 200 * scale, side * 80 * scale, 310 * scale);
      ctx.lineTo(side * 65 * scale, 310 * scale);
      ctx.quadraticCurveTo(side * 75 * scale, 200 * scale, side * 48 * scale, 100 * scale);
      ctx.fillStyle = bodyColor;
      ctx.fill();
      ctx.strokeStyle = bodyStroke;
      ctx.stroke();
    });

    // Legs
    [[-1], [1]].forEach(([side]) => {
      ctx.beginPath();
      ctx.moveTo(side * 15 * scale, 300 * scale);
      ctx.quadraticCurveTo(side * 30 * scale, 400 * scale, side * 25 * scale, 530 * scale);
      ctx.lineTo(side * 5 * scale, 530 * scale);
      ctx.quadraticCurveTo(side * 10 * scale, 400 * scale, side * -5 * scale, 300 * scale);
      ctx.fillStyle = bodyColor;
      ctx.fill();
      ctx.strokeStyle = bodyStroke;
      ctx.stroke();
    });

    // Feet
    [[-1], [1]].forEach(([side]) => {
      ctx.beginPath();
      ctx.ellipse(side * 15 * scale, 540 * scale, 20 * scale, 10 * scale, 0, 0, Math.PI * 2);
      ctx.fillStyle = bodyColor;
      ctx.fill();
      ctx.strokeStyle = bodyStroke;
      ctx.stroke();
    });

    // Organ highlight dots
    ORGANS.forEach((organ) => {
      const ox = (organ.x - 0.5) * w / scale;
      const oy = organ.y * bodyH;
      const isSelected = selectedOrgan === organ.key;
      const isNext = nextOrgan.key === organ.key;
      const radius = isSelected ? 12 * scale : 8 * scale;

      // Pulse ring for selected or next
      if (isSelected || isNext) {
        ctx.beginPath();
        ctx.arc(ox, oy, radius + 10 * scale, 0, Math.PI * 2);
        ctx.fillStyle = organ.color + (isSelected ? '40' : '20');
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(ox, oy, radius + 20 * scale, 0, Math.PI * 2);
        ctx.fillStyle = organ.color + '15';
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(ox, oy, radius, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? organ.color : organ.color + '70';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (isSelected) {
        ctx.beginPath();
        ctx.arc(ox, oy, 4 * scale, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
      }
    });

    ctx.restore();
  }, [selectedOrgan, nextOrgan]);

  useEffect(() => {
    if (dimension !== '2d') return;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!canvas || !container) return;

    const resize = () => {
      const ctx = canvas.getContext('2d');
      const dpr = window.devicePixelRatio || 1;
      const w = container.clientWidth;
      const h = container.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.scale(dpr, dpr);
      drawBody2D(ctx, w, h);
    };

    window.addEventListener('resize', resize);
    resize();

    return () => window.removeEventListener('resize', resize);
  }, [drawBody2D, dimension]);

  const handleCanvasClick2D = (e) => {
    if (dimension !== '2d') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    let closest = null;
    let closestDist = Infinity;
    ORGANS.forEach((organ) => {
      const dist = Math.sqrt((x - organ.x) ** 2 + (y - organ.y) ** 2);
      if (dist < closestDist && dist < 0.1) {
        closest = organ.key;
        closestDist = dist;
      }
    });
    if (closest) setSelectedOrgan(closest);
  };

  const handleResetCamera = () => {
    setViewPreset('front');
    setAutoRotate(false);
  };

  const selected = ORGANS.find(o => o.key === selectedOrgan) || ORGANS[0];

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
      {/* ── 3D / 2D Viewport Floating Top Toolbar ────────────────── */}
      <div className="explorer-top-bar">
        {/* 3D vs 2D Switcher */}
        <div className="explorer-pill-group">
          <button
            className={`explorer-pill-btn ${dimension === '3d' ? 'active' : ''}`}
            onClick={() => setDimension('3d')}
            title="Interactive 3D Anatomy Model"
          >
            <Box size={14} />
            <span>{t('body_explorer.view_3d') || '3D Anatomy'}</span>
          </button>
          <button
            className={`explorer-pill-btn ${dimension === '2d' ? 'active' : ''}`}
            onClick={() => setDimension('2d')}
            title="Flat 2D Medical Diagram"
          >
            <Layers size={14} />
            <span>{t('body_explorer.view_2d') || '2D Diagram'}</span>
          </button>
        </div>

        {/* 3D Render Shading Mode (Only visible in 3D) */}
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

        {/* View Angles (Only visible in 3D) */}
        {dimension === '3d' && (
          <div className="explorer-pill-group">
            <button
              className={`explorer-pill-btn ${viewPreset === 'front' ? 'active' : ''}`}
              onClick={() => setViewPreset('front')}
            >
              {t('body_explorer.view_front') || 'Front'}
            </button>
            <button
              className={`explorer-pill-btn ${viewPreset === 'side' ? 'active' : ''}`}
              onClick={() => setViewPreset('side')}
            >
              {t('body_explorer.view_side') || 'Side'}
            </button>
            <button
              className={`explorer-pill-btn ${viewPreset === 'back' ? 'active' : ''}`}
              onClick={() => setViewPreset('back')}
            >
              {t('body_explorer.view_back') || 'Back'}
            </button>
            <button
              className={`explorer-pill-btn ${viewPreset === 'upper' ? 'active' : ''}`}
              onClick={() => setViewPreset('upper')}
            >
              {t('body_explorer.view_upper') || 'Upper'}
            </button>
            <button
              className={`explorer-pill-btn ${viewPreset === 'lower' ? 'active' : ''}`}
              onClick={() => setViewPreset('lower')}
            >
              {t('body_explorer.view_lower') || 'Lower'}
            </button>
          </div>
        )}
      </div>

      {/* ── 3D / 2D Floating Bottom Toolbar ──────────────────────── */}
      {dimension === '3d' && (
        <div className="explorer-bottom-bar">
          <div className="explorer-hint-badge">
            <Compass size={15} style={{ color: 'var(--accent-primary)' }} />
            <span>{t('body_explorer.controls_hint') || 'Drag to orbit 360° • Scroll to zoom • Click any organ marker to inspect'}</span>
          </div>

          <div style={{ display: 'flex', gap: '8px', pointerEvents: 'auto' }}>
            <button
              className={`explorer-action-btn ${autoRotate ? 'active' : ''}`}
              onClick={() => setAutoRotate(!autoRotate)}
              title={t('body_explorer.auto_rotate') || 'Toggle Auto-Rotation'}
            >
              {autoRotate ? <Pause size={16} /> : <Play size={16} />}
            </button>
            <button
              className="explorer-action-btn"
              onClick={handleResetCamera}
              title={t('body_explorer.reset_camera') || 'Reset View'}
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
      )}

      {/* ── Canvas Viewport (3D or 2D) ────────────────────────────── */}
      <div className="explorer-canvas-container" ref={containerRef}>
        {dimension === '3d' ? (
          <BodyModel3D
            organs={ORGANS}
            selectedOrgan={selectedOrgan}
            onSelectOrgan={setSelectedOrgan}
            renderMode={renderMode}
            autoRotate={autoRotate}
            viewPreset={viewPreset}
            t={t}
          />
        ) : (
          <canvas
            ref={canvasRef}
            className="explorer-canvas"
            onClick={handleCanvasClick2D}
          />
        )}
      </div>

      {/* ── Glass Controls Panel ──────────────────────────────────── */}
      <div
        className="explorer-panel animate-slide-left"
        style={{
          left: 0,
          right: 'auto',
          borderRight: '1px solid var(--glass-border)',
          borderLeft: 'none',
          width: '420px',
          maxWidth: '90vw',
          overflowY: 'auto'
        }}
      >
        <button
          className="btn btn-ghost btn-sm mb-4"
          onClick={() => navigate(hasPatientData ? '/result' : '/')}
          style={{ width: 'fit-content' }}
        >
          <ArrowLeft size={16} /> {hasPatientData ? 'Back to Report' : t('common.back')}
        </button>

        <h1 className="text-h2 mb-1">{t('body_explorer.title')}</h1>
        <p className="text-caption mb-3">{t('body_explorer.subtitle')}</p>

        {/* ── 1. Next Critical Vulnerable Organ Warning Banner ── */}
        {hasPatientData && (
          <div style={{
            padding: '14px',
            marginBottom: '16px',
            background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.08) 0%, rgba(245, 158, 11, 0.08) 100%)',
            border: `1.5px solid ${nextOrgan.riskColor}60`,
            borderRadius: 'var(--radius-lg)',
            boxShadow: `0 4px 16px ${nextOrgan.riskColor}20`
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{
                fontSize: '10px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: nextOrgan.riskColor,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: nextOrgan.riskColor, boxShadow: `0 0 8px ${nextOrgan.riskColor}` }} />
                {t('body_explorer.next_organ_badge')}
              </span>
              <span className="badge" style={{ backgroundColor: `${nextOrgan.riskColor}20`, color: nextOrgan.riskColor, fontSize: '10px', fontWeight: 700 }}>
                {nextOrgan.riskLevel}
              </span>
            </div>
            
            <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '4px 0 2px', color: 'var(--text-primary)' }}>
              {nextOrgan.name}
            </h3>
            <p className="text-xs text-muted" style={{ margin: '0 0 4px', lineHeight: 1.4 }}>
              <strong>Triggered by scan:</strong> {nextOrgan.trigger}
            </p>
            {nextOrgan.rationale && (
              <p className="text-xs" style={{ margin: '0 0 10px', color: 'var(--text-secondary)', lineHeight: 1.35, fontSize: '11px', background: 'rgba(255,255,255,0.5)', padding: '6px 8px', borderRadius: 'var(--radius-sm)' }}>
                {nextOrgan.rationale}
              </p>
            )}

            <button
              className="btn btn-sm btn-primary"
              onClick={() => setSelectedOrgan(nextOrgan.key)}
              style={{ width: '100%', fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
            >
              <span>Inspect {nextOrgan.name} on 3D Model</span>
              <ArrowRight size={13} />
            </button>
          </div>
        )}

        {/* ── 2. Systemic Diabetic Damage Progression Cascade Stepper ── */}
        <div style={{ marginBottom: '16px', padding: '12px', background: 'rgba(0,0,0,0.02)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <Activity size={14} className="text-accent-primary" />
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {t('body_explorer.cascade_title')}
            </span>
          </div>
          <p className="text-xs text-muted mb-3" style={{ lineHeight: 1.3 }}>
            {t('body_explorer.cascade_desc')}
          </p>

          {/* Stepper Buttons */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {ORGANS.map((organ, idx) => {
              const isSelected = selectedOrgan === organ.key;
              const isNext = nextOrgan.key === organ.key;
              return (
                <button
                  key={organ.key}
                  onClick={() => setSelectedOrgan(organ.key)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '20px',
                    border: isSelected ? `2px solid ${organ.color}` : isNext ? `1.5px dashed ${organ.color}` : '1px solid var(--border-light)',
                    background: isSelected ? `${organ.color}20` : 'var(--surface-bg)',
                    color: isSelected ? organ.color : 'var(--text-secondary)',
                    fontSize: '11px',
                    fontWeight: isSelected || isNext ? 700 : 500,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: organ.color, color: 'white', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', fontWeight: 700 }}>
                    {idx + 1}
                  </span>
                  <span>{t(`body_explorer.${organ.key}`)}</span>
                  {isNext && <span style={{ fontSize: '9px', color: '#EF4444' }}>• Next</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── 3. Selected Organ In-Depth Clinical Dossier ── */}
        <div
          className="explorer-info card mb-6"
          style={{
            borderColor: selected.color || 'var(--border-light)',
            boxShadow: `0 8px 24px ${selected.color}20`,
            padding: '16px'
          }}
        >
          <div className="animate-fade-in">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-3)',
                marginBottom: 'var(--space-3)',
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: selected.color + '25',
                  color: selected.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: `0 0 12px ${selected.color}40`,
                }}
              >
                <selected.icon size={22} />
              </div>
              <div>
                <h3 className="text-h4" style={{ margin: 0 }}>
                  {t(`body_explorer.${selectedOrgan}`)}
                </h3>
                <span
                  style={{
                    fontSize: '11px',
                    color: selected.color,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  {t(`body_explorer.${selectedOrgan}_condition`)}
                </span>
              </div>
            </div>

            <p className="text-body text-xs mb-3" style={{ lineHeight: 1.5, color: 'var(--text-secondary)' }}>
              {t(`body_explorer.${selectedOrgan}_desc`)}
            </p>

            {/* Why This Organ Damages Next / Retinal Biomarker Correlation */}
            <div style={{
              padding: '12px',
              background: 'rgba(0,0,0,0.025)',
              borderRadius: 'var(--radius-md)',
              borderLeft: `3px solid ${selected.color}`,
              marginBottom: '12px'
            }}>
              <span className="text-xs uppercase font-bold" style={{ color: selected.color, display: 'block', marginBottom: '4px' }}>
                {t('body_explorer.biomarker_correlation_label')}
              </span>
              <p className="text-xs" style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                {t(`body_explorer.${selectedOrgan}_next_reason`)}
              </p>
            </div>

            {/* Early Warning Symptoms to Watch For */}
            <div style={{
              padding: '12px',
              background: 'rgba(239, 68, 68, 0.03)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid rgba(239, 68, 68, 0.15)',
              marginBottom: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#DC2626', fontWeight: 700, fontSize: '11px', marginBottom: '4px', textTransform: 'uppercase' }}>
                <AlertTriangle size={13} />
                <span>{t('body_explorer.early_symptoms')}</span>
              </div>
              <p className="text-xs" style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                {t(`body_explorer.${selectedOrgan}_symptoms`)}
              </p>
            </div>

            {/* Recommended Clinical Diagnostic Tests & Targets */}
            <div style={{
              padding: '12px',
              background: 'rgba(16, 185, 129, 0.03)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid rgba(16, 185, 129, 0.2)',
              marginBottom: '4px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#059669', fontWeight: 700, fontSize: '11px', marginBottom: '4px', textTransform: 'uppercase' }}>
                <CheckCircle2 size={13} />
                <span>{t('body_explorer.target_tests')}</span>
              </div>
              <p className="text-xs" style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                {t(`body_explorer.${selectedOrgan}_tests`)}
              </p>
            </div>

          </div>
        </div>

        <div className="disclaimer mt-auto">
          <Shield size={14} className="disclaimer-icon" />
          <span>{t('body_explorer.edu_disclaimer')}</span>
        </div>
      </div>
    </div>
  );
}
