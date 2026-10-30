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

// ── Realistic 3D Anatomical Eye Globe & Cutaway ──────────────────────────────
function AnatomicalEyeGlobe({ stage, selectedPart, renderMode, onSelectPart }) {
  // Retinal Blood Vessels Curve Geometries
  const vesselCurves = useMemo(() => {
    // Generate realistic branching vascular arcades curving on the posterior hemisphere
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

  // Disease Microvascular Lesions in 3D (Microaneurysms, Hard Exudates, Hemorrhages, Neovascularization)
  const lesions = useMemo(() => {
    if (stage === 'normal') return { mas: [], hems: [], exudates: [], neovasc: [] };

    const mas = [];
    const hems = [];
    const exudates = [];
    const neovasc = [];

    // Deterministic pseudo-random seed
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

    // Generate Microaneurysms (Red pinpoint spherical nodes hugging posterior retina)
    for (let i = 0; i < counts.mas; i++) {
      const u = rand() * Math.PI * 0.9 - Math.PI * 0.45;
      const v = rand() * Math.PI * 0.7 - Math.PI * 0.35;
      const r = 1.37;
      const x = Math.sin(u) * Math.cos(v) * r;
      const y = Math.sin(v) * r;
      const z = -Math.cos(u) * Math.cos(v) * r;
      mas.push([x, y, z]);
    }

    // Generate Hemorrhages (Larger irregular blot & flame lesions)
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

    // Generate Hard Exudates (Waxy yellow lipid deposits clustered around fovea)
    for (let i = 0; i < counts.exudates; i++) {
      // Concentrated around macula (x ~ 0.0, y ~ 0.0, z ~ -1.38)
      const x = (rand() - 0.4) * 0.55;
      const y = (rand() - 0.5) * 0.45;
      const z = -1.37 + Math.abs(x * 0.15);
      const s = 0.02 + rand() * 0.025;
      exudates.push({ pos: [x, y, z], scale: s });
    }

    // Generate Neovascularization fronds in Proliferative DR (Growing inwards into vitreous cavity)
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
      <mesh
        onClick={(e) => { e.stopPropagation(); onSelectPart('retina'); }}
      >
        {/* Partial sphere creating anatomical cross-section window */}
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

      {/* ── 2. RETINA (Inner Concave Lining of Posterior Hemisphere) ── */}
      <mesh
        onClick={(e) => { e.stopPropagation(); onSelectPart('retina'); }}
      >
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
          ior={1.376} // Exact optical refractive index of human cornea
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
        {/* Central Pupil Hole Depth */}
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
          ior={1.41} // Lens refractive index
          thickness={0.4}
        />
      </mesh>

      {/* ── 6. VITREOUS BODY (Gel Interior Cavity) ── */}
      <mesh
        onClick={(e) => { e.stopPropagation(); onSelectPart('vitreous'); }}
      >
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
      {/* Optic Disc indentation on posterior pole */}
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
      {/* Retrobulbar Optic Nerve Tube heading to Brain */}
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

      {/* ── 8. MACULA & FOVEA CENTRALIS ── */}
      <group
        position={[-0.15, 0.0, -1.39]}
        onClick={(e) => { e.stopPropagation(); onSelectPart('macula'); }}
      >
        {/* Macula Lutea Yellow Zone */}
        <mesh>
          <circleGeometry args={[0.22, 32]} />
          <meshStandardMaterial
            color={selectedPart === 'macula' ? '#06D6A0' : '#F59E0B'}
            emissive={selectedPart === 'macula' ? '#06D6A0' : '#D97706'}
            emissiveIntensity={selectedPart === 'macula' ? 0.8 : 0.4}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Central Foveal Depression */}
        <mesh position={[0, 0, 0.005]}>
          <circleGeometry args={[0.07, 24]} />
          <meshBasicMaterial color="#B45309" />
        </mesh>
      </group>

      {/* ── 9. RETINAL BLOOD VESSELS TREE ── */}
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

      {/* ── 10. 3D RETINOPATHY LESION OVERLAYS ── */}
      {/* Microaneurysms (Red beads) */}
      {lesions.mas.map((pos, idx) => (
        <mesh key={`ma-${idx}`} position={pos}>
          <sphereGeometry args={[0.022, 12, 12]} />
          <meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={0.8} />
        </mesh>
      ))}

      {/* Hemorrhages (Flame / Blot lesions) */}
      {lesions.hems.map((hem, idx) => (
        <mesh key={`hem-${idx}`} position={hem.pos}>
          <sphereGeometry args={[hem.scale, 16, 16]} />
          <meshStandardMaterial color="#991B1B" emissive="#7F1D1D" emissiveIntensity={0.5} roughness={0.6} />
        </mesh>
      ))}

      {/* Hard Exudates (Waxy yellow lipid deposits) */}
      {lesions.exudates.map((ex, idx) => (
        <mesh key={`ex-${idx}`} position={ex.pos}>
          <sphereGeometry args={[ex.scale, 12, 12]} />
          <meshStandardMaterial color="#FDE047" emissive="#EAB308" emissiveIntensity={0.9} roughness={0.2} />
        </mesh>
      ))}

      {/* Neovascularization Fronds (Proliferative DR) */}
      {lesions.neovasc.map((geom, idx) => (
        <mesh key={`neo-${idx}`} geometry={geom}>
          <meshStandardMaterial color="#DC2626" emissive="#EF4444" emissiveIntensity={0.7} />
        </mesh>
      ))}
    </group>
  );
}

// ── Smooth Camera Rig for Orbit & Part Focus ────────────────────────────────
function EyeCameraRig({ selectedPart, parts, viewPreset, controlsRef, zoomTrigger }) {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3(2.8, 1.2, 2.8));
  const lookTarget = useRef(new THREE.Vector3(0, 0, 0));
  const isTransitioning = useRef(false);

  // Attach listener to cancel auto-lerp as soon as user touches or scrolls OrbitControls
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
      targetPos.current.set(0, 0, 4.2);
      lookTarget.current.set(0, 0, 0);
    } else if (viewPreset === 'side') {
      targetPos.current.set(4.2, 0, 0.4);
      lookTarget.current.set(0, 0, 0);
    } else if (viewPreset === 'cross_section') {
      targetPos.current.set(2.8, 1.2, 2.8);
      lookTarget.current.set(0, 0, 0);
    } else if (viewPreset === 'posterior') {
      targetPos.current.set(0, 0, -4.2);
      lookTarget.current.set(0, 0, 0);
    } else if (viewPreset === 'interior') {
      targetPos.current.set(1.4, 0.8, -1.4);
      lookTarget.current.set(0, 0, -1.0);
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

  // Handle Explicit Zoom In / Zoom Out Triggers
  useEffect(() => {
    if (!zoomTrigger || !controlsRef.current) return;
    const controls = controlsRef.current;
    const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
    const currentDist = dir.length();

    if (zoomTrigger.type === 'in') {
      // Zoom in towards target center (down to min 0.6)
      const newDist = Math.max(0.65, currentDist * 0.72);
      dir.setLength(newDist);
      camera.position.copy(controls.target).add(dir);
      controls.update();
    } else if (zoomTrigger.type === 'out') {
      // Zoom out away from target center (up to max 8.5)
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

  // Frame update: ONLY lerp camera when transitioning, otherwise leave OrbitControls 100% free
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
  t
}) {
  const controlsRef = useRef();
  const [hoveredPart, setHoveredPart] = useState(null);

  return (
    <>
      {/* Studio Ophthalmic Lighting */}
      <ambientLight intensity={renderMode === 'hologram' ? 0.4 : 0.85} />
      <directionalLight position={[4, 5, 5]} intensity={renderMode === 'hologram' ? 0.8 : 1.4} />
      <directionalLight position={[-4, 3, 3]} intensity={0.6} color="#E0F2FE" />
      <directionalLight position={[0, -3, -4]} intensity={0.5} color="#FEF3C7" />
      <pointLight position={[0, 0, 2]} intensity={0.5} />

      {/* 3D Anatomical Eye Globe */}
      <AnatomicalEyeGlobe
        stage={stage}
        selectedPart={selectedPart}
        renderMode={renderMode}
        onSelectPart={onSelectPart}
      />

      {/* Interactive Hotspot Markers */}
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

      {/* Studio Floor Contact Shadow */}
      <ContactShadows position={[0, -2.1, 0]} opacity={0.35} scale={3.5} blur={2.0} color="#64748B" />

      {/* Camera Rig & Orbit Controls */}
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
  t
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
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
