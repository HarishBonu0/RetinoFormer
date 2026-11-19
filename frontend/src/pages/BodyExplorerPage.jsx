import React, { useState, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  Shield,
  Activity,
  Stethoscope,
  Eye,
  Box,
  Layers,
  FileText
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useAppState } from '../context/AppStateContext';
import { navigate } from '../router';
import AnatomyModel3D from '../components/anatomy/AnatomyModel3D';
import BodySystemNavigation from '../components/anatomy/BodySystemNavigation';
import OrganInformationPanel from '../components/anatomy/OrganInformationPanel';
import AnatomyControls from '../components/anatomy/AnatomyControls';
import AnatomicalLegend from '../components/anatomy/AnatomicalLegend';
import {
  ANATOMICAL_ORGANS,
  ANATOMICAL_LAYERS,
  BODY_SYSTEMS
} from '../components/anatomy/anatomyData';
import './Explorer.css';

export default function BodyExplorerPage() {
  const { t } = useLanguage();
  const { state } = useAppState();

  const hasPatientData = !!state.result;
  const diagnosedGrade = state.result?.predicted_class ?? 2;
  const patientGradeLabel = state.result?.grade_label || `Grade ${diagnosedGrade} NPDR`;
  const exudatesCount = state.result?.exudates_count ?? 0;
  const hemorrhagesCount = state.result?.hemorrhages_count ?? 0;
  const darkSpotsTotal = state.result?.dark_spots_total ?? 0;

  // ── 1. Clinically Triaged Next Vulnerable Organ ──────────────────────────
  // Evaluates retinal biomarkers to determine primary systemic cascade target
  const nextOrgan = useMemo(() => {
    // A. Backend Google Vision AI / API provided an explicit target organ
    if (state.result?.next_organ_at_risk?.organ_key) {
      const gv = state.result.next_organ_at_risk;
      const organKey = gv.organ_key.toLowerCase().replace(/s$/, '') === 'kidney' ? 'kidneys' : gv.organ_key;
      return {
        id: organKey,
        name: gv.organ_name || 'Target Organ',
        trigger: gv.primary_retinal_trigger || `Observed by AI: ${state.result.grade_label}`,
        rationale: gv.clinical_rationale || 'Vascular cascade linkage based on observed fundus lesions.',
        riskLevel: gv.risk_level || (diagnosedGrade >= 3 ? 'Critical Risk' : 'High Risk'),
      };
    }

    // B. Multi-feature retinal biomarker evaluation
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
        id: 'blood_vessels',
        name: 'Systemic Endothelium (Blood Vessels)',
        trigger: 'Grade 0: Preserved Retinal Architecture & Intact Blood-Retinal Barrier',
        rationale: 'Retinal microvasculature shows healthy caliber and intact barrier, confirming baseline endothelial stability.',
        riskLevel: 'Low / Preserved',
      };
    }

    if (diagnosedGrade >= 4 || hemorrhagesCount >= 12 || darkSpotsTotal >= 30) {
      return {
        id: 'heart',
        name: 'Cardiovascular Network (Heart)',
        trigger: `Proliferative Pan-Retinal Ischemia (${hemorrhagesCount} hemorrhages, ${darkSpotsTotal} dark lesions)`,
        rationale: 'Severe capillary non-perfusion and elevated VEGF drive strongly correlate with myocardial ischemia and coronary microvascular dysfunction.',
        riskLevel: 'Critical Risk',
      };
    }

    if (message.includes('cotton wool') || message.includes('arteriol') || (st >= 5 && st >= it && exudatesCount < 6)) {
      return {
        id: 'brain',
        name: 'Cerebrovascular Network (Brain)',
        trigger: `Temporal Arcade Arteriolar Ischemia (${st} lesions in ST quadrant)`,
        rationale: 'Retinal temporal arterioles share embryological homology with cerebral penetrating arteries, predicting elevated silent lacunar stroke risk.',
        riskLevel: 'High Risk',
      };
    }

    if (exudatesCount >= 6 && (exudatesCount >= hemorrhagesCount || exudatesCount >= 8 || macularThreat.includes('High Risk'))) {
      return {
        id: 'kidneys',
        name: 'Renal Glomeruli (Kidneys)',
        trigger: `${exudatesCount} Circinate Hard Exudates & Lipid Permeability`,
        rationale: 'Lipoprotein extravasation across damaged tight junctions directly mirrors glomerular podocyte effacement and impending diabetic nephropathy.',
        riskLevel: 'High Risk',
      };
    }

    if (inferiorTotal >= 6 && inferiorTotal > superiorTotal) {
      return {
        id: 'feet',
        name: 'Lower Extremities & Pedal Microcirculation',
        trigger: `Dependent Inferior Quadrant Capillary Stasis (${inferiorTotal} inferior lesions)`,
        rationale: 'Lower retinal hemisphere hydrostatic pressure fluctuations physiologically mirror hydrostatic venous strain in pedal microvessels.',
        riskLevel: 'Moderate Risk',
      };
    }

    if (diagnosedGrade === 1 || (darkSpotsTotal <= 8 && exudatesCount < 3)) {
      return {
        id: 'nerves',
        name: 'Peripheral Nervous System (Nerves)',
        trigger: `Early Focal Pericyte Loss (${darkSpotsTotal} microaneurysms, fovea preserved)`,
        rationale: 'Earliest focal retinal pericyte dropout reflects initial aldose reductase pathway hyperactivity, correlating with distal polyneuropathy.',
        riskLevel: 'Moderate Risk',
      };
    }

    return {
      id: 'blood_vessels',
      name: 'Systemic Endothelium (Blood Vessels)',
      trigger: `Multi-Quadrant Microaneurysm Spread (${darkSpotsTotal} total lesions)`,
      rationale: 'Multi-quadrant microvascular distribution demonstrates generalized endothelial nitric oxide depletion and capillary hyperpermeability.',
      riskLevel: 'Moderate Risk',
    };
  }, [state.result, exudatesCount, darkSpotsTotal, hemorrhagesCount, diagnosedGrade]);

  // ── 2. Enriched Organs with Patient Risk Calculations ───────────────────
  const assessedOrgans = useMemo(() => {
    return ANATOMICAL_ORGANS.map((organ) => {
      const assessment = hasPatientData && organ.evaluateRisk ? organ.evaluateRisk(state.result) : null;
      const isTarget = nextOrgan.id === organ.id;
      return {
        ...organ,
        assessment,
        riskLevel: isTarget
          ? nextOrgan.riskLevel
          : assessment?.riskCategory || assessment?.riskLevel || 'Preserved',
        isPrimaryTarget: isTarget,
      };
    });
  }, [hasPatientData, state.result, nextOrgan]);

  // ── 3. State Management ────────────────────────────────────────────────
  const [selectedOrganId, setSelectedOrganId] = useState(() => (hasPatientData && nextOrgan.id ? nextOrgan.id : 'heart'));
  const [selectedSystemId, setSelectedSystemId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredOrganId, setHoveredOrganId] = useState(null);
  const [renderMode, setRenderMode] = useState('clinical'); // 'clinical' | 'hologram' | 'xray'
  const [viewPreset, setViewPreset] = useState('front');
  const [autoRotate, setAutoRotate] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [mobileTab, setMobileTab] = useState('model'); // 'model' | 'systems' | 'dossier'

  // Initialize Layer States from constants
  const [layerStates, setLayerStates] = useState(() => {
    const initial = {};
    ANATOMICAL_LAYERS.forEach((layer) => {
      initial[layer.id] = { visible: layer.defaultVisible, opacity: layer.defaultOpacity };
    });
    return initial;
  });

  const handleToggleLayer = useCallback((layerId, visible) => {
    setLayerStates((prev) => ({
      ...prev,
      [layerId]: { ...prev[layerId], visible },
    }));
  }, []);

  const handleChangeLayerOpacity = useCallback((layerId, opacity) => {
    setLayerStates((prev) => ({
      ...prev,
      [layerId]: { ...prev[layerId], opacity },
    }));
  }, []);

  // Compute Active Highlighted Organs (selected organ + any system filter)
  const highlightedOrganIds = useMemo(() => {
    const list = [selectedOrganId];
    if (selectedSystemId !== 'all') {
      assessedOrgans.forEach((o) => {
        if (o.systemId === selectedSystemId && !list.includes(o.id)) {
          list.push(o.id);
        }
      });
    }
    return list;
  }, [selectedOrganId, selectedSystemId, assessedOrgans]);

  const selectedOrgan = assessedOrgans.find((o) => o.id === selectedOrganId) || assessedOrgans[0];

  const handleResetCamera = useCallback(() => {
    setViewPreset('front');
    setAutoRotate(false);
  }, []);

  const handleSelectOrgan = useCallback((organId) => {
    setSelectedOrganId(organId);
    if (window.innerWidth <= 900) {
      setMobileTab('dossier');
    }
  }, []);

  const handleNavigateToSpecialist = useCallback(() => {
    navigate('/specialist');
  }, []);

  return (
    <div className="anatomy-explorer-root">
      {/* ── 1. Top Clinical Navigation Header ── */}
      <header className="anatomy-header">
        <div className="anatomy-header-left">
          <button
            className="anatomy-back-link"
            onClick={() => navigate(hasPatientData ? '/result' : '/')}
            title="Return to Retinal Diagnostic Report"
          >
            <ArrowLeft size={14} />
            <span>{hasPatientData ? 'Retinal Report' : 'Back'}</span>
          </button>

          <div className="anatomy-header-title-block">
            <h1 className="anatomy-header-title">
              <Activity size={17} style={{ color: 'var(--anat-cyan)' }} />
              <span>RetinaFormer 3D Body Anatomy</span>
            </h1>
            <span className="anatomy-header-badge">Clinical Grade</span>
          </div>
        </div>

        {/* Center: Linked Retinal Scan Status */}
        <div className="anatomy-header-center">
          <div className="patient-linkage-pill">
            <span className="patient-pulse-dot" />
            <span className="patient-linkage-meta">
              {hasPatientData ? (
                <>
                  Linked Scan: <strong>{patientGradeLabel}</strong> (Grade {diagnosedGrade})
                </>
              ) : (
                'Interactive Anatomical Reference Mode'
              )}
            </span>
          </div>
        </div>

        {/* Right: Quick Action Links */}
        <div className="anatomy-header-right">
          {hasPatientData && (
            <button
              className="anatomy-action-btn-header secondary"
              onClick={() => navigate('/result')}
              title="Inspect fundus landmarks and lesion maps"
            >
              <Eye size={14} />
              <span>View Retinal Findings</span>
            </button>
          )}

          <button
            className="anatomy-action-btn-header primary"
            onClick={handleNavigateToSpecialist}
            title="Consult certified retinal ophthalmologists and organ specialists"
          >
            <Stethoscope size={14} />
            <span>Find Specialists</span>
          </button>
        </div>
      </header>

      {/* ── Mobile View Tabs (<900px) ── */}
      <div className="mobile-view-tabs">
        <button
          className={`mobile-tab-btn ${mobileTab === 'systems' ? 'active' : ''}`}
          onClick={() => setMobileTab('systems')}
        >
          <Layers size={13} style={{ display: 'inline', marginRight: 4 }} />
          Systems & Layers
        </button>
        <button
          className={`mobile-tab-btn ${mobileTab === 'model' ? 'active' : ''}`}
          onClick={() => setMobileTab('model')}
        >
          <Box size={13} style={{ display: 'inline', marginRight: 4 }} />
          3D Human Model
        </button>
        <button
          className={`mobile-tab-btn ${mobileTab === 'dossier' ? 'active' : ''}`}
          onClick={() => setMobileTab('dossier')}
        >
          <FileText size={13} style={{ display: 'inline', marginRight: 4 }} />
          Clinical Dossier
        </button>
      </div>

      {/* ── 2. Main Workspace Layout (3-Column Desktop Grid) ── */}
      <main className="anatomy-workspace">
        {/* LEFT COLUMN: System Categories, Layer Toggles, Search & Organ List */}
        <div className={`anatomy-nav-sidebar ${mobileTab === 'systems' ? 'mobile-active' : ''}`}>
          <BodySystemNavigation
            selectedSystemId={selectedSystemId}
            onSelectSystem={setSelectedSystemId}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            organs={assessedOrgans}
            selectedOrganId={selectedOrganId}
            onSelectOrgan={handleSelectOrgan}
            layerStates={layerStates}
            onToggleLayer={handleToggleLayer}
            onChangeLayerOpacity={handleChangeLayerOpacity}
            nextOrganId={nextOrgan.id}
          />
        </div>

        {/* CENTER COLUMN: Dominant 3D Human Anatomy Viewer (Centerpiece) */}
        <section className="anatomy-viewport-center">
          {/* Top Floating Controls: Shading Mode, Camera View Presets, Labels */}
          <AnatomyControls
            viewPreset={viewPreset}
            onSelectViewPreset={setViewPreset}
            renderMode={renderMode}
            onSelectRenderMode={setRenderMode}
            autoRotate={autoRotate}
            onToggleAutoRotate={() => setAutoRotate(!autoRotate)}
            onResetCamera={handleResetCamera}
            showLabels={showLabels}
            onToggleLabels={() => setShowLabels(!showLabels)}
          />

          {/* Complete 3D Human Anatomy Canvas */}
          <AnatomyModel3D
            organs={assessedOrgans}
            selectedOrganId={selectedOrganId}
            highlightedOrganIds={highlightedOrganIds}
            hoveredOrganId={hoveredOrganId}
            onSelectOrgan={handleSelectOrgan}
            onHoverOrgan={setHoveredOrganId}
            layerStates={layerStates}
            renderMode={renderMode}
            autoRotate={autoRotate}
            viewPreset={viewPreset}
            showLabels={showLabels}
          />

          {/* Bottom Bar: Clinical Risk Status Legend & Medical Linkage */}
          <AnatomicalLegend
            hasPatientData={hasPatientData}
            diagnosedGrade={diagnosedGrade}
            patientGradeLabel={patientGradeLabel}
          />
        </section>

        {/* RIGHT COLUMN: Selected Organ Clinical Dossier & Pathophysiology */}
        <div className={`anatomy-dossier-panel ${mobileTab === 'dossier' ? 'mobile-active' : ''}`}>
          <OrganInformationPanel
            organ={selectedOrgan}
            hasPatientData={hasPatientData}
            diagnosedGrade={diagnosedGrade}
            nextOrganId={nextOrgan.id}
            onNavigateToSpecialist={handleNavigateToSpecialist}
          />
        </div>
      </main>
    </div>
  );
}
