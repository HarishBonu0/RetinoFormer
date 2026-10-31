import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar,
  Clock,
  Eye,
  Activity,
  AlertTriangle,
  CheckCircle,
  FileText,
  ArrowRight,
  Filter,
  Loader2,
  TrendingUp,
  ShieldCheck,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { fetchUserScans } from '../services/supabase';
import { navigate, Link } from '../router';

export default function HistoryPage() {
  const { user, isLoggedIn, openLogin, openSignUp, profile } = useAuth();
  const { t } = useLanguage();

  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [eyeFilter, setEyeFilter] = useState('ALL'); // 'ALL' | 'OD' | 'OS'
  const [selectedScan, setSelectedScan] = useState(null);

  const loadScans = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchUserScans(user.id, eyeFilter === 'ALL' ? null : eyeFilter);
      setScans(data);
      if (data.length > 0) setSelectedScan(data[0]);
    } catch (err) {
      console.error('Failed to load scan records:', err);
    } finally {
      setLoading(false);
    }
  }, [user, eyeFilter]);

  useEffect(() => {
    loadScans();
  }, [loadScans]);

  const GRADE_COLORS = {
    0: { text: '#10B981', bg: 'rgba(16, 185, 129, 0.12)', border: 'rgba(16, 185, 129, 0.3)' },
    1: { text: '#38BDF8', bg: 'rgba(56, 189, 248, 0.12)', border: 'rgba(56, 189, 248, 0.3)' },
    2: { text: '#F59E0B', bg: 'rgba(245, 158, 11, 0.12)', border: 'rgba(245, 158, 11, 0.3)' },
    3: { text: '#F97316', bg: 'rgba(249, 115, 22, 0.12)', border: 'rgba(249, 115, 22, 0.3)' },
    4: { text: '#EF4444', bg: 'rgba(239, 68, 68, 0.12)', border: 'rgba(239, 68, 68, 0.3)' },
  };

  // Not logged in empty state
  if (!isLoggedIn) {
    return (
      <div className="container" style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 16px' }}>
        <div
          style={{
            maxWidth: '520px',
            width: '100%',
            background: 'var(--glass-bg, rgba(15, 23, 42, 0.85))',
            border: '1px solid var(--glass-border, rgba(255, 255, 255, 0.1))',
            borderRadius: '24px',
            padding: '40px 32px',
            textAlign: 'center',
            boxShadow: '0 20px 48px rgba(0,0,0,0.3)',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, var(--accent-primary, #06D6A0), #0284C7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px',
              color: 'white',
            }}
          >
            <ShieldCheck size={28} />
          </div>
          <h2 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '8px' }}>
            Patient Longitudinal History
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.5, marginBottom: '24px' }}>
            Sign in to securely access your chronological retinal scan history, track diabetic microvascular changes, and compare Left vs Right eye findings over time.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={openLogin}>
              Sign In
            </button>
            <button className="btn btn-secondary" onClick={openSignUp}>
              Create Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  const latestScan = scans[0];

  return (
    <div className="container page-section" style={{ padding: '32px 16px', minHeight: '85vh' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '28px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <h1 className="text-h2" style={{ margin: 0 }}>
              Retinal Scan History
            </h1>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--accent-primary)',
                background: 'rgba(6, 214, 160, 0.12)',
                padding: '2px 8px',
                borderRadius: '12px',
                border: '1px solid rgba(6, 214, 160, 0.3)',
              }}
            >
              Patient ID: {user.email?.split('@')[0]}
            </span>
          </div>
          <p className="text-caption">
            Chronological records of fundus photography, dark spot counts, and microvascular progression.
          </p>
        </div>

        <button
          className="btn btn-primary btn-sm"
          onClick={() => navigate('/analyze')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <Activity size={15} />
          <span>New Retinal Scan</span>
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '16px',
          marginBottom: '28px',
        }}
      >
        <div style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', borderRadius: '16px', padding: '18px' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Total Scans Recorded</div>
          <div style={{ fontSize: '28px', fontWeight: 800, marginTop: '4px', color: 'var(--text-primary)' }}>{scans.length}</div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>OD (Right): {scans.filter(s => s.eye_side === 'OD').length} • OS (Left): {scans.filter(s => s.eye_side === 'OS').length}</div>
        </div>

        <div style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', borderRadius: '16px', padding: '18px' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Latest Diagnosis</div>
          <div style={{ fontSize: '20px', fontWeight: 700, marginTop: '4px', color: latestScan ? (GRADE_COLORS[latestScan.predicted_grade]?.text || 'white') : 'var(--text-muted)' }}>
            {latestScan ? `Grade ${latestScan.predicted_grade}: ${latestScan.grade_label}` : 'No Scans Yet'}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {latestScan ? `Recorded on ${new Date(latestScan.created_at).toLocaleDateString()}` : 'Upload first scan on Analyze page'}
          </div>
        </div>

        <div style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', borderRadius: '16px', padding: '18px' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Next Organ Monitored</div>
          <div style={{ fontSize: '20px', fontWeight: 700, marginTop: '4px', color: 'var(--accent-primary)' }}>
            {latestScan?.next_organ_at_risk || 'Kidneys & Nerves'}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {latestScan?.macular_threat || 'FAZ Preserved'}
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', alignItems: 'center' }}>
        <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Filter size={13} /> Filter Eye:
        </span>
        {[
          { key: 'ALL', label: 'All Eyes' },
          { key: 'OD', label: 'Right Eye (OD)' },
          { key: 'OS', label: 'Left Eye (OS)' },
        ].map(filter => (
          <button
            key={filter.key}
            onClick={() => setEyeFilter(filter.key)}
            className={`btn btn-sm ${eyeFilter === filter.key ? 'btn-primary' : 'btn-ghost'}`}
            style={{ fontSize: '12px', padding: '4px 12px', height: 'auto' }}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Main Content Area: Scan Timeline & Detail Inspection */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0' }}>
          <Loader2 className="spinner" size={32} style={{ color: 'var(--accent-primary)', margin: '0 auto 12px' }} />
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Loading patient scans from database...</p>
        </div>
      ) : scans.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '48px 24px',
            background: 'var(--glass-bg)',
            border: '1px solid var(--glass-border)',
            borderRadius: '20px',
          }}
        >
          <Eye size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px' }}>No Saved Scans Found</h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '420px', margin: '0 auto 18px' }}>
            When you complete a retinal analysis on the Analyze page, click <strong>"Save to My Medical Records"</strong> on the Result page to archive it here.
          </p>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/analyze')}>
            Analyze Fundus Scan
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) minmax(360px, 1.2fr)', gap: '20px' }}>
          {/* Left Column: Timeline List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {scans.map((scan) => {
              const isSelected = selectedScan?.id === scan.id;
              const colorInfo = GRADE_COLORS[scan.predicted_grade] || GRADE_COLORS[0];

              return (
                <div
                  key={scan.id}
                  onClick={() => setSelectedScan(scan)}
                  style={{
                    padding: '16px',
                    borderRadius: '16px',
                    background: isSelected ? 'var(--glass-bg-heavy)' : 'var(--glass-bg)',
                    border: isSelected ? `2px solid var(--accent-primary)` : `1px solid var(--glass-border)`,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    boxShadow: isSelected ? '0 8px 24px rgba(6, 214, 160, 0.15)' : 'none',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '8px',
                          background: scan.eye_side === 'OD' ? 'rgba(56, 189, 248, 0.15)' : 'rgba(168, 85, 247, 0.15)',
                          color: scan.eye_side === 'OD' ? '#38BDF8' : '#C084FC',
                          border: `1px solid ${scan.eye_side === 'OD' ? 'rgba(56, 189, 248, 0.3)' : 'rgba(168, 85, 247, 0.3)'}`,
                        }}
                      >
                        {scan.eye_side === 'OD' ? 'Right Eye (OD)' : 'Left Eye (OS)'}
                      </span>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {new Date(scan.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: colorInfo.text,
                        background: colorInfo.bg,
                        padding: '2px 8px',
                        borderRadius: '12px',
                        border: `1px solid ${colorInfo.border}`,
                      }}
                    >
                      Grade {scan.predicted_grade}
                    </span>
                  </div>

                  <h4 style={{ fontSize: '14px', fontWeight: 700, margin: '0 0 6px', color: 'var(--text-primary)' }}>
                    {scan.grade_label}
                  </h4>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '11px', color: 'var(--text-secondary)' }}>
                    <span>🔴 {scan.dark_spots_total || 0} Dark Spots</span>
                    <span>•</span>
                    <span>🟡 {scan.exudates_count || 0} Exudates</span>
                    <span>•</span>
                    <span>Target: <strong>{scan.next_organ_at_risk || 'Kidneys'}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Selected Scan Comprehensive Dossier */}
          {selectedScan && (
            <div
              style={{
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                borderRadius: '20px',
                padding: '24px',
                height: 'fit-content',
                position: 'sticky',
                top: '90px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      color: 'var(--accent-primary)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                    }}
                  >
                    Clinical Record Detail
                  </span>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, margin: '2px 0 0' }}>
                    {selectedScan.grade_label} ({selectedScan.eye_side === 'OD' ? 'Right Eye' : 'Left Eye'})
                  </h3>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    Captured on {new Date(selectedScan.created_at).toLocaleString()}
                  </div>
                </div>

                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 800,
                    padding: '4px 12px',
                    borderRadius: '12px',
                    background: (GRADE_COLORS[selectedScan.predicted_grade] || GRADE_COLORS[0]).bg,
                    color: (GRADE_COLORS[selectedScan.predicted_grade] || GRADE_COLORS[0]).text,
                    border: `1px solid ${(GRADE_COLORS[selectedScan.predicted_grade] || GRADE_COLORS[0]).border}`,
                  }}
                >
                  Grade {selectedScan.predicted_grade}
                </span>
              </div>

              {/* Biomarkers Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '8px',
                  background: 'rgba(0,0,0,0.2)',
                  borderRadius: '12px',
                  padding: '12px',
                  marginBottom: '16px',
                  textAlign: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Dark Spots</div>
                  <div style={{ fontSize: '16px', fontWeight: 700, color: '#EF4444' }}>{selectedScan.dark_spots_total || 0}</div>
                </div>
                <div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Hard Exudates</div>
                  <div style={{ fontSize: '16px', fontWeight: 700, color: '#F59E0B' }}>{selectedScan.exudates_count || 0}</div>
                </div>
                <div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Next Organ</div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent-primary)', marginTop: '3px' }}>{selectedScan.next_organ_at_risk || 'Kidneys'}</div>
                </div>
              </div>

              {/* Images Preview if available */}
              {(selectedScan.original_image_url || selectedScan.heatmap_image_url || selectedScan.lesion_overlay_url) && (
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>Diagnostic Imagery</div>
                  <div style={{ display: 'flex', gap: '8px', height: '140px' }}>
                    {selectedScan.original_image_url && (
                      <img
                        src={selectedScan.original_image_url}
                        alt="Raw fundus photography"
                        style={{ flex: 1, borderRadius: '8px', objectFit: 'contain', background: '#000' }}
                      />
                    )}
                    {selectedScan.lesion_overlay_url && (
                      <img
                        src={selectedScan.lesion_overlay_url}
                        alt="Annotated lesions"
                        style={{ flex: 1, borderRadius: '8px', objectFit: 'contain', background: '#000' }}
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Clinical Narrative */}
              {selectedScan.clinical_explanation && (
                <div
                  style={{
                    padding: '12px',
                    borderRadius: '10px',
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '12px',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.5,
                    marginBottom: '16px',
                  }}
                >
                  {selectedScan.clinical_explanation}
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => navigate('/body-explorer')}
                >
                  3D Organ Cascade
                </button>
                <button
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => navigate('/specialist')}
                >
                  Find Specialists
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

