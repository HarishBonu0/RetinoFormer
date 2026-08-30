import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Shield, Info, Eye, Brain, Heart, CircleDot, Zap, Footprints, ArrowLeft } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { navigate } from '../router';
import './Explorer.css';

const ORGANS = [
  { key: 'eyes', icon: Eye, x: 0.5, y: 0.13, color: '#06D6A0' },
  { key: 'brain', icon: Brain, x: 0.5, y: 0.07, color: '#818CF8' },
  { key: 'heart', icon: Heart, x: 0.45, y: 0.3, color: '#F43F5E' },
  { key: 'kidneys', icon: CircleDot, x: 0.58, y: 0.42, color: '#FBBF24' },
  { key: 'nerves', icon: Zap, x: 0.38, y: 0.55, color: '#00B4D8' },
  { key: 'blood_vessels', icon: CircleDot, x: 0.55, y: 0.65, color: '#D946EF' },
  { key: 'feet', icon: Footprints, x: 0.5, y: 0.92, color: '#34D399' },
];

export default function BodyExplorerPage() {
  const { t } = useLanguage();
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [selectedOrgan, setSelectedOrgan] = useState('eyes');
  const [viewMode, setViewMode] = useState('front');

  const drawBody = useCallback((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2;
    const bodyH = h * 0.85;
    const bodyTop = h * 0.05;
    const scale = bodyH / 600;

    ctx.save();
    ctx.translate(cx, bodyTop);

    // Body silhouette (Light mode adapted)
    const bodyColor = 'rgba(0, 0, 0, 0.03)';
    const bodyStroke = 'rgba(0, 0, 0, 0.1)';
    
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

    // Draw organ highlight dots
    ORGANS.forEach((organ) => {
      const ox = (organ.x - 0.5) * w / scale;
      const oy = organ.y * bodyH;
      const isSelected = selectedOrgan === organ.key;
      const radius = isSelected ? 12 * scale : 8 * scale;

      // Pulse ring for selected
      if (isSelected) {
        ctx.beginPath();
        ctx.arc(ox, oy, radius + 8 * scale, 0, Math.PI * 2);
        ctx.fillStyle = organ.color + '30';
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(ox, oy, radius + 16 * scale, 0, Math.PI * 2);
        ctx.fillStyle = organ.color + '15';
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(ox, oy, radius, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? organ.color : organ.color + '60';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner dot
      if (isSelected) {
        ctx.beginPath();
        ctx.arc(ox, oy, 4 * scale, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
      }
    });

    ctx.restore();
  }, [selectedOrgan]);

  useEffect(() => {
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
      drawBody(ctx, w, h);
    };

    window.addEventListener('resize', resize);
    resize();

    return () => window.removeEventListener('resize', resize);
  }, [drawBody]);

  const handleCanvasClick = (e) => {
    const canvas = canvasRef.current;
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

  const selected = ORGANS.find(o => o.key === selectedOrgan);

  return (
    <div className="explorer-page full-bleed">
      {/* ── Background Canvas ────────────────────────── */}
      <div 
        className="explorer-canvas-container"
        ref={containerRef}
        onClick={handleCanvasClick}
      >
        <canvas ref={canvasRef} className="explorer-canvas" />
      </div>

      {/* ── Glass Controls Panel ──────────────────────── */}
      <div className="explorer-panel animate-slide-left" style={{ left: 0, right: 'auto', borderRight: '1px solid var(--glass-border)', borderLeft: 'none' }}>
        <button className="btn btn-ghost btn-sm mb-4" onClick={() => navigate('/result')} style={{ width: 'fit-content' }}>
          <ArrowLeft size={16} /> {t('common.back')}
        </button>
        
        <h1 className="text-h2 mb-2">{t('body_explorer.title')}</h1>
        <p className="text-caption mb-6">{t('body_explorer.subtitle')}</p>

        {/* Note */}
        <div className="alert alert-info mb-6">
          <Eye size={16} className="alert-icon" />
          <span style={{ fontSize: 'var(--text-xs)' }}>{t('body_explorer.result_note')}</span>
        </div>

        {/* Selected Organ Info */}
        <div className="explorer-info card mb-6" style={{ borderColor: selected?.color || 'var(--border-light)' }}>
          {selected ? (
            <div className="animate-fade-in">
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 'var(--radius-md)',
                  backgroundColor: selected.color + '20', color: selected.color,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <selected.icon size={22} />
                </div>
                <h3 className="text-h4">{t(`body_explorer.${selectedOrgan}`)}</h3>
              </div>
              <p className="text-body mb-4">{t(`body_explorer.${selectedOrgan}_desc`)}</p>
              <div className="badge badge-neutral w-100" style={{ justifyContent: 'flex-start', padding: 'var(--space-2)' }}>
                <span className="text-muted mr-2">{t('body_explorer.related_condition')}:</span> 
                {t(`body_explorer.${selectedOrgan}_condition`)}
              </div>
            </div>
          ) : (
            <p className="text-body">{t('body_explorer.subtitle')}</p>
          )}
        </div>

        {/* Organ List */}
        <div className="anatomy-list mb-6">
          {ORGANS.map((organ) => (
            <button
              key={organ.key}
              className="anatomy-item"
              onClick={() => setSelectedOrgan(organ.key)}
              style={selectedOrgan === organ.key ? { color: organ.color, background: organ.color + '10', paddingLeft: 'var(--space-4)' } : {}}
            >
              <organ.icon size={16} style={{ marginRight: '8px', display: 'inline-block', verticalAlign: 'middle' }} />
              {t(`body_explorer.${organ.key}`)}
            </button>
          ))}
        </div>

        <div className="disclaimer mt-auto">
          <Shield size={14} className="disclaimer-icon" />
          <span>{t('body_explorer.edu_disclaimer')}</span>
        </div>
      </div>
    </div>
  );
}
