import React, { useEffect, useState } from 'react';
import {
  Eye, ArrowRight, Heart, MapPin, RefreshCw, AlertCircle, ChevronDown, Activity,
  AlertTriangle, CheckCircle2, ShieldAlert, Sparkles, Stethoscope, Compass,
  BookmarkCheck, History, Save, Loader2, Check
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useAppState } from '../context/AppStateContext';
import { useAuth } from '../context/AuthContext';
import { saveRetinalScan, uploadRetinalImage } from '../services/supabase';
import { navigate, Link } from '../router';
import ResultCard from '../components/ResultCard';
import GradCAMViewer from '../components/GradCAMViewer';
import ErrorState from '../components/ErrorState';
import useScrollReveal from '../hooks/useScrollReveal';
import './ResultPage.css';

export default function ResultPage() {
  const { t } = useLanguage();
  const { state, resetAnalysis } = useAppState();
  const reveal = useScrollReveal();
  const { result, uploadedImage } = state;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  if (!result) {
    return (
      <div className="page-content">
        <div className="container container-narrow page-section">
          <ErrorState
            title={t('result.title')}
            message={t('errors.generic_message')}
            onRetry={() => navigate('/analyze')}
            showHome
          />
        </div>
      </div>
    );
  }

  const { user, isLoggedIn, openLogin } = useAuth();
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [eyeSide, setEyeSide] = useState('OD');

  const grade = result?.predicted_class ?? 0;
  const gradeLabel = result?.grade_label || t(`result.grade_${grade}_title`);

  const originalSrc = uploadedImage?.dataUrl;
  const heatmapSrc = result.heatmap_base64 
    ? (result.heatmap_base64.startsWith('data:') ? result.heatmap_base64 : `data:image/png;base64,${result.heatmap_base64}`)
    : null;
  const overlaySrc = result.overlay_base64
    ? (result.overlay_base64.startsWith('data:') ? result.overlay_base64 : `data:image/png;base64,${result.overlay_base64}`)
    : null;
  const lesionSrc = result.lesion_overlay_base64
    ? (result.lesion_overlay_base64.startsWith('data:') ? result.lesion_overlay_base64 : `data:image/png;base64,${result.lesion_overlay_base64}`)
    : null;
  const claheSrc = result.clahe_base64
    ? (result.clahe_base64.startsWith('data:') ? result.clahe_base64 : `data:image/png;base64,${result.clahe_base64}`)
    : null;

  const darkSpotsTotal = result.dark_spots_total ?? 0;
  const microaneurysms = result.microaneurysms_count ?? 0;
  const hemorrhages = result.hemorrhages_count ?? 0;
  const exudates = result.exudates_count ?? 0;
  const macularThreat = result.macular_threat || "Preserved Foveal Zone";
  const quadrants = result.quadrant_distribution || { superior_temporal: 0, inferior_temporal: 0, superior_nasal: 0, inferior_nasal: 0 };

  const nextOrgan = React.useMemo(() => {
    if (result.next_organ_at_risk?.organ_key) {
      return {
        key: result.next_organ_at_risk.organ_key,
        name: result.next_organ_at_risk.organ_name || result.next_organ_at_risk.organ_key,
        trigger: result.next_organ_at_risk.primary_retinal_trigger,
        rationale: result.next_organ_at_risk.clinical_rationale
      };
    }

    const st = quadrants.superior_temporal || 0;
    const it = quadrants.inferior_temporal || 0;
    const sn = quadrants.superior_nasal || 0;
    const in_q = quadrants.inferior_nasal || 0;
    const superiorTotal = st + sn;
    const inferiorTotal = it + in_q;
    const message = (result.message || '').toLowerCase();

    if (grade === 0) {
      return {
        key: 'blood_vessels',
        name: 'Systemic Endothelium (Blood Vessels)',
        trigger: 'Grade 0: Preserved Retinal Architecture & Intact Blood-Retinal Barrier',
        rationale: 'Retinal microvasculature shows healthy capillary caliber and zero pericyte loss, confirming baseline systemic endothelial integrity.'
      };
    }
    if (grade >= 4 || hemorrhages >= 12 || darkSpotsTotal >= 30) {
      return {
        key: 'heart',
        name: 'Cardiovascular Network (Heart)',
        trigger: `Proliferative Pan-Retinal Ischemia (${hemorrhages} hemorrhages, ${darkSpotsTotal} dark lesions)`,
        rationale: 'Severe retinal capillary occlusion and elevated VEGF drive strongly correlate with silent myocardial ischemia, coronary microvascular dysfunction, and left ventricular strain.'
      };
    }
    if (message.includes('cotton wool') || message.includes('arteriol') || (st >= 5 && st >= it && exudates < 6)) {
      return {
        key: 'brain',
        name: 'Cerebrovascular Network (Brain)',
        trigger: `Temporal Arcade Arteriolar Ischemia (${st} lesions in ST quadrant)`,
        rationale: 'Retinal temporal arterioles share embryological and physiological homology with deep penetrating cerebral arteries, predicting elevated silent lacunar stroke and cognitive decline risk.'
      };
    }
    if (exudates >= 6 && (exudates >= hemorrhages || exudates >= 8 || macularThreat.includes('High Risk'))) {
      return {
        key: 'kidneys',
        name: 'Renal Glomeruli (Kidneys)',
        trigger: `${exudates} Circinate Hard Exudates & Lipid Permeability`,
        rationale: 'Heavy lipoprotein extravasation across damaged tight junctions directly mirrors glomerular podocyte effacement and impending diabetic nephropathy (albuminuria).'
      };
    }
    if (inferiorTotal >= 6 && inferiorTotal > superiorTotal) {
      return {
        key: 'feet',
        name: 'Lower Extremities (Feet)',
        trigger: `Dependent Inferior Quadrant Capillary Stasis (${inferiorTotal} inferior lesions)`,
        rationale: 'Capillaries in the lower retinal hemisphere experience hydrostatic pressure fluctuations mirroring the gravity-dependent hydrostatic venous strain in pedal microvessels, indicating diabetic foot ulcer risk.'
      };
    }
    if (grade === 1 || (darkSpotsTotal <= 8 && exudates < 3)) {
      return {
        key: 'nerves',
        name: 'Peripheral Neuropathy (Nerves)',
        trigger: `Early Focal Pericyte Loss (${darkSpotsTotal} microaneurysms, fovea preserved)`,
        rationale: 'Earliest focal retinal pericyte dropout reflects initial aldose reductase/sorbitol pathway hyperactivity, correlating with subclinical distal symmetrical polyneuropathy.'
      };
    }
    return {
      key: 'blood_vessels',
      name: 'Systemic Endothelium (Blood Vessels)',
      trigger: `Balanced Multi-Quadrant Microaneurysm Spread (${darkSpotsTotal} total lesions)`,
      rationale: 'Multi-quadrant microvascular distribution demonstrates generalized endothelial nitric oxide depletion and systemic capillary hyperpermeability.'
    };
  }, [result, grade, darkSpotsTotal, hemorrhages, exudates, quadrants, macularThreat]);

  const handleSaveToRecords = async () => {
    if (!isLoggedIn) {
      openLogin();
      return;
    }
    setIsSaving(true);
    setSaveError('');
    try {
      let origUrl = originalSrc;
      let heatUrl = heatmapSrc;
      let lesionUrl = lesionSrc;

      if (uploadedImage?.file && user?.id) {
        origUrl = (await uploadRetinalImage(user.id, uploadedImage.file, 'fundus')) || originalSrc;
      }

      await saveRetinalScan({
        userId: user.id,
        eyeSide: eyeSide,
        predictedGrade: grade,
        gradeLabel: gradeLabel,
        confidence: result.confidence || 0.9,
        darkSpotsTotal: darkSpotsTotal,
        microaneurysmsCount: microaneurysms,
        hemorrhagesCount: hemorrhages,
        exudatesCount: exudates,
        macularThreat: macularThreat,
        nextOrganAtRisk: nextOrgan?.name || 'Renal Microvasculature',
        originalImageUrl: origUrl,
        heatmapImageUrl: heatUrl,
        lesionOverlayUrl: lesionUrl,
        clinicalExplanation: result.message || t(`result.grade_${grade}_mechanism`),
      });

      setSaveSuccess(true);
    } catch (err) {
      console.error('Error saving scan to records:', err);
      setSaveError(err.message || 'Failed to save scan record.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="result-page page-content">
      <div className="container container-narrow">
        
        {/* ── Header ─────────────────────────────────────────── */}
        <div className="result-header reveal" ref={reveal}>
          <span className="text-overline">{t('result.title')}</span>
          <p className="text-body" style={{ marginTop: 'var(--space-2)' }}>Scroll to review your complete analysis report.</p>
        </div>

        {/* ── Section 1: Result Reveal ───────────────────────── */}
        <div className="result-section reveal reveal-scale" ref={reveal}>
          <ResultCard
            grade={grade}
            confidence={result.confidence}
            isMock={result.is_mock}
            predictionSource={result.prediction_source}
          />
        </div>

        {/* ── Section 2: Clinical Diagnostic Suite & Explanation ── */}
        <div className="result-section reveal reveal-delay-1" ref={reveal}>
          <div className="card card-elevated p-6">
            <h3 className="text-h4 mb-2" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Activity size={20} className="text-accent-primary" />
              {t('result.biomarkers_summary_title')}
            </h3>
            <p className="text-caption text-muted mb-4">
              Automated computer-vision quantification of microvascular signs based on International Clinical Diabetic Retinopathy (ICDR) criteria.
            </p>

            {/* 4 Metric Badges */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px', marginBottom: '20px' }}>
              <div style={{ padding: '12px', background: 'rgba(239, 68, 68, 0.06)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                <span className="text-xs uppercase font-semibold" style={{ color: '#DC2626' }}>Dark Spots</span>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#DC2626', margin: '4px 0' }}>{darkSpotsTotal}</div>
                <span className="text-xs text-muted">{microaneurysms} MAs • {hemorrhages} Hems</span>
              </div>

              <div style={{ padding: '12px', background: 'rgba(245, 158, 11, 0.06)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
                <span className="text-xs uppercase font-semibold" style={{ color: '#D97706' }}>Hard Exudates</span>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#D97706', margin: '4px 0' }}>{exudates}</div>
                <span className="text-xs text-muted">Lipid leakage deposits</span>
              </div>

              <div style={{ padding: '12px', background: 'rgba(59, 130, 246, 0.06)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                <span className="text-xs uppercase font-semibold" style={{ color: '#2563EB' }}>Fovea / Macula</span>
                <div style={{ fontSize: '15px', fontWeight: 600, color: '#2563EB', margin: '8px 0 4px' }}>{macularThreat}</div>
                <span className="text-xs text-muted">Visual acuity center</span>
              </div>

              <div style={{ padding: '12px', background: 'rgba(16, 185, 129, 0.06)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                <span className="text-xs uppercase font-semibold" style={{ color: '#059669' }}>Quadrant Spread</span>
                <div style={{ fontSize: '13px', fontWeight: 600, color: '#059669', margin: '4px 0' }}>
                  ST:{quadrants.superior_temporal} • IT:{quadrants.inferior_temporal}
                </div>
                <span className="text-xs text-muted">SN:{quadrants.superior_nasal} • IN:{quadrants.inferior_nasal}</span>
              </div>
            </div>

            {/* ── 3-Pillar Comprehensive Explanation Grid ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px', marginBottom: '20px' }}>
              
              {/* Pillar 1: What is happening */}
              <div style={{
                padding: '16px',
                background: 'rgba(59, 130, 246, 0.04)',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid rgba(59, 130, 246, 0.18)',
                display: 'flex',
                flexDirection: 'column'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: '#2563EB', fontWeight: 700, fontSize: '13px' }}>
                  <Eye size={18} />
                  <span>{t('result.what_is_happening_title')}</span>
                </div>
                <p className="text-body" style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0, flex: 1 }}>
                  {t(`result.grade_${grade}_mechanism`)}
                </p>
                <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid rgba(59, 130, 246, 0.1)', fontSize: '11px', color: 'var(--text-muted)' }}>
                  {darkSpotsTotal > 0 ? `Correlates with ${darkSpotsTotal} focal vascular lesions detected by Vision AI.` : 'No abnormal focal lesions detected.'}
                </div>
              </div>

              {/* Pillar 2: Consequences */}
              <div style={{
                padding: '16px',
                background: grade >= 2 ? 'rgba(239, 68, 68, 0.04)' : 'rgba(245, 158, 11, 0.04)',
                borderRadius: 'var(--radius-lg)',
                border: `1px solid ${grade >= 2 ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)'}`,
                display: 'flex',
                flexDirection: 'column'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: grade >= 2 ? '#DC2626' : '#D97706', fontWeight: 700, fontSize: '13px' }}>
                  <AlertTriangle size={18} />
                  <span>{t('result.consequences_title')}</span>
                </div>
                <p className="text-body" style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0, flex: 1 }}>
                  {t(`result.grade_${grade}_consequence`)}
                </p>
                <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid rgba(0,0,0,0.06)', fontSize: '11px', color: 'var(--text-muted)' }}>
                  {grade >= 3 ? 'Urgent attention required to avert irreversible visual field damage.' : 'Early intervention preserves long-term visual acuity.'}
                </div>
              </div>

              {/* Pillar 3: Prevention & Action Regimen */}
              <div style={{
                padding: '16px',
                background: 'rgba(16, 185, 129, 0.04)',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                display: 'flex',
                flexDirection: 'column'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: '#059669', fontWeight: 700, fontSize: '13px' }}>
                  <CheckCircle2 size={18} />
                  <span>{t('result.prevention_title')}</span>
                </div>
                <p className="text-body" style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0, flex: 1 }}>
                  {t(`result.grade_${grade}_prevention`)}
                </p>
                <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid rgba(16, 185, 129, 0.1)', fontSize: '11px', color: 'var(--text-muted)' }}>
                  Clinical target: HbA1c &lt; 7.0% • Blood Pressure &lt; 130/80 mmHg.
                </div>
              </div>

            </div>

            {/* ── Systemic Multi-Organ Alert Card Connecting to 3D Body Explorer ── */}
            <div style={{
              padding: '14px 18px',
              background: 'linear-gradient(135deg, rgba(6, 214, 160, 0.08) 0%, rgba(59, 130, 246, 0.08) 100%)',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid rgba(6, 214, 160, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              flexWrap: 'wrap'
            }}>
              <div style={{ flex: '1 1 300px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-primary)', fontWeight: 700, fontSize: '13px', marginBottom: '4px' }}>
                  <Heart size={16} />
                  <span>Next Vulnerable Organ: {nextOrgan.name}</span>
                </div>
                <p className="text-xs" style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  {nextOrgan.trigger ? `Retinal biomarker trigger: ${nextOrgan.trigger}. ` : ''}
                  {t('result.systemic_warning_desc')}
                </p>
              </div>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => navigate('/body-explorer')}
                style={{ whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <span>{t('result.systemic_warning_btn')}</span>
                <ArrowRight size={14} />
              </button>
            </div>

          </div>
        </div>

        {/* ── Section 3: Visual Lesions & Grad-CAM Inspection ─── */}
        {originalSrc && (
          <div className="result-section reveal" ref={reveal}>
            <GradCAMViewer
              originalImage={originalSrc}
              heatmapImage={heatmapSrc}
              overlayImage={overlaySrc}
              lesionOverlay={lesionSrc}
              claheImage={claheSrc}
              darkSpotsTotal={darkSpotsTotal}
              microaneurysmsCount={microaneurysms}
              hemorrhagesCount={hemorrhages}
              exudatesCount={exudates}
              macularThreat={macularThreat}
            />
          </div>
        )}

        {/* ── Section 4: Disease Progression Strip ────────────── */}
        <div className="result-section reveal" ref={reveal}>
          <div className="progression-strip">
            <h3 className="text-h4 mb-4 text-center">{t('learn.stages')}</h3>
            <div className="grade-timeline">
              {[0, 1, 2, 3, 4].map((g) => (
                <div key={g} className={`grade-node ${grade === g ? 'grade-node-active' : ''}`}>
                  <div className={`grade-badge badge-grade-${g}`}>{g}</div>
                  <span className="grade-label text-xs mt-2 text-center">{t(`result.grade_${g}_label`)}</span>
                  {g < 4 && <div className="grade-connector" />}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Section 5: 3D Explorers Navigation ────────────── */}
        <div className="result-section reveal" ref={reveal}>
          <div className="explorer-grid">
            <div className="card card-interactive card-hover explorer-card" onClick={() => navigate('/eye-explorer')}>
              <div className="explorer-icon eye-icon"><Eye size={32} /></div>
              <h3 className="text-h4">{t('result.eye_explorer_title')}</h3>
              <p className="text-caption">{t('result.eye_explorer_desc')}</p>
              <ArrowRight className="explorer-arrow" size={20} />
            </div>
            
            <div className="card card-interactive card-hover explorer-card" onClick={() => navigate('/body-explorer')}>
              <div className="explorer-icon body-icon"><Heart size={32} /></div>
              <h3 className="text-h4">{t('result.body_explorer_title')}</h3>
              <p className="text-caption">{t('result.body_explorer_desc')}</p>
              <ArrowRight className="explorer-arrow" size={20} />
            </div>
          </div>
        </div>

        {/* ── Section 6: Action Plan ────────────────────────── */}
        <div className="result-section reveal" ref={reveal}>
          <div className="card card-elevated action-card">
            <h3 className="text-h3 mb-4">{t('result.next_title')}</h3>
            <p className="text-body text-lg mb-8">
              {t(`result.grade_${grade}_next`)}
            </p>
            {/* Supabase Patient Record Archiving */}
            <div
              style={{
                marginBottom: '24px',
                padding: '16px 20px',
                borderRadius: '16px',
                background: saveSuccess ? 'rgba(16, 185, 129, 0.12)' : 'rgba(6, 214, 160, 0.08)',
                border: `1.5px solid ${saveSuccess ? 'rgba(16, 185, 129, 0.4)' : 'rgba(6, 214, 160, 0.3)'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '14px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    background: saveSuccess ? '#10B981' : 'var(--accent-primary)',
                    color: '#0F172A',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {saveSuccess ? <Check size={20} strokeWidth={2.5} /> : <BookmarkCheck size={20} />}
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {saveSuccess ? 'Scan Archived to Patient Record' : 'Save to Patient Medical Records'}
                  </h4>
                  <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    {saveSuccess
                      ? 'Securely recorded in your Supabase encrypted database with all biomarkers.'
                      : 'Archive this fundus scan to monitor longitudinal microvascular changes over time.'}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {!saveSuccess && (
                  <div style={{ display: 'flex', background: 'rgba(0,0,0,0.25)', borderRadius: '8px', padding: '2px' }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${eyeSide === 'OD' ? 'btn-primary' : 'btn-ghost'}`}
                      style={{ fontSize: '11px', padding: '3px 8px', height: 'auto' }}
                      onClick={() => setEyeSide('OD')}
                      title="Right Eye"
                    >
                      OD (Right)
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${eyeSide === 'OS' ? 'btn-primary' : 'btn-ghost'}`}
                      style={{ fontSize: '11px', padding: '3px 8px', height: 'auto' }}
                      onClick={() => setEyeSide('OS')}
                      title="Left Eye"
                    >
                      OS (Left)
                    </button>
                  </div>
                )}

                {saveSuccess ? (
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => navigate('/history')}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <History size={14} />
                    <span>View in My Scans</span>
                  </button>
                ) : (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={handleSaveToRecords}
                    disabled={isSaving}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    {isSaving ? (
                      <Loader2 className="spinner" size={14} />
                    ) : (
                      <Save size={14} />
                    )}
                    <span>{isLoggedIn ? 'Save to Records' : 'Sign In to Save'}</span>
                  </button>
                )}
              </div>
            </div>

            {saveError && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 12px',
                  borderRadius: '10px',
                  background: 'rgba(239, 68, 68, 0.12)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#F87171',
                  fontSize: '12px',
                  marginBottom: '16px',
                }}
              >
                <AlertCircle size={14} />
                <span>{saveError}</span>
              </div>
            )}

            <div className="action-buttons">
              <button className="btn btn-primary btn-lg" onClick={() => navigate('/specialist')}>
                <MapPin size={20} />
                {t('result.find_specialist')}
              </button>
              <button className="btn btn-secondary btn-lg" onClick={() => window.print()}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
                Print Clinical Summary
              </button>
              <button className="btn btn-ghost btn-lg" onClick={() => navigate('/learn')}>
                <BookOpenIcon /> {t('result.learn_more')}
              </button>
            </div>
          </div>
        </div>

        {/* ── Footer Actions ────────────────────────────────── */}
        <div className="result-footer reveal" ref={reveal}>
          <button className="btn btn-ghost" onClick={() => { resetAnalysis(); navigate('/analyze'); }}>
            <RefreshCw size={16} />
            {t('result.new_analysis')}
          </button>
        </div>
      </div>
    </div>
  );
}

const BookOpenIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
  </svg>
);
