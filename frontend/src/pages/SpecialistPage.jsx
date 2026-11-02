import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useLanguage } from '../i18n/LanguageContext';
import { useAppState } from '../context/AppStateContext';
import {
    ArrowLeft,
    MapPin,
    Loader2,
    AlertCircle,
    Search,
    Navigation,
    ExternalLink,
    RefreshCw,
    Phone,
    ShieldCheck,
    CheckCircle2
} from 'lucide-react';
import { navigate } from '../router';
import {
    REAL_EYE_HOSPITALS,
    findNearestRealHospitals,
    geocodeLocationQuery,
    reverseGeocodeCoords,
    calculateDistanceKm
} from '../data/eyeHospitals';

// Fix Leaflet marker icons in React/Vite
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: iconUrl,
    iconRetinaUrl: iconRetinaUrl,
    shadowUrl: shadowUrl,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Custom Green/Teal Marker for Accredited Retinal Specialty Centers
const hospitalMarkerIcon = L.icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-teal.png',
    shadowUrl: shadowUrl,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

// Custom Red Marker for Patient/User Location
const userMarkerIcon = L.icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: shadowUrl,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

const MAPTILER_API_KEY = import.meta.env.VITE_MAPTILER_API_KEY;

const METRO_CITIES = [
    { name: "Tadepalligudem / W.Godavari", coords: [16.8143, 81.5268] },
    { name: "Bhimavaram", coords: [16.5449, 81.5212] },
    { name: "Rajahmundry", coords: [17.0005, 81.8040] },
    { name: "Eluru", coords: [16.7107, 81.0952] },
    { name: "Vijayawada", coords: [16.5062, 80.6480] },
    { name: "Visakhapatnam", coords: [17.6868, 83.2185] },
    { name: "Guntur", coords: [16.3067, 80.4365] },
    { name: "Warangal", coords: [17.9689, 79.5941] },
    { name: "Tirupati", coords: [13.6288, 79.4192] },
    { name: "Secunderabad", coords: [17.4399, 78.4983] },
    { name: "Hyderabad", coords: [17.3850, 78.4867] },
    { name: "Bengaluru", coords: [12.9716, 77.5946] },
    { name: "Chennai", coords: [13.0827, 80.2707] },
    { name: "Delhi / NCR", coords: [28.6139, 77.2090] },
    { name: "Mumbai", coords: [19.0760, 72.8777] },
];

export default function SpecialistPage() {
    const { t } = useLanguage();
    const { state } = useAppState();
    const hasScan = !!state.result;
    const patientGrade = state.result?.predicted_class ?? 0;

    const mapRef = useRef(null);
    const mapInstance = useRef(null);
    const markersRef = useRef(new Map());
    const circleRef = useRef(null);
    const userMarkerRef = useRef(null);
    
    const [selectedSpecialty, setSelectedSpecialty] = useState('All');
    const [doctors, setDoctors] = useState([]);
    const [userLocation, setUserLocation] = useState(null);
    const [locationName, setLocationName] = useState('Detecting live location...');
    const [status, setStatus] = useState('locating'); // 'locating', 'fetching', 'ready', 'error'
    const [errorMsg, setErrorMsg] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [activeHospitalId, setActiveHospitalId] = useState(null);

    /**
     * Rank real, accredited eye institutes using exact Haversine distance from patient coordinates.
     */
    const updateSpecialists = useCallback(async (loc, placeName = '') => {
        if (!loc || !Array.isArray(loc) || loc.length < 2) return;
        setStatus('fetching');
        setErrorMsg('');
        try {
            // Find verified accredited hospitals ranked strictly by physical distance
            const nearest = await findNearestRealHospitals(loc[0], loc[1], 100, 5, placeName);
            setDoctors(Array.isArray(nearest) ? nearest : []);
            setStatus('ready');
        } catch (err) {
            console.error('Error finding nearest hospitals:', err);
            setErrorMsg('Could not calculate nearest hospitals.');
            setStatus('ready');
        }
    }, []);

    /**
     * Request High-Accuracy HTML5 GPS Coordinates
     */
    const requestLiveGPS = useCallback(() => {
        setStatus('locating');
        setErrorMsg('');
        if (!navigator.geolocation) {
            setErrorMsg('GPS is not supported in this browser. Showing regional directory.');
            setStatus('ready');
            return;
        }

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const loc = [position.coords.latitude, position.coords.longitude];
                setUserLocation(loc);
                setStatus('fetching');
                try {
                    const place = await reverseGeocodeCoords(loc[0], loc[1]);
                    const city = place.split(',')[0] || 'Local Area';
                    setLocationName(`${place} (Live GPS)`);
                    await updateSpecialists(loc, city);
                } catch {
                    setLocationName('Your Exact GPS Coordinates');
                    await updateSpecialists(loc, 'Local Area');
                }
            },
            async (error) => {
                console.warn('GPS prompt dismissed or unavailable:', error.message);
                setErrorMsg('Browser GPS permission needed for exact street location. Showing network area.');
                // Fall back to smart IP resolution
                const success = await trySmartIPLocation();
                if (!success) {
                    const fallback = [16.8143, 81.5268]; // Tadepalligudem / West Godavari regional hub
                    setUserLocation(fallback);
                    setLocationName('Tadepalligudem, West Godavari (Regional Hub)');
                    await updateSpecialists(fallback, 'Tadepalligudem');
                }
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
    }, [updateSpecialists]);

    /**
     * Smart Location Resolution (PIN Code Geocoding + Dual IP Geolocation)
     */
    const trySmartIPLocation = useCallback(async () => {
        try {
            // Check freeipapi first as it provides postal/zipCode in many regions
            const res = await fetch('https://freeipapi.com/api/json').then(r => r.json()).catch(() => null);
            
            // 1. If ISP provided a localized 6-digit Indian PIN code (e.g. 534196 for Pentapadu/Tadepalligudem)
            if (res && res.zipCode && /^[1-9][0-9]{5}$/.test(res.zipCode.trim())) {
                const pin = res.zipCode.trim();
                try {
                    const pinRes = await fetch(
                        `https://nominatim.openstreetmap.org/search?postalcode=${pin}&countrycodes=in&format=json&limit=1`,
                        { headers: { 'Accept-Language': 'en' } }
                    ).then(r => r.json()).catch(() => null);

                    if (pinRes && pinRes[0] && pinRes[0].lat && pinRes[0].lon) {
                        const pinLat = parseFloat(pinRes[0].lat);
                        const pinLon = parseFloat(pinRes[0].lon);
                        const parts = (pinRes[0].display_name || '').split(',');
                        const locality = parts.slice(0, 3).join(', ').trim() || `PIN ${pin}`;
                        const loc = [pinLat, pinLon];
                        setUserLocation(loc);
                        setLocationName(`${locality} (PIN ${pin})`);
                        await updateSpecialists(loc, parts[1]?.trim() || parts[0]?.trim());
                        return true;
                    }
                } catch (e) {
                    console.warn('PIN code resolution note:', e);
                }
            }

            // 2. Direct IP coordinates
            if (res && res.latitude && res.longitude && res.latitude !== 0) {
                const loc = [res.latitude, res.longitude];
                const name = [res.cityName, res.regionName, res.countryName].filter(Boolean).join(', ');
                setUserLocation(loc);
                setLocationName(name || 'Your Live Location (Network)');
                await updateSpecialists(loc, res.cityName);
                return true;
            }

            // 3. Fallback to ipwho.is
            const res2 = await fetch('https://ipwho.is/').then(r => r.json()).catch(() => null);
            if (res2 && res2.latitude && res2.longitude) {
                const loc = [res2.latitude, res2.longitude];
                const name = [res2.city, res2.region, res2.country].filter(Boolean).join(', ');
                setUserLocation(loc);
                setLocationName(name || 'Your Live Location (Network)');
                await updateSpecialists(loc, res2.city);
                return true;
            }
        } catch (err) {
            console.warn('IP Geolocation lookup note:', err);
        }
        return false;
    }, [updateSpecialists]);

    /**
     * Dual-Tier Automatic Location Detection (GPS first with 10s grace, then smart IP fallback)
     */
    const detectLiveLocation = useCallback(async () => {
        setStatus('locating');
        setErrorMsg('');

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    const loc = [position.coords.latitude, position.coords.longitude];
                    setUserLocation(loc);
                    try {
                        const place = await reverseGeocodeCoords(loc[0], loc[1]);
                        const city = place.split(',')[0] || 'Local Area';
                        setLocationName(`${place} (Live GPS)`);
                        await updateSpecialists(loc, city);
                    } catch {
                        setLocationName('Live GPS Location');
                        await updateSpecialists(loc, 'Live GPS');
                    }
                },
                async () => {
                    // GPS permission denied/timed out -> fall back to Smart IP
                    const success = await trySmartIPLocation();
                    if (!success) {
                        const fallback = [16.8143, 81.5268]; // Tadepalligudem / West Godavari regional hub
                        setUserLocation(fallback);
                        setLocationName('Tadepalligudem, West Godavari (Regional Hub)');
                        await updateSpecialists(fallback, 'Tadepalligudem');
                    }
                },
                { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
            );
        } else {
            const success = await trySmartIPLocation();
            if (!success) {
                const fallback = [16.8143, 81.5268];
                setUserLocation(fallback);
                setLocationName('Tadepalligudem, West Godavari (Regional Hub)');
                await updateSpecialists(fallback, 'Tadepalligudem');
            }
        }
    }, [updateSpecialists, trySmartIPLocation]);

    // Initial detection on mount
    useEffect(() => {
        detectLiveLocation();
    }, [detectLiveLocation]);

    /**
     * Fast & Resilient Search: Uses local Indian Gazetteer first, Nominatim fallback
     */
    const handleSearch = async (e) => {
        e?.preventDefault();
        if (!searchQuery.trim()) return;

        setIsSearching(true);
        setStatus('fetching');
        setErrorMsg('');

        try {
            const result = await geocodeLocationQuery(searchQuery);

            if (result && result.lat && result.lon) {
                const loc = [result.lat, result.lon];
                setUserLocation(loc);
                setLocationName(result.displayName);
                await updateSpecialists(loc, searchQuery);
            } else {
                setErrorMsg(`No locations found for "${searchQuery}". Please search a major neighborhood or city name.`);
                setStatus('ready');
            }
        } catch (err) {
            console.error('Search error:', err);
            setErrorMsg('Location search failed. Please check your connection.');
            setStatus('ready');
        } finally {
            setIsSearching(false);
        }
    };

    // Filter doctors by specialty
    const filteredDoctors = Array.isArray(doctors) ? doctors.filter(doc => {
        if (selectedSpecialty === 'All') return true;
        if (selectedSpecialty === '24/7 Emergency') return doc.emergency === true;
        if (selectedSpecialty === 'Retina Specialist') {
            return doc.specialty === 'Retina Specialist' || doc.services?.toLowerCase().includes('retin') || doc.services?.toLowerCase().includes('anti-vegf');
        }
        if (selectedSpecialty === 'Ophthalmologist') {
            return doc.specialty?.toLowerCase().includes('ophthalmolog') || doc.specialty?.toLowerCase().includes('retina');
        }
        return doc.specialty === selectedSpecialty || doc.specialty?.toLowerCase().includes(selectedSpecialty.toLowerCase());
    }) : [];

    // ── Initialize & Update Leaflet Map ────────────────────────
    useEffect(() => {
        if (!mapRef.current || !userLocation) return;

        // Initialize map instance once
        if (!mapInstance.current) {
            mapInstance.current = L.map(mapRef.current).setView(userLocation, 12);

            // Use MapTiler if configured, else standard OSM tiles
            const tileUrl = MAPTILER_API_KEY
                ? `https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${MAPTILER_API_KEY}`
                : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

            L.tileLayer(tileUrl, {
                attribution: '&copy; <a href="https://openstreetmap.org">OpenStreetMap</a>',
                crossOrigin: true
            }).addTo(mapInstance.current);
        } else {
            mapInstance.current.setView(userLocation, 12);
        }

        const map = mapInstance.current;
        const resizeMap = () => {
            if (mapInstance.current) mapInstance.current.invalidateSize();
        };
        const t1 = setTimeout(resizeMap, 150);
        const t2 = setTimeout(resizeMap, 450);
        window.addEventListener('resize', resizeMap);

        // Update radius circle
        if (circleRef.current) map.removeLayer(circleRef.current);
        circleRef.current = L.circle(userLocation, {
            color: 'var(--accent-primary)',
            fillColor: 'var(--accent-primary)',
            fillOpacity: 0.08,
            radius: 15000 // 15 km proximity circle
        }).addTo(map);

        // Update User Pin (Draggable for Pinpoint Accuracy)
        if (userMarkerRef.current) map.removeLayer(userMarkerRef.current);
        userMarkerRef.current = L.marker(userLocation, {
            icon: userMarkerIcon,
            zIndexOffset: 1000,
            draggable: true
        }).addTo(map).bindPopup(
            `<div style="padding: 4px; min-width: 190px;">
                <b style="font-size:13px; color:#DC2626;">📍 Patient Origin</b><br/>
                <span style="font-size:12px; color:var(--text-secondary);">${locationName}</span>
                <div style="margin-top: 6px; padding-top: 4px; border-top: 1px dashed var(--border-light); font-size: 11px; color: #059669; font-weight: 600;">
                    💡 Drag this pin or click anywhere on map to set your exact location
                </div>
            </div>`
        );

        userMarkerRef.current.on('dragend', async (e) => {
            const pos = e.target.getLatLng();
            const draggedLoc = [pos.lat, pos.lng];
            setUserLocation(draggedLoc);
            setLocationName('Pinning location...');
            try {
                const place = await reverseGeocodeCoords(draggedLoc[0], draggedLoc[1]);
                const city = place.split(',')[0] || 'Local Area';
                setLocationName(`${place} (Pinned)`);
                await updateSpecialists(draggedLoc, city);
            } catch {
                setLocationName(`Pinned (${draggedLoc[0].toFixed(3)}, ${draggedLoc[1].toFixed(3)})`);
                await updateSpecialists(draggedLoc);
            }
        });

        // Click anywhere on map to pin exact patient location
        map.off('click');
        map.on('click', async (e) => {
            const clickedLoc = [e.latlng.lat, e.latlng.lng];
            setUserLocation(clickedLoc);
            setLocationName('Pinning location...');
            try {
                const place = await reverseGeocodeCoords(clickedLoc[0], clickedLoc[1]);
                const city = place.split(',')[0] || 'Local Area';
                setLocationName(`${place} (Pinned)`);
                await updateSpecialists(clickedLoc, city);
            } catch {
                setLocationName(`Pinned (${clickedLoc[0].toFixed(3)}, ${clickedLoc[1].toFixed(3)})`);
                await updateSpecialists(clickedLoc);
            }
        });

        // Clear existing clinic markers
        markersRef.current.forEach(marker => map.removeLayer(marker));
        markersRef.current.clear();

        // Add filtered clinic/doctor markers
        filteredDoctors.forEach(doc => {
            const marker = L.marker(doc.coords, { icon: hospitalMarkerIcon }).addTo(map);

            const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${doc.coords[0]},${doc.coords[1]}`;

            const popupContent = `
                <div class="doctor-map-card" style="min-width: 240px; max-width: 290px; padding: 4px;">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 6px;">
                        <h3 style="margin: 0 0 3px; color: var(--text-primary); font-size: 14px; font-weight: 700; line-height: 1.3;">${doc.name}</h3>
                        <span style="background: rgba(6, 214, 160, 0.15); color: #059669; font-size: 11px; font-weight: 700; padding: 2px 6px; border-radius: 6px; white-space: nowrap;">
                            📍 ${doc.distanceText}
                        </span>
                    </div>
                    <div style="margin: 2px 0 6px; font-size: 11px; color: var(--accent-primary); font-weight: 700; text-transform: uppercase;">
                        ${doc.specialty} • ${doc.campus}
                    </div>
                    ${doc.doctor ? `<div style="margin: 3px 0; font-size: 11px; color: var(--text-secondary);">👨‍⚕️ ${doc.doctor}</div>` : ''}
                    <div style="margin: 3px 0; font-size: 11px; color: #059669; font-weight: 600;">🏛️ ${doc.accreditation}</div>
                    <div style="margin: 3px 0; font-size: 11px; color: var(--text-muted);"><span style="color: #F59E0B; font-weight: bold;">⭐ ${doc.rating}</span> (${doc.reviews} reviews)</div>
                    <div style="display: flex; gap: 6px; margin-top: 10px;">
                        <a href="tel:${doc.phone}" style="flex: 1; background: rgba(0,0,0,0.06); color: var(--text-primary); padding: 6px 10px; border-radius: 6px; font-size: 11px; font-weight: 600; text-align: center; text-decoration: none;">📞 Call</a>
                        <a href="${googleMapsUrl}" target="_blank" rel="noopener noreferrer" style="flex: 1; background: var(--accent-primary); color: white; padding: 6px 10px; border-radius: 6px; font-size: 11px; font-weight: 600; text-align: center; text-decoration: none;">🗺️ Directions</a>
                    </div>
                </div>
            `;
            marker.bindPopup(popupContent);
            markersRef.current.set(doc.id, marker);
        });

        // Auto-fit bounds smoothly to show user and top nearest hospitals
        if (filteredDoctors.length > 0) {
            const boundsPoints = [userLocation, ...filteredDoctors.slice(0, 4).map(d => d.coords)];
            try {
                const bounds = L.latLngBounds(boundsPoints);
                map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
            } catch (err) {
                map.setView(userLocation, 12);
            }
        }

        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
            window.removeEventListener('resize', resizeMap);
        };

    }, [userLocation, locationName, selectedSpecialty, filteredDoctors]);

    // Cleanup map on unmount
    useEffect(() => {
        return () => {
            if (mapInstance.current) {
                mapInstance.current.remove();
                mapInstance.current = null;
            }
        };
    }, []);

    // Focus on hospital when clicking sidebar card
    const handleHospitalClick = (doc) => {
        setActiveHospitalId(doc.id);
        if (mapInstance.current) {
            mapInstance.current.flyTo(doc.coords, 15, { duration: 0.8 });
            const marker = markersRef.current.get(doc.id);
            if (marker) {
                setTimeout(() => marker.openPopup(), 400);
            }
        }
    };

    return (
        <div className="specialist-split-page full-bleed">
            
            {/* Sidebar Controls & Verified Clinic Directory */}
            <div className="specialist-sidebar" style={{ width: '400px', display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto' }}>
                <button className="btn btn-ghost btn-sm mb-3" onClick={() => navigate('/result')} style={{ width: 'fit-content' }}>
                    <ArrowLeft size={16} /> {t('common.back')}
                </button>
                
                <h2 className="text-h3 mb-1">{t('result.find_specialist')}</h2>
                <p className="text-caption mb-3">Verified Vitreoretinal Institutes & Super Specialty Eye Hospitals ranked by distance:</p>

                {/* Patient Scan Linked Referral Notice */}
                {hasScan && (
                    <div style={{
                        padding: '10px 14px',
                        marginBottom: '14px',
                        background: patientGrade >= 3 ? 'rgba(239, 68, 68, 0.08)' : 'rgba(6, 214, 160, 0.08)',
                        border: `1px solid ${patientGrade >= 3 ? 'rgba(239, 68, 68, 0.3)' : 'rgba(6, 214, 160, 0.3)'}`,
                        borderRadius: 'var(--radius-lg)'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.04em', color: patientGrade >= 3 ? '#DC2626' : 'var(--accent-primary)', fontWeight: 700, marginBottom: '2px' }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: patientGrade >= 3 ? '#DC2626' : 'var(--accent-primary)' }} />
                            {patientGrade >= 3 ? 'Urgent Vitreoretinal Referral Required' : 'Clinical Retinal Consultation Recommended'}
                        </div>
                        <p className="text-xs" style={{ margin: 0, color: 'var(--text-secondary)' }}>
                            Scan indicates <strong>{state.result.grade_label}</strong> ({state.result.dark_spots_total || 0} microvascular lesions detected). Recommending accredited retinal surgery & anti-VEGF centers.
                        </p>
                    </div>
                )}

                {/* Pinpoint Location Search Box */}
                <div style={{ marginBottom: '6px', fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <MapPin size={12} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
                    <span>Search PIN code, town, or drag the red pin on the map:</span>
                </div>
                <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px', marginBottom: 'var(--space-3)' }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                        <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                        <input
                            type="text"
                            placeholder="Enter 6-digit PIN (e.g. 534196), city, or locality..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '8px 10px 8px 32px',
                                fontSize: '13px',
                                borderRadius: 'var(--radius-md)',
                                border: '1px solid var(--border-light)',
                                background: 'var(--surface-bg)',
                                color: 'var(--text-primary)'
                            }}
                        />
                    </div>
                    <button type="submit" className="btn btn-secondary btn-sm" disabled={isSearching} style={{ whiteSpace: 'nowrap' }}>
                        {isSearching ? <Loader2 className="spinner" size={14} /> : 'Locate'}
                    </button>
                </form>

                {/* Quick Metro Selector Chips */}
                <div style={{ display: 'flex', gap: '5px', overflowX: 'auto', marginBottom: '12px', paddingBottom: '2px' }}>
                    <button
                        type="button"
                        className="btn btn-sm"
                        onClick={requestLiveGPS}
                        style={{
                            fontSize: '11px',
                            padding: '4px 8px',
                            whiteSpace: 'nowrap',
                            background: 'rgba(6, 214, 160, 0.15)',
                            color: 'var(--accent-primary)',
                            border: '1px solid rgba(6, 214, 160, 0.4)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontWeight: 600
                        }}
                        title="Request live GPS coordinates from browser"
                    >
                        <Navigation size={12} /> Live GPS
                    </button>
                    {METRO_CITIES.map(city => (
                        <button
                            key={city.name}
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={async () => {
                                setUserLocation(city.coords);
                                setLocationName(`${city.name}, India`);
                                await updateSpecialists(city.coords, city.name);
                            }}
                            style={{
                                fontSize: '11px',
                                padding: '4px 8px',
                                whiteSpace: 'nowrap',
                                background: locationName.includes(city.name) ? 'var(--accent-primary)' : 'rgba(0,0,0,0.05)',
                                color: locationName.includes(city.name) ? 'white' : 'var(--text-secondary)',
                                fontWeight: locationName.includes(city.name) ? 600 : 400
                            }}
                        >
                            {city.name}
                        </button>
                    ))}
                </div>

                {/* Active Live Location Badge & Refresh */}
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(6, 214, 160, 0.08)',
                    border: '1px solid rgba(6, 214, 160, 0.3)',
                    marginBottom: 'var(--space-3)',
                    fontSize: '12px'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-primary)', fontWeight: 500, overflow: 'hidden' }}>
                        <Navigation size={14} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
                        <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                            {locationName}
                        </span>
                    </div>
                    <button
                        className="btn btn-ghost btn-sm"
                        onClick={detectLiveLocation}
                        title="Re-detect live GPS / network location"
                        style={{ padding: '2px 6px', height: 'auto', color: 'var(--accent-primary)' }}
                    >
                        <RefreshCw size={13} />
                    </button>
                </div>
                
                {/* Status Indicator */}
                <div className="status-indicator mb-3 p-2" style={{ background: 'rgba(0,0,0,0.02)', borderRadius: 'var(--radius-md)' }}>
                    {status === 'locating' && (
                        <div className="flex items-center gap-2 text-accent-primary font-semibold" style={{ color: 'var(--accent-primary)', fontSize: '12px' }}>
                            <Loader2 className="spinner" size={14} />
                            <span>Detecting coordinates...</span>
                        </div>
                    )}
                    {status === 'fetching' && (
                        <div className="flex items-center gap-2 text-accent-primary font-semibold" style={{ color: 'var(--accent-primary)', fontSize: '12px' }}>
                            <Loader2 className="spinner" size={14} />
                            <span>Calculating distance to accredited eye centers...</span>
                        </div>
                    )}
                    {status === 'ready' && (
                        <div className="flex items-center gap-2 text-success font-semibold" style={{ color: 'var(--color-success)', fontSize: '12px' }}>
                            <MapPin size={14} />
                            <span>Found {filteredDoctors.length} verified eye centers (sorted nearest first)</span>
                        </div>
                    )}
                    {errorMsg && (
                        <div className="flex items-center gap-2 text-warning font-semibold mt-1" style={{ color: 'var(--color-warning)', fontSize: '12px' }}>
                            <AlertCircle size={14} />
                            <span>{errorMsg}</span>
                        </div>
                    )}
                </div>
                
                {/* Specialty Quick Filter Tabs */}
                <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '6px', marginBottom: 'var(--space-3)' }}>
                    {['All', 'Retina Specialist', 'Ophthalmologist', '24/7 Emergency'].map(spec => (
                        <button 
                            key={spec}
                            className={`btn btn-sm ${selectedSpecialty === spec ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => setSelectedSpecialty(spec)}
                            style={{ fontSize: '11px', padding: '5px 9px', whiteSpace: 'nowrap' }}
                        >
                            {spec}
                        </button>
                    ))}
                </div>

                {/* Directory List of Specialists */}
                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', paddingRight: '4px' }}>
                    {filteredDoctors.map(doc => {
                        const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${doc.coords[0]},${doc.coords[1]}`;
                        const isActive = activeHospitalId === doc.id;

                        return (
                            <div
                                key={doc.id}
                                style={{
                                    padding: '12px 14px',
                                    borderRadius: 'var(--radius-lg)',
                                    background: 'var(--surface-bg)',
                                    border: isActive ? '2px solid var(--accent-primary)' : '1px solid var(--border-light)',
                                    cursor: 'pointer',
                                    transition: 'all var(--transition-fast)',
                                    boxShadow: isActive ? 'var(--shadow-md)' : 'var(--shadow-sm)'
                                }}
                                onClick={() => handleHospitalClick(doc)}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                                    <div style={{ flex: 1 }}>
                                        <h4 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                                            {doc.name}
                                        </h4>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                                            📍 {doc.campus}, {doc.city}
                                        </div>
                                    </div>
                                    <span style={{
                                        fontSize: '11px',
                                        fontWeight: 700,
                                        color: '#059669',
                                        background: 'rgba(6, 214, 160, 0.12)',
                                        padding: '2px 8px',
                                        borderRadius: '12px',
                                        whiteSpace: 'nowrap'
                                    }}>
                                        {doc.distanceText}
                                    </span>
                                </div>

                                {doc.doctor && (
                                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500, marginTop: '5px' }}>
                                        👨‍⚕️ {doc.doctor}
                                    </div>
                                )}

                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
                                    <span style={{ fontSize: '10px', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#2563EB', padding: '2px 8px', borderRadius: '12px', fontWeight: 600 }}>
                                        {doc.specialty}
                                    </span>
                                    <span style={{ fontSize: '10px', backgroundColor: 'rgba(6, 214, 160, 0.12)', color: '#059669', padding: '2px 8px', borderRadius: '12px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                        <CheckCircle2 size={10} /> Verified NABH / JCI
                                    </span>
                                    {doc.emergency && (
                                        <span style={{ fontSize: '10px', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#DC2626', padding: '2px 6px', borderRadius: '12px', fontWeight: 600 }}>
                                            24/7 Retina Emergency
                                        </span>
                                    )}
                                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#F59E0B', marginLeft: 'auto' }}>
                                        ⭐ {doc.rating} <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 400 }}>({doc.reviews})</span>
                                    </span>
                                </div>

                                {doc.accreditation && (
                                    <div style={{ fontSize: '10px', color: '#059669', fontWeight: 600, marginTop: '6px' }}>
                                        🏛️ {doc.accreditation}
                                    </div>
                                )}

                                {doc.services && (
                                    <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px', lineHeight: 1.3 }}>
                                        💉 {doc.services}
                                    </div>
                                )}

                                <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                                    <a
                                        href={`tel:${doc.phone}`}
                                        style={{
                                            flex: 1,
                                            padding: '6px 10px',
                                            borderRadius: 'var(--radius-md)',
                                            background: 'rgba(0,0,0,0.04)',
                                            color: 'var(--text-primary)',
                                            fontSize: '11px',
                                            fontWeight: 600,
                                            textAlign: 'center',
                                            textDecoration: 'none',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '4px'
                                        }}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        📞 Call
                                    </a>
                                    <a
                                        href={googleMapsUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{
                                            flex: 1,
                                            padding: '6px 10px',
                                            borderRadius: 'var(--radius-md)',
                                            background: 'var(--accent-primary)',
                                            color: 'white',
                                            fontSize: '11px',
                                            fontWeight: 600,
                                            textAlign: 'center',
                                            textDecoration: 'none',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '4px'
                                        }}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        🗺️ GPS Directions
                                    </a>
                                </div>
                            </div>
                        );
                    })}

                    {filteredDoctors.length === 0 && status === 'ready' && (
                        <div style={{ textAlign: 'center', padding: '24px 14px', background: 'var(--surface-bg)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
                            <p style={{ margin: '0 0 10px', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                                No facilities found under "{selectedSpecialty}".
                            </p>
                            <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => setSelectedSpecialty('All')}
                                style={{ fontSize: '12px' }}
                            >
                                Show All Eye Hospitals
                            </button>
                        </div>
                    )}

                    {/* Verified Institution Trust Footnote */}
                    <div style={{ marginTop: '10px', padding: '10px', background: 'rgba(6, 214, 160, 0.05)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(6, 214, 160, 0.2)', fontSize: '10px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                        🛡️ <strong>Verified Directory:</strong> All listed hospitals are accredited tertiary eye care institutes with verified physical GPS coordinates and active vitreoretinal specialty units.
                    </div>
                </div>
            </div>
            
            {/* Map Canvas */}
            <div className="map-container" style={{ position: 'relative', flex: 1, zIndex: 1, background: 'var(--surface-elevated)' }}>
                <div ref={mapRef} style={{ width: '100%', height: '100%' }} />

                {/* Floating Map Status Overlay */}
                {(status === 'locating' || status === 'fetching') && (
                    <div style={{
                        position: 'absolute',
                        top: '16px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: 'rgba(15, 23, 42, 0.90)',
                        backdropFilter: 'blur(8px)',
                        color: 'white',
                        padding: '8px 18px',
                        borderRadius: '24px',
                        fontSize: '12px',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
                        zIndex: 1000,
                        border: '1px solid rgba(6, 214, 160, 0.3)'
                    }}>
                        <Loader2 className="spinner" size={14} style={{ color: 'var(--accent-primary)' }} />
                        <span>{status === 'locating' ? 'Locating coordinates...' : 'Calculating distance to accredited eye centers...'}</span>
                    </div>
                )}
            </div>
            
            <style>{`
                .specialist-split-page {
                    display: flex;
                    width: 100vw;
                    height: 100vh;
                    overflow: hidden;
                    background: var(--surface-bg);
                }
                .specialist-sidebar {
                    z-index: 1000;
                    background: var(--glass-bg-heavy);
                    backdrop-filter: blur(var(--glass-blur-heavy));
                    -webkit-backdrop-filter: blur(var(--glass-blur-heavy));
                    border-right: 1px solid var(--glass-border);
                    box-shadow: var(--shadow-xl);
                    padding: var(--space-6);
                }
                .spinner {
                    animation: spin 1s linear infinite;
                }
                
                /* Override Leaflet Popup Styles for Glass Theme */
                .leaflet-popup-content-wrapper {
                    background: var(--surface-bg) !important;
                    color: var(--text-primary) !important;
                    border-radius: var(--radius-md) !important;
                    box-shadow: var(--shadow-lg) !important;
                    border: 1px solid var(--border-light);
                }
                .leaflet-popup-tip {
                    background: var(--surface-bg) !important;
                    border: 1px solid var(--border-light);
                    border-top: none;
                    border-left: none;
                }
                .leaflet-container a.leaflet-popup-close-button {
                    color: var(--text-muted) !important;
                    padding: 4px 8px !important;
                }
                
                @media (max-width: 768px) {
                    .specialist-split-page { flex-direction: column; }
                    .specialist-sidebar { width: 100% !important; height: 50% !important; padding: var(--space-4); border-right: none; border-bottom: 1px solid var(--glass-border); }
                    .map-container { height: 50% !important; flex: 1; }
                }
            `}</style>
        </div>
    );
}
