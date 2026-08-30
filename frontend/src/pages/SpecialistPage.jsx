import React, { useState } from 'react';
import { Search, MapPin, Phone, Star, ArrowRight, ArrowLeft, Heart } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { navigate } from '../router';
import useScrollReveal from '../hooks/useScrollReveal';

const GOOGLE_MAPS_API_KEY = "AQ.Ab8RN6LaZ5fAcAM7Q1KpMDuMFcgSOS8OIjOJ1Odfmxv20wPPeQ";

export default function SpecialistPage() {
  const { t } = useLanguage();
  const reveal = useScrollReveal();
  const [zipCode, setZipCode] = useState('');
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  
  // Default list to show when map loads
  const mockResults = [
    {
      id: 1,
      name: 'Dr. Sarah Chen',
      title: 'Retina Specialist',
      clinic: 'Advanced Eye Care Institute',
      address: '123 Medical Center Blvd, Suite 400',
      distance: '1.2 miles',
      rating: 4.9,
      reviews: 128,
      available: 'Today',
      phone: '(555) 123-4567'
    },
    {
      id: 2,
      name: 'Dr. James Wilson',
      title: 'Ophthalmologist',
      clinic: 'Vision Health Center',
      address: '456 Healthcare Drive',
      distance: '3.5 miles',
      rating: 4.8,
      reviews: 94,
      available: 'Tomorrow',
      phone: '(555) 987-6543'
    },
    {
      id: 3,
      name: 'Dr. Maria Rodriguez',
      title: 'Retinopathy Specialist',
      clinic: 'City General Hospital',
      address: '789 Main Street, East Wing',
      distance: '5.0 miles',
      rating: 4.7,
      reviews: 215,
      available: 'Next Week',
      phone: '(555) 555-0199'
    }
  ];

  const [results, setResults] = useState(mockResults);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!zipCode) return;
    
    setSearching(true);
    
    // Simulate finding new results near the zip code
    setTimeout(() => {
      setHasSearched(true);
      setSearching(false);
    }, 1000);
  };

  // Construct map query
  const mapQuery = hasSearched && zipCode 
    ? `ophthalmologist+near+${encodeURIComponent(zipCode)}` 
    : 'ophthalmologist+near+me';

  return (
    <div className="specialist-split-page full-bleed">
      
      {/* ── Background Map (Right Side) ────────────────────────── */}
      <div className="map-container">
        <iframe
          title="Google Maps Specialist Search"
          width="100%"
          height="100%"
          style={{ border: 0 }}
          loading="lazy"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
          src={`https://www.google.com/maps/embed/v1/search?key=${GOOGLE_MAPS_API_KEY}&q=${mapQuery}&zoom=12`}
        ></iframe>
      </div>

      {/* ── Glass Sidebar (Left Side) ──────────────────────── */}
      <div className="specialist-sidebar animate-slide-right">
        
        <button className="btn btn-ghost btn-sm mb-4" onClick={() => navigate('/result')} style={{ width: 'fit-content' }}>
          <ArrowLeft size={16} /> {t('common.back')}
        </button>

        <h1 className="text-h2 mb-2">{t('result.find_specialist')}</h1>
        <p className="text-caption mb-6">{t('specialist.subtitle')}</p>

        {/* Search Box */}
        <div className="card card-elevated p-4 mb-6" style={{ background: 'var(--surface-bg)' }}>
          <form onSubmit={handleSearch} className="search-form-side">
            <div className="search-input-wrapper-side">
              <MapPin className="search-icon-side" size={18} />
              <input 
                type="text" 
                className="search-input-side"
                placeholder="Enter Zip Code or City..."
                value={zipCode}
                onChange={(e) => setZipCode(e.target.value)}
              />
            </div>
            <button 
              type="submit" 
              className="btn btn-primary search-btn-side"
              disabled={!zipCode || searching}
            >
              {searching ? <div className="spinner spinner-sm" /> : <Search size={18} />}
            </button>
          </form>
        </div>

        {/* Results List */}
        <div className="specialist-list">
          {results.map((doc, i) => (
            <div 
              key={doc.id} 
              className="card card-hover specialist-card-side animate-fade-in-up"
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <div className="sc-header-side">
                <div className="sc-avatar-side">{doc.name.charAt(4)}</div>
                <div style={{ flex: 1 }}>
                  <h4 className="text-md font-semibold">{doc.name}</h4>
                  <p className="text-xs text-accent-primary">{doc.title}</p>
                </div>
                <div className="text-xs text-muted" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <MapPin size={12} /> {doc.distance}
                </div>
              </div>
              
              <div className="sc-details-side">
                <p className="text-sm font-medium">{doc.clinic}</p>
                <p className="text-xs text-muted mb-2">{doc.address}</p>
                
                <div className="sc-meta-side">
                  <div className="badge badge-neutral text-xs">
                    <Star size={10} className="text-warning mr-1" style={{ color: 'var(--color-warning)' }} />
                    {doc.rating}
                  </div>
                  <div className="badge badge-success text-xs">
                    {doc.available}
                  </div>
                </div>
              </div>
              
              <div className="sc-actions-side">
                <a href={`tel:${doc.phone}`} className="btn btn-secondary btn-sm w-100" style={{ padding: '0.25rem' }}>
                  <Phone size={14} /> Call
                </a>
                <button className="btn btn-primary btn-sm w-100" style={{ padding: '0.25rem' }}>
                  Book
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        .specialist-split-page {
          display: flex;
          position: relative;
          width: 100vw;
          height: 100vh;
          overflow: hidden;
        }

        .map-container {
          position: absolute;
          inset: 0;
          z-index: 1;
        }

        .specialist-sidebar {
          position: relative;
          z-index: 10;
          width: 450px;
          height: 100vh;
          background: var(--glass-bg-heavy);
          backdrop-filter: blur(var(--glass-blur-heavy));
          -webkit-backdrop-filter: blur(var(--glass-blur-heavy));
          border-right: 1px solid var(--glass-border);
          box-shadow: var(--shadow-xl);
          padding: var(--space-6);
          display: flex;
          flex-direction: column;
          overflow-y: auto;
        }

        /* Search Form */
        .search-form-side {
          display: flex;
          gap: var(--space-2);
        }
        .search-input-wrapper-side {
          flex: 1;
          position: relative;
          display: flex;
          align-items: center;
        }
        .search-icon-side {
          position: absolute;
          left: var(--space-3);
          color: var(--text-muted);
        }
        .search-input-side {
          width: 100%;
          padding: var(--space-3) var(--space-3) var(--space-3) var(--space-10);
          border-radius: var(--radius-md);
          border: 1px solid var(--border-strong);
          background: var(--surface-bg);
          font-size: var(--text-sm);
          color: var(--text-primary);
          transition: all var(--transition-fast);
        }
        .search-input-side:focus {
          border-color: var(--accent-primary);
          box-shadow: var(--shadow-focus);
          outline: none;
        }
        .search-btn-side {
          padding: var(--space-3);
          border-radius: var(--radius-md);
        }

        /* Specialist Cards */
        .specialist-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
          padding-bottom: var(--space-10);
        }
        .specialist-card-side {
          padding: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
          background: var(--surface-bg);
        }
        .sc-header-side {
          display: flex;
          align-items: center;
          gap: var(--space-3);
        }
        .sc-avatar-side {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: var(--gradient-brand);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: var(--text-md);
          font-weight: var(--weight-bold);
        }
        .sc-details-side {
          padding: var(--space-3) 0;
          border-top: 1px solid var(--border-light);
          border-bottom: 1px solid var(--border-light);
        }
        .sc-meta-side {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          flex-wrap: wrap;
        }
        .sc-actions-side {
          display: flex;
          gap: var(--space-2);
        }
        
        .p-4 { padding: var(--space-4); }
        .mb-2 { margin-bottom: var(--space-2); }
        .mb-4 { margin-bottom: var(--space-4); }
        .mb-6 { margin-bottom: var(--space-6); }
        .w-100 { width: 100%; flex: 1; }
        .font-semibold { font-weight: var(--weight-semibold); }
        .font-medium { font-weight: var(--weight-medium); }
        .mr-1 { margin-right: var(--space-1); }

        @media (max-width: 768px) {
          .specialist-sidebar {
            width: 100%;
            height: 50vh;
            position: absolute;
            bottom: 0;
            top: auto;
            border-right: none;
            border-top: 1px solid var(--glass-border);
            border-radius: var(--radius-xl) var(--radius-xl) 0 0;
          }
          .map-container {
            height: 55vh; /* Slight overlap */
          }
        }
      `}</style>
    </div>
  );
}
