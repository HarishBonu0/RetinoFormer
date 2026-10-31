import React, { useState } from 'react';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useAppState } from '../context/AppStateContext';
import { navigate } from '../router';
import { analyzeImage } from '../services/api';
import { validateFundusImage } from '../utils/imageValidator';
import UploadZone from '../components/UploadZone';
import AnalysisProgress from '../components/AnalysisProgress';
import useScrollReveal from '../hooks/useScrollReveal';
import './AnalyzePage.css';

export default function AnalyzePage() {
  const { t } = useLanguage();
  const { setUploadedImage, analysisSuccess } = useAppState();
  const reveal = useScrollReveal();
  
  const [image, setImage] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState(null);

  const handleImageSelect = (imgData) => {
    setImage(imgData);
    setError(null);
  };

  const startAnalysis = async () => {
    if (!image) return;
    
    // Strict pre-flight validation check
    const val = await validateFundusImage(image.file);
    if (!val.isValid) {
      setError(val.message);
      return;
    }

    setAnalyzing(true);
    setStep(0);
    setError(null);
    
    let stepInterval = null;
    try {
      stepInterval = setInterval(() => {
        setStep(s => Math.min(s + 1, 2));
      }, 700);
      
      const result = await analyzeImage(image.file, (s) => setStep(Math.min(s, 3)));
      
      if (stepInterval) clearInterval(stepInterval);
      setStep(3); // Stage 4 / Final complete (100%)
      
      // Save to global state
      setUploadedImage(image);
      analysisSuccess(result);
      
      // Short delay for final 100% animation before navigating
      setTimeout(() => {
        navigate('/result');
      }, 600);
      
    } catch (err) {
      if (stepInterval) clearInterval(stepInterval);
      console.error('Analysis error:', err);
      setError(err.message || t('errors.network'));
      setAnalyzing(false);
    }
  };

  return (
    <div className="analyze-page page-content container container-narrow">
      <div className="analyze-header reveal" ref={reveal}>
        <button className="btn btn-ghost btn-sm back-btn" onClick={() => navigate('/')}>
          <ArrowLeft size={16} /> {t('nav.home')}
        </button>
        <h1 className="text-h2 analyze-title">{t('analyze.title')}</h1>
        <p className="text-body analyze-subtitle">{t('analyze.subtitle')}</p>
      </div>

      {/* Google Vision AI Pipeline Indicator */}
      <div className="card mb-4 p-4" style={{ background: 'var(--glass-bg)', backdropFilter: 'blur(10px)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xl)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#3B82F6', boxShadow: '0 0 10px #3B82F6' }} />
            <div>
              <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)', display: 'block' }}>Google Vision AI Diagnostic Pipeline</span>
              <span className="text-xs text-muted">Multi-spectral fundus biomarker quantification & explainable diagnostic AI</span>
            </div>
          </div>
          <span className="badge" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3B82F6', border: '1px solid rgba(59, 130, 246, 0.25)', fontSize: '11px', fontWeight: 600 }}>Active Medical Vision</span>
        </div>
      </div>

      <div className="analyze-card card card-elevated reveal reveal-delay-1" ref={reveal}>
        {analyzing ? (
          <AnalysisProgress currentStep={step} image={image} />
        ) : !image ? (
          <UploadZone onImageSelect={handleImageSelect} />
        ) : (
          <div className="preview-container animate-fade-in">
            <div className="preview-image-wrapper">
              <img src={image.dataUrl} alt="Retinal scan preview" className="preview-image" />
              <div className="preview-overlay">
                <button 
                  className="btn btn-secondary btn-sm" 
                  onClick={() => setImage(null)}
                >
                  {t('analyze.upload_new')}
                </button>
              </div>
            </div>
            
            <div className="preview-actions">
              {error && (
                <div className="alert alert-error" style={{ marginBottom: 'var(--space-4)' }}>
                  <AlertCircle className="alert-icon" />
                  <span>{error}</span>
                </div>
              )}
              <button 
                className="btn btn-primary btn-lg" 
                style={{ width: '100%' }}
                onClick={startAnalysis}
              >
                {t('analyze.start_analysis')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
