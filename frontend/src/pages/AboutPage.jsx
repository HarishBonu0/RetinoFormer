import React from 'react';
import { Eye, Shield, Brain, ArrowRight, Zap, Target, BarChart, Server } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import useScrollReveal from '../hooks/useScrollReveal';
import { navigate } from '../router';

export default function AboutPage() {
  const { t } = useLanguage();
  const reveal = useScrollReveal();

  const pipelineSteps = [
    { icon: Eye, title: 'Fundus Image Capture', desc: 'High-resolution retinal image is captured and uploaded to the platform.' },
    { icon: Server, title: 'Preprocessing', desc: 'Image is standardized, normalized, and enhanced to highlight retinal structures.' },
    { icon: Brain, title: 'Feature Extraction', desc: 'Vision Transformers (ViT) analyze both global context and local fine-grained details.' },
    { icon: Target, title: 'Classification', desc: 'The model predicts the severity grade on the 5-point international clinical scale.' },
    { icon: Zap, title: 'Explainability', desc: 'Grad-CAM generates a heatmap overlay highlighting the regions that influenced the decision.' }
  ];

  return (
    <div className="page-content">
      {/* Hero */}
      <section className="page-section" style={{ position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '-20%', right: '-10%', width: '600px', height: '600px', background: 'radial-gradient(circle, var(--accent-primary-glow), transparent 70%)', filter: 'blur(80px)', zIndex: 0 }} />
        
        <div className="container container-narrow" style={{ position: 'relative', zIndex: 1 }}>
          <div className="section-header reveal" ref={reveal}>
            <span className="text-overline">{t('nav.about')}</span>
            <h1 className="text-h1 mt-2 mb-4">AI-Assisted<br /><span className="text-gradient">Healthcare Platform</span></h1>
            <p className="text-body text-lg max-w-600 mx-auto">
              RetinaFormer bridges the gap between advanced artificial intelligence and clinical ophthalmology, providing accessible, explainable diabetic retinopathy screening.
            </p>
          </div>
        </div>

        <div className="container container-wide" style={{ position: 'relative', zIndex: 1, marginTop: 'var(--space-12)' }}>
          <div className="reveal" ref={reveal}>
            <div style={{ 
              background: '#ffffff', 
              padding: 'var(--space-4)', 
              borderRadius: 'var(--radius-xl)', 
              boxShadow: 'var(--shadow-glow-md)', 
              border: '1px solid var(--border-light)' 
            }}>
              <img 
                src="/assets/methodology.png" 
                alt="Inside RetinaFormer Methodology" 
                style={{ 
                  width: '100%', 
                  height: 'auto', 
                  borderRadius: 'var(--radius-md)',
                  display: 'block',
                  imageRendering: 'high-quality'
                }} 
              />
            </div>
          </div>
        </div>
      </section>

      {/* Pipeline */}
      <section className="page-section" style={{ background: 'var(--surface-elevated)' }}>
        <div className="container">
          <div className="text-center mb-12 reveal" ref={reveal}>
            <h2 className="text-h2 mb-4">How RetinaFormer Works</h2>
            <p className="text-body max-w-600 mx-auto">Our pipeline utilizes state-of-the-art Vision Transformers to achieve expert-level accuracy.</p>
          </div>

          <div className="pipeline-grid">
            {pipelineSteps.map((step, i) => (
              <div key={i} className="card card-hover pipeline-card reveal" ref={reveal}>
                <div className="pipeline-num">0{i + 1}</div>
                <div className="pipeline-icon">
                  <step.icon size={24} />
                </div>
                <h3 className="text-h4 mb-2">{step.title}</h3>
                <p className="text-body text-sm">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tech Spec */}
      <section className="page-section">
        <div className="container container-narrow reveal" ref={reveal}>
          <div className="card card-elevated" style={{ padding: 'var(--space-10)' }}>
            <h2 className="text-h2 mb-6">Technical Architecture</h2>
            
            <div className="tech-stats mb-8">
              <div className="tech-stat">
                <div className="ts-val">ViT</div>
                <div className="ts-lbl">Architecture</div>
              </div>
              <div className="tech-stat">
                <div className="ts-val text-accent-primary">92%</div>
                <div className="ts-lbl">Accuracy</div>
              </div>
              <div className="tech-stat">
                <div className="ts-val">Grad-CAM</div>
                <div className="ts-lbl">Explainability</div>
              </div>
            </div>

            <p className="text-body mb-6">
              The platform is built on a custom Vision Transformer architecture fine-tuned specifically for ophthalmic imagery. Unlike traditional CNNs, transformers capture long-range dependencies across the entire retina, allowing the model to correlate distant microaneurysms and hemorrhages with a high degree of precision.
            </p>

            <h3 className="text-h4 mb-4 mt-6">Data Privacy & Security</h3>
            <p className="text-body mb-8">
              All retinal scans are processed securely and anonymously. Our platform adheres to strict data minimization principles, ensuring that images are never stored permanently unless explicitly authorized for research purposes. The Gemini Vision API integration ensures that state-of-the-art Explainable AI (XAI) analysis is generated dynamically without compromising patient confidentiality or violating HIPAA guidelines.
            </p>

            <div className="disclaimer mt-8">
              <Shield size={16} className="disclaimer-icon" />
              <span>This platform is intended for educational and research purposes. It is not a substitute for professional medical diagnosis.</span>
            </div>
          </div>
        </div>
      </section>

      <style>{`
        .pipeline-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: var(--space-6);
        }
        .pipeline-card {
          position: relative;
          padding: var(--space-8) var(--space-6) var(--space-6);
          overflow: hidden;
        }
        .pipeline-num {
          position: absolute;
          top: var(--space-2);
          right: var(--space-4);
          font-size: 64px;
          font-weight: var(--weight-bold);
          color: rgba(0,0,0,0.03);
          pointer-events: none;
        }
        .pipeline-icon {
          width: 48px;
          height: 48px;
          border-radius: var(--radius-md);
          background: var(--accent-primary-subtle);
          color: var(--accent-primary);
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: var(--space-4);
        }
        
        .tech-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: var(--space-4);
          padding: var(--space-6);
          background: var(--surface-bg);
          border-radius: var(--radius-xl);
          border: 1px solid var(--border-light);
        }
        .tech-stat {
          text-align: center;
        }
        .ts-val {
          font-size: var(--text-3xl);
          font-weight: var(--weight-bold);
          color: var(--text-primary);
          margin-bottom: var(--space-1);
        }
        .ts-lbl {
          font-size: var(--text-xs);
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: var(--tracking-wider);
        }

        .mb-2 { margin-bottom: var(--space-2); }
        .mb-4 { margin-bottom: var(--space-4); }
        .mb-6 { margin-bottom: var(--space-6); }
        .mb-8 { margin-bottom: var(--space-8); }
        .mb-12 { margin-bottom: var(--space-12); }
        .mt-2 { margin-top: var(--space-2); }
        .text-center { text-align: center; }
        .max-w-600 { max-width: 600px; }
        .mx-auto { margin-left: auto; margin-right: auto; }
        .text-lg { font-size: var(--text-lg); }
        .text-sm { font-size: var(--text-sm); }
        .text-accent-primary { color: var(--accent-primary); }

        @media (max-width: 639px) {
          .tech-stats { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}
