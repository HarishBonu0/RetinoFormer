import React from 'react';
import {
  Shield,
  Activity,
  AlertTriangle,
  CheckCircle2,
  Stethoscope,
  Info,
  ArrowRight,
  TrendingUp,
  FileCheck2
} from 'lucide-react';

export default function OrganInformationPanel({
  organ,
  hasPatientData,
  diagnosedGrade,
  nextOrganId,
  onNavigateToSpecialist,
}) {
  if (!organ) {
    return (
      <div className="anatomy-dossier-panel p-6 text-center text-muted">
        <Info size={28} className="mb-2 mx-auto text-accent-primary" />
        <p className="text-sm">Select any organ or anatomical marker on the 3D body to inspect its clinical profile.</p>
      </div>
    );
  }

  const isNextRisk = nextOrganId === organ.id;
  const assessment = organ.assessment || {};
  const probPercent = assessment.calibratedProbability ? Math.round(assessment.calibratedProbability * 100) : null;

  return (
    <div className="anatomy-dossier-panel">
      {/* ── Organ Header ── */}
      <div className="anatomy-dossier-header" style={{ borderBottomColor: `${organ.color}35` }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <div className="anatomy-dossier-latin">{organ.latinName}</div>
            <h2 className="anatomy-dossier-title" style={{ color: 'var(--text-primary)' }}>
              {organ.name}
            </h2>
            <div className="anatomy-dossier-system-tag">
              <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: organ.color }} />
              <span>{organ.systemId.toUpperCase()} AXIS</span>
            </div>
          </div>

          <div
            className="anatomy-dossier-icon-box"
            style={{
              backgroundColor: `${organ.color}20`,
              color: organ.color,
              borderColor: `${organ.color}45`,
              boxShadow: `0 0 16px ${organ.color}30`,
            }}
          >
            <Activity size={24} />
          </div>
        </div>

        {/* ── Systemic Risk Assessment Card ── */}
        <div
          className="anatomy-risk-card mt-3"
          style={{
            borderColor: `${organ.color}40`,
            background: `linear-gradient(135deg, ${organ.color}14 0%, var(--surface-bg) 100%)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: organ.color, display: 'flex', alignItems: 'center', gap: '5px' }}>
              <TrendingUp size={13} />
              {hasPatientData ? 'Patient Calibrated Risk' : 'Epidemiological Risk Model'}
            </span>
            <span
              className="badge"
              style={{
                backgroundColor: `${organ.color}25`,
                color: organ.color,
                border: `1px solid ${organ.color}50`,
                fontSize: '11px',
                fontWeight: 700,
              }}
            >
              {assessment.riskCategory || organ.riskLevel || 'Moderate Risk'}
            </span>
          </div>

          {probPercent !== null && (
            <div className="anatomy-risk-metric">
              <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>
                {probPercent}%
              </div>
              <div className="text-xs text-muted" style={{ lineHeight: 1.2 }}>
                Estimated microvascular correlation probability based on fundus biomarkers
              </div>
            </div>
          )}

          {assessment.status && (
            <div className="anatomy-risk-status-pill mt-2">
              <CheckCircle2 size={12} style={{ color: organ.color, flexShrink: 0 }} />
              <span>{assessment.status}</span>
            </div>
          )}

          {isNextRisk && (
            <div className="anatomy-next-vulnerable-notice mt-2">
              <AlertTriangle size={13} className="text-warning flex-shrink-0" />
              <span><strong>Primary Cascade Target:</strong> Your scan features indicate this body system is currently experiencing the greatest secondary microcirculatory stress.</span>
            </div>
          )}
        </div>
      </div>

      {/* ── Dossier Content Body ── */}
      <div className="anatomy-dossier-body">
        {/* 1. Anatomical Function */}
        <div className="anatomy-dossier-section">
          <h4 className="anatomy-section-heading">Physiological Function & Anatomy</h4>
          <p className="anatomy-section-text">{organ.functionSummary}</p>
        </div>

        {/* 2. Associated Retinal Findings */}
        <div className="anatomy-dossier-section">
          <h4 className="anatomy-section-heading">Associated Retinal Biomarkers</h4>
          <div className="anatomy-biomarker-chips">
            {organ.associatedRetinalBiomarkers.map((bio, idx) => (
              <span key={idx} className="anatomy-biomarker-chip">
                {bio}
              </span>
            ))}
          </div>
        </div>

        {/* 3. Pathophysiological Pathway */}
        <div className="anatomy-dossier-section">
          <h4 className="anatomy-section-heading" style={{ color: organ.color }}>
            Pathophysiological Linkage
          </h4>
          <p className="anatomy-section-text">{organ.clinicalPathway}</p>
        </div>

        {/* 4. Recommended Clinical Verification Tests */}
        <div className="anatomy-dossier-section">
          <h4 className="anatomy-section-heading" style={{ color: '#10B981', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <FileCheck2 size={14} />
            <span>Recommended Clinical Verification</span>
          </h4>
          <ul className="anatomy-verification-list">
            {organ.recommendedVerification.map((test, idx) => (
              <li key={idx} className="anatomy-verification-item">
                <CheckCircle2 size={13} style={{ color: '#10B981', flexShrink: 0, marginTop: '2px' }} />
                <span>{test}</span>
              </li>
            ))}
          </ul>
          {organ.targetLevels && (
            <div className="anatomy-target-levels mt-2">
              <strong>Target Benchmarks:</strong> {organ.targetLevels}
            </div>
          )}
        </div>

        {/* Action: Consult Retinal / Specialty Care */}
        <button
          className="btn btn-primary btn-sm mt-3 w-full"
          onClick={onNavigateToSpecialist}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '10px' }}
        >
          <Stethoscope size={15} />
          <span>Find Retinal & Specialty Care Centers</span>
          <ArrowRight size={14} />
        </button>

        {/* 5. Medical Disclaimer */}
        <div className="anatomy-medical-disclaimer mt-4">
          <Shield size={14} className="flex-shrink-0 text-muted" />
          <span>
            <strong>Educational & Decision-Support Model:</strong> The 3D body visualization illustrates evidence-supported statistical associations derived from fundus microvasculature. It does not replace clinical evaluation or constitute a physical direct diagnostic imaging scan of internal organs.
          </span>
        </div>
      </div>
    </div>
  );
}

