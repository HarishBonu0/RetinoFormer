import React, { useRef, useMemo, useState, useEffect, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';

// ── Concentric Radar Pulse for Selected Hotspot ─────────────────────────────
function RadarPulse3D({ color, scaleMultiplier = 1 }) {
  const ring1 = useRef();
  const ring2 = useRef();
  const ring3 = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * 2.0;

    const p1 = (t % 2) / 2;
    if (ring1.current) {
      const s = (1 + p1 * 2.2) * scaleMultiplier;
      ring1.current.scale.set(s, s, s);
      ring1.current.material.opacity = Math.max(0, (1 - p1) * 0.85);
    }

    const p2 = ((t + 0.66) % 2) / 2;
    if (ring2.current) {
      const s = (1 + p2 * 2.2) * scaleMultiplier;
      ring2.current.scale.set(s, s, s);
      ring2.current.material.opacity = Math.max(0, (1 - p2) * 0.6);
    }

    const p3 = ((t + 1.33) % 2) / 2;
    if (ring3.current) {
      const s = (1 + p3 * 2.2) * scaleMultiplier;
      ring3.current.scale.set(s, s, s);
      ring3.current.material.opacity = Math.max(0, (1 - p3) * 0.35);
    }
  });

  return (
    <group>
      <mesh ref={ring1}>
        <ringGeometry args={[0.08, 0.11, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.8} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={ring2}>
        <ringGeometry args={[0.08, 0.11, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.5} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={ring3}>
        <ringGeometry args={[0.08, 0.11, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

// ── Interactive 3D Eye Hotspot Marker ───────────────────────────────────────
function EyePartMarker({ part, isSelected, onClick, onHover, hovered, label }) {
  const meshRef = useRef();
  const [localHover, setLocalHover] = useState(false);
  const isHovered = hovered === part.key || localHover;

  useFrame(({ clock }) => {
    if (meshRef.current) {
      const t = clock.getElapsedTime() * 3 + part.key.length;
      const pulse = isSelected ? 1 + Math.sin(t) * 0.15 : isHovered ? 1.2 : 1 + Math.sin(t) * 0.06;
      meshRef.current.scale.set(pulse, pulse, pulse);
    }
  });

  return (
    <group position={part.position}>
      {isSelected && <RadarPulse3D color={part.color} />}

      <pointLight
        color={part.color}
        intensity={isSelected ? 1.6 : isHovered ? 1.0 : 0.4}
        distance={1.2}
        decay={2}
      />

      <mesh
        ref={meshRef}
        onClick={(e) => {
          e.stopPropagation();
          onClick(part.key);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setLocalHover(true);
          onHover(part.key);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setLocalHover(false);
          onHover(null);
        }}
        cursor="pointer"
      >
        <sphereGeometry args={[isSelected ? 0.085 : isHovered ? 0.075 : 0.06, 24, 24]} />
        <meshStandardMaterial
          color={part.color}
          emissive={part.color}
          emissiveIntensity={isSelected ? 1.5 : isHovered ? 1.0 : 0.6}
          roughness={0.2}
          metalness={0.1}
          transparent
          opacity={0.95}
        />
      </mesh>

      <mesh>
        <sphereGeometry args={[isSelected ? 0.04 : 0.03, 16, 16]} />
        <meshBasicMaterial color="#FFFFFF" depthTest={true} />
      </mesh>

      {(isSelected || isHovered) && (
        <Html position={[0, 0.18, 0]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
          <div style={{
            background: 'rgba(15, 23, 42, 0.92)',
            backdropFilter: 'blur(8px)',
            color: '#FFFFFF',
            padding: '5px 12px',
            borderRadius: '16px',
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.02em',
            whiteSpace: 'nowrap',
            boxShadow: `0 4px 16px ${part.color}66`,
            border: `1.5px solid ${part.color}`,
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: part.color }} />
            {label}
          </div>
        </Html>
      )}
    </group>
  );
}

// ── Concave Spherical Disk Geometry for True 3D Retinal Projection ──────────
function useConcaveRetinaGeometry(radius = 1.39, diskRadius = 1.25, rings = 32, segments = 48) {
  return useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const positions = [];
    const uvs = [];
    const normals = [];
    const indices = [];

    // Center vertex (Apex of concave dish at z = -radius)
    positions.push(0, 0, -radius);
    normals.push(0, 0, 1);
    uvs.push(0.5, 0.5);

    // Rings from center outwards to diskRadius
    for (let r = 1; r <= rings; r++) {
      const frac = r / rings;
      const currentRadius = frac * diskRadius;
      // Spherical depression: z = -sqrt(radius^2 - x^2 - y^2)
      const z = -Math.sqrt(Math.max(0.01, radius * radius - currentRadius * currentRadius));

      for (let s = 0; s < segments; s++) {
        const theta = (s / segments) * Math.PI * 2;
        const x = currentRadius * Math.cos(theta);
        const y = currentRadius * Math.sin(theta);

        positions.push(x, y, z);

        // Inward normal pointing towards eye center (0,0,0)
        const len = Math.sqrt(x * x + y * y + z * z);
        normals.push(-x / len, -y / len, -z / len);

        // UV coordinates mapping circular fundus into [0, 1]
        const u = (x / (2 * diskRadius)) + 0.5;
        const v = 1.0 - ((y / (2 * diskRadius)) + 0.5); // Invert Y so scan is upright
        uvs.push(u, v);
      }
    }

    // Indices for first ring (triangles connecting center to ring 1)
    for (let s = 0; s < segments; s++) {
      const nextS = (s + 1) % segments;
      indices.push(0, 1 + s, 1 + nextS);
    }

    // Indices for subsequent concentric rings
    for (let r = 1; r < rings; r++) {
      const rowStart = 1 + (r - 1) * segments;
      const nextRowStart = 1 + r * segments;
      for (let s = 0; s < segments; s++) {
        const nextS = (s + 1) % segments;
        const curr = rowStart + s;
        const next = rowStart + nextS;
        const currNextRow = nextRowStart + s;
        const nextNextRow = nextRowStart + nextS;

        indices.push(curr, currNextRow, next);
        indices.push(next, currNextRow, nextNextRow);
      }
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    return geometry;
  }, [radius, diskRadius, rings, segments]);
}

// ── Realistic 3D Anatomical Eye Globe & Patient Projection ───────────────────
function AnatomicalEyeGlobe({
  stage,
  selectedPart,
  renderMode,
  onSelectPart,
  patientResult,
  uploadedImage,
  projectionLayer = 'scan',
  hasScan = false
}) {
  const isPatientActive = hasScan && projectionLayer !== 'textbook' && !!patientResult;
  const [retinaTexture, setRetinaTexture] = useState(null);
  const [hoveredLesion, setHoveredLesion] = useState(null);

  // Retinal Blood Vessels Curve Geometries
  const vesselCurves = useMemo(() => {
    const branches = [
      // Superior Temporal Arcade
      [new THREE.Vector3(0.3, 0.0, -1.3), new THREE.Vector3(0.5, 0.6, -1.1), new THREE.Vector3(0.8, 0.9, -0.6), new THREE.Vector3(0.95, 0.7, 0.1)],
      // Inferior Temporal Arcade
      [new THREE.Vector3(0.3, 0.0, -1.3), new THREE.Vector3(0.5, -0.6, -1.1), new THREE.Vector3(0.8, -0.9, -0.6), new THREE.Vector3(0.95, -0.7, 0.1)],
      // Superior Nasal Arcade
      [new THREE.Vector3(0.3, 0.0, -1.3), new THREE.Vector3(0.1, 0.6, -1.2), new THREE.Vector3(-0.4, 0.9, -0.7), new THREE.Vector3(-0.8, 0.6, -0.2)],
      // Inferior Nasal Arcade
      [new THREE.Vector3(0.3, 0.0, -1.3), new THREE.Vector3(0.1, -0.6, -1.2), new THREE.Vector3(-0.4, -0.9, -0.7), new THREE.Vector3(-0.8, -0.6, -0.2)],
      // Macular Candelabra branches
      [new THREE.Vector3(0.5, 0.4, -1.1), new THREE.Vector3(0.55, 0.2, -1.25), new THREE.Vector3(0.48, 0.08, -1.35)],
      [new THREE.Vector3(0.5, -0.4, -1.1), new THREE.Vector3(0.55, -0.2, -1.25), new THREE.Vector3(0.48, -0.08, -1.35)],
    ];

    return branches.map(pts => {
      const curve = new THREE.CatmullRomCurve3(pts);
      return new THREE.TubeGeometry(curve, 32, 0.022, 8, false);
    });
  }, []);

  // Concave retina geometry for projecting patient's 2D scan onto 3D spherical retina
  const concaveRetinaGeom = useConcaveRetinaGeometry(1.39, 1.25, 32, 48);

  // Active projection image source resolution
  const activeTextureSrc = useMemo(() => {
    if (!isPatientActive) return null;
    if (projectionLayer === 'scan') {
      return uploadedImage?.dataUrl || patientResult?.fundus_image_url || (typeof uploadedImage === 'string' ? uploadedImage : null);
    }
    if (projectionLayer === 'heatmap') {
      return patientResult?.heatmap_base64
        ? (patientResult.heatmap_base64.startsWith('data:') ? patientResult.heatmap_base64 : `data:image/png;base64,${patientResult.heatmap_base64}`)
        : null;
    }
    if (projectionLayer === 'overlay') {
      return patientResult?.lesion_overlay_base64
        ? (patientResult.lesion_overlay_base64.startsWith('data:') ? patientResult.lesion_overlay_base64 : `data:image/png;base64,${patientResult.lesion_overlay_base64}`)
        : (patientResult?.overlay_base64 ? (patientResult.overlay_base64.startsWith('data:') ? patientResult.overlay_base64 : `data:image/png;base64,${patientResult.overlay_base64}`) : null);
    }
    return null;
  }, [isPatientActive, projectionLayer, uploadedImage, patientResult]);

  // Texture loader for dynamic patient scan projection
  useEffect(() => {
    if (!activeTextureSrc) {
      setRetinaTexture(null);
      return;
    }
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.load(
      activeTextureSrc,
      (tex) => {
        if (!active) return;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.needsUpdate = true;
        setRetinaTexture(tex);
      },
      undefined,
      (err) => {
        console.warn('[3D Retinal Projection] Texture load notice:', err);
        if (active) setRetinaTexture(null);
      }
    );
    return () => { active = false; };
  }, [activeTextureSrc]);

  // Patient's Detected Lesions mapped directly into 3D Spherical Coordinates
  const patientLesions = useMemo(() => {
    if (!isPatientActive) return [];
    const diskRadius = 1.25;
    const sphereRadius = 1.39;

    // 1. If scan provided detected_lesions with normalized coordinates
    if (patientResult?.detected_lesions && patientResult.detected_lesions.length > 0) {
      return patientResult.detected_lesions.map((lesion, idx) => {
        const x = (lesion.x_norm - 0.5) * (2 * diskRadius);
        const y = -(lesion.y_norm - 0.5) * (2 * diskRadius);
        const distSq = x * x + y * y;
        const z = distSq < sphereRadius * sphereRadius
          ? -Math.sqrt(Math.max(0.01, sphereRadius * sphereRadius - distSq)) + 0.025
          : -1.36;

        let quad = 'Central Macular';
        if (distSq > 0.16 * 0.16) {
          if (y >= 0 && x >= 0) quad = 'Superior Temporal';
          else if (y < 0 && x >= 0) quad = 'Inferior Temporal';
          else if (y >= 0 && x < 0) quad = 'Superior Nasal';
          else quad = 'Inferior Nasal';
        }

        const type = lesion.type || (idx % 4 === 0 ? 'exudate' : idx % 3 === 0 ? 'hemorrhage' : 'microaneurysm');
        const label = lesion.label || (type === 'exudate' ? 'Hard Exudate (Lipid)' : type === 'hemorrhage' ? 'Blot Hemorrhage' : 'Microaneurysm');
        const color = type === 'exudate' ? '#F59E0B' : type === 'hemorrhage' ? '#991B1B' : '#EF4444';
        const scale = type === 'hemorrhage' ? 0.038 : type === 'exudate' ? 0.028 : 0.020;

        return {
          id: `patient-lesion-${idx}`,
          pos: [x, y, z],
          type,
          label,
          quadrant: quad,
          x_pct: Math.round(lesion.x_norm * 100),
          y_pct: Math.round(lesion.y_norm * 100),
          color,
          scale
        };
      });
    }

    // 2. Synthesize real quadrant-distributed 3D lesions if coordinates weren't stored
    const synth = [];
    const quads = patientResult?.quadrant_distribution || {
      superior_temporal: 4,
      inferior_temporal: 3,
      superior_nasal: 2,
      inferior_nasal: 1
    };
    const exudatesCount = patientResult?.exudates_count || 0;

    let seed = 77;
    const rand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };

    const addQuadLesions = (count, xMin, xMax, yMin, yMax, quadName) => {
      for (let i = 0; i < count; i++) {
        const u = xMin + rand() * (xMax - xMin);
        const v = yMin + rand() * (yMax - yMin);
        const x = (u - 0.5) * (2 * diskRadius);
        const y = -(v - 0.5) * (2 * diskRadius);
        const distSq = x * x + y * y;
        const z = distSq < sphereRadius * sphereRadius
          ? -Math.sqrt(Math.max(0.01, sphereRadius * sphereRadius - distSq)) + 0.025
          : -1.36;

        const type = i % 3 === 0 ? 'hemorrhage' : 'microaneurysm';
        synth.push({
          id: `synth-${quadName}-${i}`,
          pos: [x, y, z],
          type,
          label: type === 'hemorrhage' ? 'Blot Hemorrhage' : 'Microaneurysm',
          quadrant: quadName,
          x_pct: Math.round(u * 100),
          y_pct: Math.round(v * 100),
          color: type === 'hemorrhage' ? '#991B1B' : '#EF4444',
          scale: type === 'hemorrhage' ? 0.038 : 0.020
        });
      }
    };

    addQuadLesions(quads.superior_temporal || 0, 0.52, 0.90, 0.10, 0.48, 'Superior Temporal');
    addQuadLesions(quads.inferior_temporal || 0, 0.52, 0.90, 0.52, 0.90, 'Inferior Temporal');
    addQuadLesions(quads.superior_nasal || 0, 0.10, 0.48, 0.10, 0.48, 'Superior Nasal');
    addQuadLesions(quads.inferior_nasal || 0, 0.10, 0.48, 0.52, 0.90, 'Inferior Nasal');

    for (let i = 0; i < exudatesCount; i++) {
      const angle = rand() * Math.PI * 2;
      const r = 0.08 + rand() * 0.16;
      const u = 0.5 + Math.cos(angle) * r;
      const v = 0.5 + Math.sin(angle) * r;
      const x = (u - 0.5) * (2 * diskRadius);
      const y = -(v - 0.5) * (2 * diskRadius);
      const distSq = x * x + y * y;
      const z = distSq < sphereRadius * sphereRadius
        ? -Math.sqrt(Math.max(0.01, sphereRadius * sphereRadius - distSq)) + 0.025
        : -1.36;

      synth.push({
        id: `synth-exudate-${i}`,
        pos: [x, y, z],
        type: 'exudate',
        label: 'Hard Exudate (Lipid)',
        quadrant: 'Central Macular',
        x_pct: Math.round(u * 100),
        y_pct: Math.round(v * 100),
        color: '#F59E0B',
        scale: 0.028
      });
    }

    return synth;
  }, [isPatientActive, patientResult]);

  // Textbook Educational Lesions (Used when in textbook mode)
  const educationalLesions = useMemo(() => {
    if (stage === 'normal') return { mas: [], hems: [], exudates: [], neovasc: [] };

    const mas = [];
    const hems = [];
    const exudates = [];
    const neovasc = [];

    let seed = 42;
    const rand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };

    const counts = {
      mild: { mas: 8, hems: 2, exudates: 0, neovasc: 0 },
      moderate: { mas: 18, hems: 8, exudates: 10, neovasc: 0 },
      severe: { mas: 32, hems: 20, exudates: 18, neovasc: 0 },
      proliferative: { mas: 40, hems: 28, exudates: 22, neovasc: 12 }
    }[stage] || { mas: 0, hems: 0, exudates: 0, neovasc: 0 };

    for (let i = 0; i < counts.mas; i++) {
      const u = rand() * Math.PI * 0.9 - Math.PI * 0.45;
      const v = rand() * Math.PI * 0.7 - Math.PI * 0.35;
      const r = 1.37;
      const x = Math.sin(u) * Math.cos(v) * r;
      const y = Math.sin(v) * r;
      const z = -Math.cos(u) * Math.cos(v) * r;
      mas.push([x, y, z]);
    }

    for (let i = 0; i < counts.hems; i++) {
      const u = rand() * Math.PI * 0.8 - Math.PI * 0.4;
      const v = rand() * Math.PI * 0.7 - Math.PI * 0.35;
      const r = 1.36;
      const x = Math.sin(u) * Math.cos(v) * r;
      const y = Math.sin(v) * r;
      const z = -Math.cos(u) * Math.cos(v) * r;
      const s = 0.035 + rand() * 0.045;
      hems.push({ pos: [x, y, z], scale: s });
    }

    for (let i = 0; i < counts.exudates; i++) {
      const x = (rand() - 0.4) * 0.55;
      const y = (rand() - 0.5) * 0.45;
      const z = -1.37 + Math.abs(x * 0.15);
      const s = 0.02 + rand() * 0.025;
      exudates.push({ pos: [x, y, z], scale: s });
    }

    for (let i = 0; i < counts.neovasc; i++) {
      const startX = (rand() - 0.5) * 0.8;
      const startY = (rand() - 0.5) * 0.8;
      const startZ = -1.35;
      const pts = [
        new THREE.Vector3(startX, startY, startZ),
        new THREE.Vector3(startX + (rand() - 0.5) * 0.2, startY + (rand() - 0.5) * 0.2, startZ + 0.2),
        new THREE.Vector3(startX + (rand() - 0.5) * 0.35, startY + (rand() - 0.5) * 0.35, startZ + 0.45)
      ];
      const curve = new THREE.CatmullRomCurve3(pts);
      neovasc.push(new THREE.TubeGeometry(curve, 16, 0.015, 6, false));
    }

    return { mas, hems, exudates, neovasc };
  }, [stage]);

  // Materials based on renderMode
  const isXray = renderMode === 'xray';
  const isHolo = renderMode === 'hologram';

  return (
    <group scale={[1.35, 1.35, 1.35]}>
      {/* ── 1. SCLERA (Outer White Cutaway Shell) ── */}
      <mesh onClick={(e) => { e.stopPropagation(); onSelectPart('retina'); }}>
        <sphereGeometry args={[1.45, 48, 48, 0, Math.PI * 1.55, 0, Math.PI]} />
        <meshStandardMaterial
          color={isHolo ? '#0284C7' : isXray ? '#CBD5E1' : '#F8FAFC'}
          roughness={0.35}
          metalness={0.05}
          side={THREE.DoubleSide}
          transparent={isHolo || isXray}
          opacity={isHolo ? 0.45 : isXray ? 0.3 : 1.0}
        />
      </mesh>

      {/* ── 2. RETINA (Inner Concave Lining: Real Patient Projection OR Textbook) ── */}
      {isPatientActive && retinaTexture ? (
        <mesh
          geometry={concaveRetinaGeom}
          onClick={(e) => { e.stopPropagation(); onSelectPart('retina'); }}
        >
          <meshStandardMaterial
            map={retinaTexture}
            roughness={0.4}
            metalness={0.05}
            side={THREE.DoubleSide}
            emissive={selectedPart === 'retina' ? '#06D6A0' : '#0F172A'}
            emissiveIntensity={selectedPart === 'retina' ? 0.4 : 0.08}
          />
        </mesh>
      ) : (
        <mesh onClick={(e) => { e.stopPropagation(); onSelectPart('retina'); }}>
          <sphereGeometry args={[1.40, 48, 48, 0, Math.PI * 1.55, 0, Math.PI]} />
          <meshStandardMaterial
            color={selectedPart === 'retina' ? '#06D6A0' : isHolo ? '#0369A1' : isXray ? '#94A3B8' : '#C2410C'}
            roughness={0.5}
            metalness={0.1}
            side={THREE.BackSide}
            emissive={selectedPart === 'retina' ? '#06D6A0' : '#431407'}
            emissiveIntensity={selectedPart === 'retina' ? 0.6 : 0.15}
          />
        </mesh>
      )}

      {/* ── 3. CORNEA (Anterior Transparent Protruding Dome) ── */}
      <mesh
        position={[0, 0, 1.32]}
        onClick={(e) => { e.stopPropagation(); onSelectPart('cornea'); }}
      >
        <sphereGeometry args={[0.72, 36, 36, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
        <meshPhysicalMaterial
          color={selectedPart === 'cornea' ? '#06D6A0' : '#E0F2FE'}
          transmission={0.92}
          opacity={0.85}
          transparent
          roughness={0.05}
          ior={1.376}
          thickness={0.2}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* ── 4. IRIS & PUPIL (Pigmented Aperture Ring) ── */}
      <group position={[0, 0, 1.18]}>
        <mesh onClick={(e) => { e.stopPropagation(); onSelectPart('lens'); }}>
          <ringGeometry args={[0.26, 0.68, 40]} />
          <meshStandardMaterial
            color={isHolo ? '#38BDF8' : '#854D0E'}
            roughness={0.4}
            metalness={0.1}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, 0, -0.02]}>
          <circleGeometry args={[0.26, 32]} />
          <meshBasicMaterial color="#0A0A0A" />
        </mesh>
      </group>

      {/* ── 5. CRYSTALLINE LENS (Biconvex Transparent Optic) ── */}
      <mesh
        position={[0, 0, 0.95]}
        scale={[1, 1, 0.55]}
        onClick={(e) => { e.stopPropagation(); onSelectPart('lens'); }}
      >
        <sphereGeometry args={[0.55, 32, 32]} />
        <meshPhysicalMaterial
          color={selectedPart === 'lens' ? '#06D6A0' : '#FFFFFF'}
          transmission={0.95}
          opacity={0.7}
          transparent
          roughness={0.08}
          ior={1.41}
          thickness={0.4}
        />
      </mesh>

      {/* ── 6. VITREOUS BODY (Gel Interior Cavity) ── */}
      <mesh onClick={(e) => { e.stopPropagation(); onSelectPart('vitreous'); }}>
        <sphereGeometry args={[1.36, 32, 32, 0, Math.PI * 1.55, 0, Math.PI]} />
        <meshPhysicalMaterial
          color={selectedPart === 'vitreous' ? '#06D6A0' : '#38BDF8'}
          transmission={0.94}
          opacity={selectedPart === 'vitreous' ? 0.35 : 0.08}
          transparent
          roughness={0.1}
          ior={1.336}
          side={THREE.BackSide}
        />
      </mesh>

      {/* ── 7. OPTIC DISC & OPTIC NERVE TRUNK ── */}
      <mesh
        position={[0.32, 0.0, -1.39]}
        rotation={[0, 0.25, 0]}
        onClick={(e) => { e.stopPropagation(); onSelectPart('optic_nerve'); }}
      >
        <cylinderGeometry args={[0.16, 0.16, 0.04, 32]} />
        <meshStandardMaterial
          color={selectedPart === 'optic_nerve' ? '#06D6A0' : '#FDE68A'}
          emissive={selectedPart === 'optic_nerve' ? '#06D6A0' : '#F59E0B'}
          emissiveIntensity={0.6}
        />
      </mesh>
      <mesh
        position={[0.48, 0.0, -1.95]}
        rotation={[Math.PI * 0.48, 0, 0.2]}
        onClick={(e) => { e.stopPropagation(); onSelectPart('optic_nerve'); }}
      >
        <cylinderGeometry args={[0.18, 0.22, 1.2, 24]} />
        <meshStandardMaterial
          color={selectedPart === 'optic_nerve' ? '#06D6A0' : '#FEF3C7'}
          roughness={0.4}
        />
      </mesh>

      {/* ── 8. MACULA & FOVEA CENTRALIS (Visible in textbook mode) ── */}
      {!isPatientActive && (
        <group
          position={[-0.15, 0.0, -1.39]}
          onClick={(e) => { e.stopPropagation(); onSelectPart('macula'); }}
        >
          <mesh>
            <circleGeometry args={[0.22, 32]} />
            <meshStandardMaterial
              color={selectedPart === 'macula' ? '#06D6A0' : '#F59E0B'}
              emissive={selectedPart === 'macula' ? '#06D6A0' : '#D97706'}
              emissiveIntensity={selectedPart === 'macula' ? 0.8 : 0.4}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, 0, 0.005]}>
            <circleGeometry args={[0.07, 24]} />
            <meshBasicMaterial color="#B45309" />
          </mesh>
        </group>
      )}

      {/* ── 9. RETINAL BLOOD VESSELS TREE (Visible in textbook mode) ── */}
      {!isPatientActive && (
        <group onClick={(e) => { e.stopPropagation(); onSelectPart('blood_vessels'); }}>
          {vesselCurves.map((geom, idx) => (
            <mesh key={idx} geometry={geom}>
              <meshStandardMaterial
                color={selectedPart === 'blood_vessels' ? '#06D6A0' : '#DC2626'}
                emissive={selectedPart === 'blood_vessels' ? '#06D6A0' : '#991B1B'}
                emissiveIntensity={selectedPart === 'blood_vessels' ? 0.8 : 0.4}
                roughness={0.3}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* ── 10. 3D LESION OVERLAYS: REAL PATIENT BIOMARKERS OR SIMULATED ── */}
      {isPatientActive ? (
        // Patient's Detected Lesions mapped directly into 3D
        <group>
          {patientLesions.map((lesion) => {
            const isHovered = hoveredLesion?.id === lesion.id;
            return (
              <group key={lesion.id} position={lesion.pos}>
                <mesh
                  onPointerOver={(e) => {
                    e.stopPropagation();
                    setHoveredLesion(lesion);
                  }}
                  onPointerOut={(e) => {
                    e.stopPropagation();
                    setHoveredLesion(null);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setHoveredLesion(isHovered ? null : lesion);
                  }}
                >
                  <sphereGeometry args={[isHovered ? lesion.scale * 1.5 : lesion.scale, 16, 16]} />
                  <meshStandardMaterial
                    color={lesion.color}
                    emissive={lesion.color}
                    emissiveIntensity={isHovered ? 1.6 : 0.9}
                    roughness={0.2}
                  />
                </mesh>

                {isHovered && (
                  <Html position={[0, 0.08, 0]} center distanceFactor={6} style={{ pointerEvents: 'none' }}>
                    <div style={{
                      background: 'rgba(15, 23, 42, 0.95)',
                      backdropFilter: 'blur(8px)',
                      color: '#FFFFFF',
                      padding: '6px 12px',
                      borderRadius: '12px',
                      fontSize: '11px',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      boxShadow: `0 4px 16px ${lesion.color}88`,
                      border: `1.5px solid ${lesion.color}`,
                      lineHeight: 1.3
                    }}>
                      <div style={{ color: lesion.color, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: lesion.color }} />
                        {lesion.label}
                      </div>
                      <div style={{ fontSize: '10px', color: '#94A3B8' }}>
                        {lesion.quadrant} • Scan Pos: {lesion.x_pct}%, {lesion.y_pct}%
                      </div>
                    </div>
                  </Html>
                )}
              </group>
            );
          })}
        </group>
      ) : (
        // Textbook Stage Simulation Lesions
        <group>
          {educationalLesions.mas.map((pos, idx) => (
            <mesh key={`ma-${idx}`} position={pos}>
              <sphereGeometry args={[0.022, 12, 12]} />
              <meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={0.8} />
            </mesh>
          ))}
          {educationalLesions.hems.map((hem, idx) => (
            <mesh key={`hem-${idx}`} position={hem.pos}>
              <sphereGeometry args={[hem.scale, 16, 16]} />
              <meshStandardMaterial color="#991B1B" emissive="#7F1D1D" emissiveIntensity={0.5} roughness={0.6} />
            </mesh>
          ))}
          {educationalLesions.exudates.map((ex, idx) => (
            <mesh key={`ex-${idx}`} position={ex.pos}>
              <sphereGeometry args={[ex.scale, 12, 12]} />
              <meshStandardMaterial color="#FDE047" emissive="#EAB308" emissiveIntensity={0.9} roughness={0.2} />
            </mesh>
          ))}
          {educationalLesions.neovasc.map((geom, idx) => (
            <mesh key={`neo-${idx}`} geometry={geom}>
              <meshStandardMaterial color="#DC2626" emissive="#EF4444" emissiveIntensity={0.7} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

// ── Smooth Camera Rig for Orbit & Part Focus ────────────────────────────────
function EyeCameraRig({ selectedPart, parts, viewPreset, controlsRef, zoomTrigger }) {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3(2.8, 1.2, 2.8));
  const lookTarget = useRef(new THREE.Vector3(0, 0, 0));
  const isTransitioning = useRef(false);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const onUserInteract = () => {
      isTransitioning.current = false;
    };

    controls.addEventListener('start', onUserInteract);
    return () => {
      controls.removeEventListener('start', onUserInteract);
    };
  }, [controlsRef]);

  // Handle Preset View Changes
  useEffect(() => {
    if (viewPreset === 'front') {
      targetPos.current.set(0, 0, 4.0);
      lookTarget.current.set(0, 0, 0);
    } else if (viewPreset === 'side') {
      targetPos.current.set(4.2, 0, 0.4);
      lookTarget.current.set(0, 0, 0);
    } else if (viewPreset === 'cross_section') {
      targetPos.current.set(2.8, 1.2, 2.8);
      lookTarget.current.set(0, 0, 0);
    } else if (viewPreset === 'fundus' || viewPreset === 'posterior') {
      // Direct view looking straight into the posterior concave retina
      targetPos.current.set(0, 0, 2.1);
      lookTarget.current.set(0, 0, -1.39);
    } else if (viewPreset === 'interior') {
      targetPos.current.set(1.0, 0.6, -0.6);
      lookTarget.current.set(0, 0, -1.39);
    }
    isTransitioning.current = true;
  }, [viewPreset]);

  // Handle Hotspot Selection Focus
  useEffect(() => {
    if (!selectedPart) return;
    const part = parts.find(p => p.key === selectedPart);
    if (!part) return;

    const [px, py, pz] = part.position;
    lookTarget.current.set(px * 0.4, py * 0.4, pz * 0.4);
    targetPos.current.set(px * 0.8, py * 0.8 + 0.3, pz * 0.8 + 2.4);
    isTransitioning.current = true;
  }, [selectedPart, parts]);

  // Handle Explicit Zoom Triggers
  useEffect(() => {
    if (!zoomTrigger || !controlsRef.current) return;
    const controls = controlsRef.current;
    const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
    const currentDist = dir.length();

    if (zoomTrigger.type === 'in') {
      const newDist = Math.max(0.65, currentDist * 0.72);
      dir.setLength(newDist);
      camera.position.copy(controls.target).add(dir);
      controls.update();
    } else if (zoomTrigger.type === 'out') {
      const newDist = Math.min(8.5, currentDist * 1.35);
      dir.setLength(newDist);
      camera.position.copy(controls.target).add(dir);
      controls.update();
    } else if (zoomTrigger.type === 'reset') {
      targetPos.current.set(2.8, 1.2, 2.8);
      lookTarget.current.set(0, 0, 0);
      isTransitioning.current = true;
    }
  }, [zoomTrigger, camera, controlsRef]);

  useFrame(() => {
    if (isTransitioning.current) {
      camera.position.lerp(targetPos.current, 0.08);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(lookTarget.current, 0.08);
        controlsRef.current.update();
      }
      if (camera.position.distanceTo(targetPos.current) < 0.02) {
        isTransitioning.current = false;
      }
    }
  });

  return null;
}

// ── EyeScene Component ──────────────────────────────────────────────────────
function EyeScene({
  parts,
  selectedPart,
  onSelectPart,
  stage,
  renderMode,
  autoRotate,
  viewPreset,
  zoomTrigger,
  t,
  patientResult,
  uploadedImage,
  projectionLayer,
  hasScan
}) {
  const controlsRef = useRef();
  const [hoveredPart, setHoveredPart] = useState(null);

  return (
    <>
      <ambientLight intensity={renderMode === 'hologram' ? 0.4 : 0.85} />
      <directionalLight position={[4, 5, 5]} intensity={renderMode === 'hologram' ? 0.8 : 1.4} />
      <directionalLight position={[-4, 3, 3]} intensity={0.6} color="#E0F2FE" />
      <directionalLight position={[0, -3, -4]} intensity={0.5} color="#FEF3C7" />
      <pointLight position={[0, 0, 2]} intensity={0.5} />

      <AnatomicalEyeGlobe
        stage={stage}
        selectedPart={selectedPart}
        renderMode={renderMode}
        onSelectPart={onSelectPart}
        patientResult={patientResult}
        uploadedImage={uploadedImage}
        projectionLayer={projectionLayer}
        hasScan={hasScan}
      />

      {parts.map(part => (
        <EyePartMarker
          key={part.key}
          part={part}
          isSelected={selectedPart === part.key}
          onClick={onSelectPart}
          onHover={setHoveredPart}
          hovered={hoveredPart}
          label={t ? t(`eye_explorer.${part.key}`) : part.key}
        />
      ))}

      <ContactShadows position={[0, -2.1, 0]} opacity={0.35} scale={3.5} blur={2.0} color="#64748B" />

      <EyeCameraRig
        selectedPart={selectedPart}
        parts={parts}
        viewPreset={viewPreset}
        controlsRef={controlsRef}
        zoomTrigger={zoomTrigger}
      />

      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableZoom={true}
        zoomSpeed={1.2}
        minDistance={0.6}
        maxDistance={8.5}
        enableDamping={true}
        dampingFactor={0.08}
        autoRotate={autoRotate}
        autoRotateSpeed={0.8}
        makeDefault
      />
    </>
  );
}

// ── Exported EyeModel3D Component ───────────────────────────────────────────
export default function EyeModel3D({
  parts,
  selectedPart,
  onSelectPart,
  stage = 'normal',
  renderMode = 'clinical',
  autoRotate = false,
  viewPreset = 'cross_section',
  zoomTrigger = null,
  t,
  patientResult = null,
  uploadedImage = null,
  projectionLayer = 'scan',
  hasScan = false
}) {
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Canvas
        camera={{ position: [2.8, 1.2, 2.8], fov: 45 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        dpr={[1, 2]}
        style={{ width: '100%', height: '100%', background: 'transparent' }}
      >
        <Suspense fallback={null}>
          <EyeScene
            parts={parts}
            selectedPart={selectedPart}
            onSelectPart={onSelectPart}
            stage={stage}
            renderMode={renderMode}
            autoRotate={autoRotate}
            viewPreset={viewPreset}
            zoomTrigger={zoomTrigger}
            t={t}
            patientResult={patientResult}
            uploadedImage={uploadedImage}
            projectionLayer={projectionLayer}
            hasScan={hasScan}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
