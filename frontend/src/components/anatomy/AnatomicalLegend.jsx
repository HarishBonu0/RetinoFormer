import React from 'react';
import { Shield, Sparkles } from 'lucide-react';

export default function AnatomicalLegend({ hasPatientData, diagnosedGrade, patientGradeLabel }) {
  return (
    <div className="anatomy-bottom-legend">
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#94A3B8', fontWeight: 600 }}>
          <Sparkles size={13} style={{ color: 'var(--accent-primary)' }} />
          <span>Risk Status Legend:</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <div className="anatomy-legend-item">
            <span className="anatomy-legend-bullet" style={{ backgroundColor: '#10B981' }} />
            <span>Low / Preserved</span>
          </div>
          <div className="anatomy-legend-item">
            <span className="anatomy-legend-bullet" style={{ backgroundColor: '#F59E0B' }} />
            <span>Moderate Risk</span>
          </div>
          <div className="anatomy-legend-item">
            <span className="anatomy-legend-bullet" style={{ backgroundColor: '#EA580C' }} />
            <span>High Risk</span>
          </div>
          <div className="anatomy-legend-item">
            <span className="anatomy-legend-bullet" style={{ backgroundColor: '#EF4444' }} />
            <span>Critical / Urgent</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#64748B' }}>
        <Shield size={12} />
        <span>
          {hasPatientData
            ? `Linked Scan: ${patientGradeLabel} (ICDR Grade ${diagnosedGrade})`
            : 'Clinical Anatomy Reference & Educational Mode'}
        </span>
      </div>
    </div>
  );
}

