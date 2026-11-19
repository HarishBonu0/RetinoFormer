import React, { useRef, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, Html } from '@react-three/drei';
import * as THREE from 'three';

// ── Concentric Radar Pulse for Highlighted Organ ─────────────────────────────
function OrganPulseHalo({ color, scale = 1 }) {
  const r1 = useRef();
  const r2 = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * 2.0;
    const p1 = (t % 2) / 2;
    const p2 = ((t + 1.0) % 2) / 2;

    if (r1.current) {
      const s = (1 + p1 * 1.8) * scale;
      r1.current.scale.set(s, s, s);
      r1.current.material.opacity = Math.max(0, (1 - p1) * 0.7);
    }
    if (r2.current) {
      const s = (1 + p2 * 1.8) * scale;
      r2.current.scale.set(s, s, s);
      r2.current.material.opacity = Math.max(0, (1 - p2) * 0.45);
    }
  });

  return (
    <group>
      <mesh ref={r1}>
        <ringGeometry args={[0.08, 0.12, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.6} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={r2}>
        <ringGeometry args={[0.08, 0.12, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

// ── 3D Floating Organ Label ──────────────────────────────────────────────────
function OrganFloatingLabel({ name, riskLevel, color, position }) {
  return (
    <Html position={position} center distanceFactor={8} style={{ pointerEvents: 'none', userSelect: 'none' }}>
      <div
        style={{
          background: 'rgba(7, 11, 20, 0.88)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          border: `1.5px solid ${color}`,
          boxShadow: `0 8px 24px rgba(0,0,0,0.5), 0 0 16px ${color}55`,
          color: '#F8FAFC',
          padding: '6px 12px',
          borderRadius: '24px',
          fontSize: '11px',
          fontWeight: 700,
          letterSpacing: '0.03em',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          whiteSpace: 'nowrap',
          transform: 'translateY(-20px)',
          transition: 'all 0.2s ease',
        }}
      >
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            backgroundColor: color,
            boxShadow: `0 0 10px ${color}`,
          }}
        />
        <span>{name}</span>
        {riskLevel && (
          <span
            style={{
              fontSize: '9px',
              padding: '2px 6px',
              borderRadius: '10px',
              background: `${color}25`,
              color: color,
              border: `1px solid ${color}40`,
            }}
          >
            {riskLevel}
          </span>
        )}
      </div>
    </Html>
  );
}

// ── 1. Brain & Cerebrum ──────────────────────────────────────────────────────
function BrainMesh({ isSelected, isHovered, isHighlighted, organ, onSelect, onHover }) {
  const ref = useRef();
  const color = organ.color;

  useFrame(({ clock }) => {
    if (ref.current && (isSelected || isHighlighted)) {
      const t = clock.getElapsedTime() * 3.0;
      const s = 1.0 + Math.sin(t) * 0.03;
      ref.current.scale.set(s, s, s);
    }
  });

  return (
    <group
      ref={ref}
      position={organ.position}
      onClick={(e) => { e.stopPropagation(); onSelect(organ.id); }}
      onPointerOver={(e) => { e.stopPropagation(); onHover(organ.id); }}
      onPointerOut={(e) => { e.stopPropagation(); onHover(null); }}
      cursor="pointer"
    >
      {/* Left Hemisphere */}
      <mesh position={[-0.07, 0.02, 0]}>
        <sphereGeometry args={[0.13, 32, 24]} />
        <meshStandardMaterial
          color={isSelected ? '#C4B5FD' : isHovered ? '#A78BFA' : color}
          emissive={color}
          emissiveIntensity={isSelected ? 1.4 : isHovered ? 0.9 : isHighlighted ? 0.6 : 0.25}
          roughness={0.35}
          metalness={0.1}
        />
      </mesh>
      {/* Right Hemisphere */}
      <mesh position={[0.07, 0.02, 0]}>
        <sphereGeometry args={[0.13, 32, 24]} />
        <meshStandardMaterial
          color={isSelected ? '#C4B5FD' : isHovered ? '#A78BFA' : color}
          emissive={color}
          emissiveIntensity={isSelected ? 1.4 : isHovered ? 0.9 : isHighlighted ? 0.6 : 0.25}
          roughness={0.35}
          metalness={0.1}
        />
      </mesh>
      {/* Cerebellum */}
      <mesh position={[0.0, -0.09, -0.06]}>
        <sphereGeometry args={[0.08, 24, 20]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 1.2 : 0.3}
          roughness={0.4}
        />
      </mesh>
      {/* Brainstem */}
      <mesh position={[0.0, -0.16, -0.02]}>
        <cylinderGeometry args={[0.035, 0.03, 0.12, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 1.0 : 0.25}
        />
      </mesh>
      {isSelected && <OrganPulseHalo color={color} scale={1.8} />}
    </group>
  );
}

// ── 2. Eyes & Optic Pathway ──────────────────────────────────────────────────
function EyesMesh({ isSelected, isHovered, isHighlighted, organ, onSelect, onHover }) {
  const color = organ.color;
  return (
    <group
      position={organ.position}
      onClick={(e) => { e.stopPropagation(); onSelect(organ.id); }}
      onPointerOver={(e) => { e.stopPropagation(); onHover(organ.id); }}
      onPointerOut={(e) => { e.stopPropagation(); onHover(null); }}
      cursor="pointer"
    >
      {/* Left Eye Globe */}
      <group position={[-0.10, 0, 0]}>
        <mesh>
          <sphereGeometry args={[0.048, 24, 24]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.1} metalness={0.05} />
        </mesh>
        {/* Iris / Retina */}
        <mesh position={[0, 0, 0.04]}>
          <cylinderGeometry args={[0.022, 0.022, 0.01, 16]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={isSelected ? 1.6 : 0.8} />
        </mesh>
      </group>
      {/* Right Eye Globe */}
      <group position={[0.10, 0, 0]}>
        <mesh>
          <sphereGeometry args={[0.048, 24, 24]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.1} metalness={0.05} />
        </mesh>
        {/* Iris / Retina */}
        <mesh position={[0, 0, 0.04]}>
          <cylinderGeometry args={[0.022, 0.022, 0.01, 16]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={isSelected ? 1.6 : 0.8} />
        </mesh>
      </group>
      {isSelected && <OrganPulseHalo color={color} scale={1.6} />}
    </group>
  );
}

// ── 3. Heart & Coronary Circulation ──────────────────────────────────────────
function HeartMesh({ isSelected, isHovered, isHighlighted, organ, onSelect, onHover }) {
  const ref = useRef();
  const color = organ.color;

  useFrame(({ clock }) => {
    if (ref.current) {
      // Anatomical heartbeat double-pulse: Lub-dub
      const t = (clock.getElapsedTime() * 1.3) % 1;
      let beat = 1.0;
      if (t < 0.12) beat = 1.0 + Math.sin((t / 0.12) * Math.PI) * (isSelected ? 0.14 : 0.07);
      else if (t > 0.18 && t < 0.30) beat = 1.0 + Math.sin(((t - 0.18) / 0.12) * Math.PI) * (isSelected ? 0.09 : 0.04);
      ref.current.scale.set(beat, beat, beat);
    }
  });

  return (
    <group
      ref={ref}
      position={organ.position}
      onClick={(e) => { e.stopPropagation(); onSelect(organ.id); }}
      onPointerOver={(e) => { e.stopPropagation(); onHover(organ.id); }}
      onPointerOut={(e) => { e.stopPropagation(); onHover(null); }}
      cursor="pointer"
    >
      {/* Ventricular Muscular Mass (Tilted slightly to left) */}
      <mesh position={[0, 0, 0]} rotation={[0, 0, -0.22]}>
        <coneGeometry args={[0.11, 0.22, 24]} rotation={[Math.PI, 0, 0]} />
        <meshStandardMaterial
          color={isSelected ? '#FDA4AF' : isHovered ? '#FB7185' : '#E11D48'}
          emissive={color}
          emissiveIntensity={isSelected ? 1.5 : isHovered ? 0.9 : isHighlighted ? 0.65 : 0.3}
          roughness={0.3}
          metalness={0.1}
        />
      </mesh>
      {/* Atria (Superior Chambers) */}
      <mesh position={[-0.04, 0.09, 0]}>
        <sphereGeometry args={[0.075, 20, 20]} />
        <meshStandardMaterial color="#BE123C" emissive={color} emissiveIntensity={isSelected ? 1.2 : 0.25} />
      </mesh>
      <mesh position={[0.04, 0.09, 0]}>
        <sphereGeometry args={[0.075, 20, 20]} />
        <meshStandardMaterial color="#BE123C" emissive={color} emissiveIntensity={isSelected ? 1.2 : 0.25} />
      </mesh>
      {/* Aortic Arch rising superiorly */}
      <mesh position={[0.02, 0.16, 0.02]} rotation={[0, 0, 0.4]}>
        <torusGeometry args={[0.065, 0.028, 16, 24, Math.PI * 0.8]} />
        <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={0.5} roughness={0.25} />
      </mesh>
      {/* Superior Vena Cava (Blue) */}
      <mesh position={[0.08, 0.15, -0.01]}>
        <cylinderGeometry args={[0.024, 0.024, 0.10, 16]} />
        <meshStandardMaterial color="#0284C7" emissive="#0284C7" emissiveIntensity={0.35} />
      </mesh>
      {isSelected && <OrganPulseHalo color={color} scale={1.8} />}
    </group>
  );
}

// ── 4. Lungs & Bronchial Tree ────────────────────────────────────────────────
function LungsMesh({ isSelected, isHovered, isHighlighted, organ, onSelect, onHover }) {
  const ref = useRef();
  const color = organ.color;

  useFrame(({ clock }) => {
    if (ref.current) {
      // Gentle respiratory expansion
      const t = clock.getElapsedTime() * 0.9;
      const breath = 1.0 + Math.sin(t) * 0.035;
      ref.current.scale.set(breath, breath, breath);
    }
  });

  return (
    <group
      ref={ref}
      position={organ.position}
      onClick={(e) => { e.stopPropagation(); onSelect(organ.id); }}
      onPointerOver={(e) => { e.stopPropagation(); onHover(organ.id); }}
      onPointerOut={(e) => { e.stopPropagation(); onHover(null); }}
      cursor="pointer"
    >
      {/* Trachea */}
      <mesh position={[0, 0.18, 0.02]}>
        <cylinderGeometry args={[0.032, 0.032, 0.22, 16]} />
        <meshStandardMaterial color="#94A3B8" roughness={0.3} metalness={0.1} />
      </mesh>

      {/* Left Lung (2 Lobes with Cardiac Notch) */}
      <mesh position={[-0.24, 0.02, 0]} rotation={[0, 0.15, 0.08]}>
        <capsuleGeometry args={[0.11, 0.28, 16, 24]} />
        <meshStandardMaterial
          color={isSelected ? '#BAE6FD' : isHovered ? '#7DD3FC' : color}
          emissive={color}
          emissiveIntensity={isSelected ? 1.3 : isHovered ? 0.8 : isHighlighted ? 0.55 : 0.2}
          transparent
          opacity={0.88}
          roughness={0.4}
        />
      </mesh>

      {/* Right Lung (3 Lobes) */}
      <mesh position={[0.24, 0.02, 0]} rotation={[0, -0.15, -0.08]}>
        <capsuleGeometry args={[0.12, 0.30, 16, 24]} />
        <meshStandardMaterial
          color={isSelected ? '#BAE6FD' : isHovered ? '#7DD3FC' : color}
          emissive={color}
          emissiveIntensity={isSelected ? 1.3 : isHovered ? 0.8 : isHighlighted ? 0.55 : 0.2}
          transparent
          opacity={0.88}
          roughness={0.4}
        />
      </mesh>
      {isSelected && <OrganPulseHalo color={color} scale={2.5} />}
    </group>
  );
}

// ── 5. Liver & Gallbladder ───────────────────────────────────────────────────
function LiverMesh({ isSelected, isHovered, isHighlighted, organ, onSelect, onHover }) {
  const color = organ.color;
  return (
    <group
      position={organ.position}
      onClick={(e) => { e.stopPropagation(); onSelect(organ.id); }}
      onPointerOver={(e) => { e.stopPropagation(); onHover(organ.id); }}
      onPointerOut={(e) => { e.stopPropagation(); onHover(null); }}
      cursor="pointer"
    >
      {/* Large Right Lobe */}
      <mesh position={[0.02, 0, 0]} rotation={[0.1, 0, -0.2]}>
        <coneGeometry args={[0.16, 0.26, 20]} rotation={[Math.PI * 0.7, 0, 0]} />
        <meshStandardMaterial
          color={isSelected ? '#FDE68A' : isHovered ? '#F59E0B' : '#B45309'}
          emissive={color}
          emissiveIntensity={isSelected ? 1.4 : isHovered ? 0.85 : isHighlighted ? 0.6 : 0.25}
          roughness={0.35}
        />
      </mesh>
      {/* Smaller Left Lobe */}
      <mesh position={[-0.14, 0.03, 0.02]} rotation={[0, 0, 0.35]}>
        <sphereGeometry args={[0.09, 20, 20]} />
        <meshStandardMaterial
          color={isSelected ? '#FDE68A' : isHovered ? '#F59E0B' : '#92400E'}
          emissive={color}
          emissiveIntensity={isSelected ? 1.3 : 0.2}
          roughness={0.35}
        />
      </mesh>
      {isSelected && <OrganPulseHalo color={color} scale={1.8} />}
    </group>
  );
}

// ── 6. Stomach ───────────────────────────────────────────────────────────────
function StomachMesh({ isSelected, isHovered, isHighlighted, organ, onSelect, onHover }) {
  const color = organ.color;
  return (
    <group
      position={organ.position}
      onClick={(e) => { e.stopPropagation(); onSelect(organ.id); }}
      onPointerOver={(e) => { e.stopPropagation(); onHover(organ.id); }}
      onPointerOut={(e) => { e.stopPropagation(); onHover(null); }}
      cursor="pointer"
    >
      {/* J-Shaped Gastric Body */}
      <mesh position={[0, 0, 0]} rotation={[0.2, 0.3, -0.6]}>
        <torusGeometry args={[0.11, 0.065, 18, 24, Math.PI * 0.9]} />
        <meshStandardMaterial
          color={isSelected ? '#FED7AA' : isHovered ? '#FB923C' : '#EA580C'}
          emissive={color}
          emissiveIntensity={isSelected ? 1.4 : isHovered ? 0.85 : isHighlighted ? 0.55 : 0.25}
          roughness={0.35}
        />
      </mesh>
      {isSelected && <OrganPulseHalo color={color} scale={1.7} />}
    </group>
  );
}

// ── 7. Pancreas ──────────────────────────────────────────────────────────────
function PancreasMesh({ isSelected, isHovered, isHighlighted, organ, onSelect, onHover }) {
  const color = organ.color;
  return (
    <group
      position={organ.position}
      onClick={(e) => { e.stopPropagation(); onSelect(organ.id); }}
      onPointerOver={(e) => { e.stopPropagation(); onHover(organ.id); }}
      onPointerOut={(e) => { e.stopPropagation(); onHover(null); }}
      cursor="pointer"
    >
      {/* Elongated Gland: Head, Body, Tail extending toward spleen */}
      <mesh position={[0, 0, 0]} rotation={[0, 0, 0.35]}>
        <capsuleGeometry args={[0.042, 0.22, 16, 20]} />
        <meshStandardMaterial
          color={isSelected ? '#FEF08A' : isHovered ? '#FCD34D' : '#EAB308'}
          emissive={color}
          emissiveIntensity={isSelected ? 1.5 : isHovered ? 0.9 : isHighlighted ? 0.65 : 0.3}
          roughness={0.4}
        />
      </mesh>
      {isSelected && <OrganPulseHalo color={color} scale={1.6} />}
    </group>
  );
}

// ── 8. Both Kidneys & Renal Vessels ──────────────────────────────────────────
function KidneysMesh({ isSelected, isHovered, isHighlighted, organ, onSelect, onHover }) {
  const color = organ.color;
  return (
    <group
      position={organ.position}
      onClick={(e) => { e.stopPropagation(); onSelect(organ.id); }}
      onPointerOver={(e) => { e.stopPropagation(); onHover(organ.id); }}
      onPointerOut={(e) => { e.stopPropagation(); onHover(null); }}
      cursor="pointer"
    >
      {/* Left Kidney (T12-L3, slightly higher) */}
      <group position={[-0.24, 0.05, 0]}>
        <mesh rotation={[0, 0, -0.2]}>
          <capsuleGeometry args={[0.065, 0.12, 18, 24]} />
          <meshStandardMaterial
            color={isSelected ? '#FDE68A' : isHovered ? '#F59E0B' : '#B45309'}
            emissive={color}
            emissiveIntensity={isSelected ? 1.5 : isHovered ? 0.9 : isHighlighted ? 0.65 : 0.3}
            roughness={0.3}
          />
        </mesh>
        {/* Adrenal Gland Cap */}
        <mesh position={[0, 0.11, 0]}>
          <coneGeometry args={[0.045, 0.04, 16]} />
          <meshStandardMaterial color="#EAB308" emissive="#EAB308" emissiveIntensity={0.4} />
        </mesh>
        {/* Renal Artery Branch (Red) */}
        <mesh position={[0.11, -0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 0.12, 12]} />
          <meshStandardMaterial color="#EF4444" />
        </mesh>
        {/* Ureter descending */}
        <mesh position={[-0.01, -0.15, 0]} rotation={[0, 0, 0.05]}>
          <cylinderGeometry args={[0.008, 0.008, 0.18, 8]} />
          <meshStandardMaterial color="#FDE047" opacity={0.8} transparent />
        </mesh>
      </group>

      {/* Right Kidney (Slightly lower due to liver) */}
      <group position={[0.24, -0.02, 0]}>
        <mesh rotation={[0, 0, 0.2]}>
          <capsuleGeometry args={[0.065, 0.12, 18, 24]} />
          <meshStandardMaterial
            color={isSelected ? '#FDE68A' : isHovered ? '#F59E0B' : '#B45309'}
            emissive={color}
            emissiveIntensity={isSelected ? 1.5 : isHovered ? 0.9 : isHighlighted ? 0.65 : 0.3}
            roughness={0.3}
          />
        </mesh>
        {/* Adrenal Gland Cap */}
        <mesh position={[0, 0.11, 0]}>
          <coneGeometry args={[0.045, 0.04, 16]} />
          <meshStandardMaterial color="#EAB308" emissive="#EAB308" emissiveIntensity={0.4} />
        </mesh>
        {/* Renal Artery Branch (Red) */}
        <mesh position={[-0.11, -0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 0.12, 12]} />
          <meshStandardMaterial color="#EF4444" />
        </mesh>
        {/* Ureter descending */}
        <mesh position={[0.01, -0.15, 0]} rotation={[0, 0, -0.05]}>
          <cylinderGeometry args={[0.008, 0.008, 0.18, 8]} />
          <meshStandardMaterial color="#FDE047" opacity={0.8} transparent />
        </mesh>
      </group>
      {isSelected && <OrganPulseHalo color={color} scale={2.4} />}
    </group>
  );
}

// ── 9. Intestines & Enteric System ───────────────────────────────────────────
function IntestinesMesh({ isSelected, isHovered, isHighlighted, organ, onSelect, onHover }) {
  const color = organ.color;
  return (
    <group
      position={organ.position}
      onClick={(e) => { e.stopPropagation(); onSelect(organ.id); }}
      onPointerOver={(e) => { e.stopPropagation(); onHover(organ.id); }}
      onPointerOut={(e) => { e.stopPropagation(); onHover(null); }}
      cursor="pointer"
    >
      {/* Central Small Intestine Coils */}
      <mesh position={[0, -0.03, 0.02]}>
        <sphereGeometry args={[0.16, 24, 20]} />
        <meshStandardMaterial
          color={isSelected ? '#FBCFE8' : isHovered ? '#F472B6' : '#DB2777'}
          emissive={color}
          emissiveIntensity={isSelected ? 1.3 : isHovered ? 0.8 : isHighlighted ? 0.5 : 0.2}
          roughness={0.45}
        />
      </mesh>
      {/* Surrounding Large Colon Frame (Arching over small bowel) */}
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.36, 16]} rotation={[0, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#BE185D" roughness={0.4} />
      </mesh>
      <mesh position={[-0.18, -0.06, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.32, 16]} />
        <meshStandardMaterial color="#BE185D" roughness={0.4} />
      </mesh>
      <mesh position={[0.18, -0.06, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.32, 16]} />
        <meshStandardMaterial color="#BE185D" roughness={0.4} />
      </mesh>
      {isSelected && <OrganPulseHalo color={color} scale={2.2} />}
    </group>
  );
}

// ── 10. Circulatory & Vascular System ─────────────────────────────────────────
function VascularSystem3D({ isSelected, isHovered, isHighlighted, organ, onSelect, onHover, visible }) {
  if (!visible) return null;
  const color = organ.color;

  return (
    <group
      onClick={(e) => { e.stopPropagation(); onSelect(organ.id); }}
      onPointerOver={(e) => { e.stopPropagation(); onHover(organ.id); }}
      onPointerOut={(e) => { e.stopPropagation(); onHover(null); }}
      cursor="pointer"
    >
      {/* Descending Aorta (Arterial Red) */}
      <mesh position={[-0.03, 0.45, 0.03]}>
        <cylinderGeometry args={[0.022, 0.02, 1.4, 16]} />
        <meshStandardMaterial
          color="#EF4444"
          emissive="#EF4444"
          emissiveIntensity={isSelected ? 1.4 : isHovered ? 0.9 : 0.4}
          roughness={0.2}
        />
      </mesh>

      {/* Inferior Vena Cava (Venous Blue) */}
      <mesh position={[0.03, 0.45, 0.03]}>
        <cylinderGeometry args={[0.025, 0.023, 1.4, 16]} />
        <meshStandardMaterial
          color="#0284C7"
          emissive="#0284C7"
          emissiveIntensity={isSelected ? 1.2 : isHovered ? 0.8 : 0.35}
          roughness={0.25}
        />
      </mesh>

      {/* Common Carotid Arteries (Ascending to Brain) */}
      <mesh position={[-0.06, 1.62, 0.04]}>
        <cylinderGeometry args={[0.014, 0.016, 0.42, 12]} />
        <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0.06, 1.62, 0.04]}>
        <cylinderGeometry args={[0.014, 0.016, 0.42, 12]} />
        <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={0.5} />
      </mesh>

      {/* Iliac & Femoral Arteries (Descending into Pelvis & Thighs) */}
      <mesh position={[-0.18, -0.65, 0.02]} rotation={[0, 0, -0.18]}>
        <cylinderGeometry args={[0.016, 0.012, 1.0, 12]} />
        <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0.18, -0.65, 0.02]} rotation={[0, 0, 0.18]}>
        <cylinderGeometry args={[0.016, 0.012, 1.0, 12]} />
        <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={0.4} />
      </mesh>

      {/* Tibial Vessels into Feet */}
      <mesh position={[-0.17, -1.60, 0.02]}>
        <cylinderGeometry args={[0.010, 0.008, 0.95, 8]} />
        <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0.17, -1.60, 0.02]}>
        <cylinderGeometry args={[0.010, 0.008, 0.95, 8]} />
        <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={0.35} />
      </mesh>

      {isSelected && <OrganPulseHalo color={color} scale={3.0} />}
    </group>
  );
}

// ── 11. Nervous System & Spinal Cord ─────────────────────────────────────────
function NervousSystem3D({ isSelected, isHovered, isHighlighted, organ, onSelect, onHover, visible }) {
  if (!visible) return null;
  const color = organ.color;

  return (
    <group
      onClick={(e) => { e.stopPropagation(); onSelect(organ.id); }}
      onPointerOver={(e) => { e.stopPropagation(); onHover(organ.id); }}
      onPointerOut={(e) => { e.stopPropagation(); onHover(null); }}
      cursor="pointer"
    >
      {/* Spinal Cord running down the vertebral column */}
      <mesh position={[0, 0.95, -0.06]}>
        <cylinderGeometry args={[0.018, 0.014, 1.75, 16]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#38BDF8"
          emissiveIntensity={isSelected ? 1.6 : isHovered ? 1.1 : 0.6}
          roughness={0.2}
        />
      </mesh>

      {/* Brachial Plexus (Neural branches to arms) */}
      <mesh position={[-0.32, 1.25, 0.02]} rotation={[0, 0, 0.65]}>
        <cylinderGeometry args={[0.010, 0.006, 0.45, 8]} />
        <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0.32, 1.25, 0.02]} rotation={[0, 0, -0.65]}>
        <cylinderGeometry args={[0.010, 0.006, 0.45, 8]} />
        <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={0.5} />
      </mesh>

      {/* Sciatic Nerves (Branching down legs) */}
      <mesh position={[-0.14, -0.65, -0.04]} rotation={[0, 0, -0.16]}>
        <cylinderGeometry args={[0.012, 0.008, 1.1, 8]} />
        <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0.14, -0.65, -0.04]} rotation={[0, 0, 0.16]}>
        <cylinderGeometry args={[0.012, 0.008, 1.1, 8]} />
        <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={0.5} />
      </mesh>
      {isSelected && <OrganPulseHalo color={color} scale={2.8} />}
    </group>
  );
}

// ── 12. Skeletal Framework ───────────────────────────────────────────────────
function SkeletalSystem3D({ visible }) {
  if (!visible) return null;

  return (
    <group position={[0, 0, 0]}>
      {/* Cranium Outline */}
      <mesh position={[0, 2.10, 0.05]}>
        <sphereGeometry args={[0.22, 24, 20]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.4} metalness={0.05} wireframe />
      </mesh>

      {/* Spinal Column Vertebrae */}
      {Array.from({ length: 18 }).map((_, i) => (
        <mesh key={i} position={[0, 1.70 - i * 0.075, -0.05]}>
          <boxGeometry args={[0.075, 0.045, 0.065]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.5} />
        </mesh>
      ))}

      {/* Ribcage Framework (12 Rib pairs) */}
      {Array.from({ length: 9 }).map((_, i) => (
        <group key={i} position={[0, 1.45 - i * 0.075, 0.06]}>
          <mesh rotation={[0.15, 0, 0]}>
            <torusGeometry args={[0.28 + i * 0.012, 0.014, 12, 32, Math.PI * 0.95]} rotation={[0, 0, Math.PI * 0.025]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
          </mesh>
        </group>
      ))}

      {/* Sternum (Chest bone) */}
      <mesh position={[0, 1.18, 0.35]}>
        <boxGeometry args={[0.055, 0.36, 0.02]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
      </mesh>

      {/* Pelvis Girdle */}
      <mesh position={[0, 0.02, 0.02]}>
        <torusGeometry args={[0.26, 0.055, 14, 24, Math.PI * 0.8]} rotation={[Math.PI * 0.6, 0, 0]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.4} />
      </mesh>
    </group>
  );
}

// ── 13. Feet / Lower Extremity Focus ─────────────────────────────────────────
function FeetMesh({ isSelected, isHovered, isHighlighted, organ, onSelect, onHover }) {
  const color = organ.color;
  return (
    <group
      position={organ.position}
      onClick={(e) => { e.stopPropagation(); onSelect(organ.id); }}
      onPointerOver={(e) => { e.stopPropagation(); onHover(organ.id); }}
      onPointerOut={(e) => { e.stopPropagation(); onHover(null); }}
      cursor="pointer"
    >
      <mesh position={[-0.10, 0, 0.08]} rotation={[0.2, 0, 0]}>
        <boxGeometry args={[0.11, 0.07, 0.22]} />
        <meshStandardMaterial
          color={isSelected ? '#A7F3D0' : isHovered ? '#6EE7B7' : '#10B981'}
          emissive={color}
          emissiveIntensity={isSelected ? 1.4 : isHovered ? 0.9 : isHighlighted ? 0.6 : 0.25}
          roughness={0.4}
        />
      </mesh>
      <mesh position={[0.10, 0, 0.08]} rotation={[0.2, 0, 0]}>
        <boxGeometry args={[0.11, 0.07, 0.22]} />
        <meshStandardMaterial
          color={isSelected ? '#A7F3D0' : isHovered ? '#6EE7B7' : '#10B981'}
          emissive={color}
          emissiveIntensity={isSelected ? 1.4 : isHovered ? 0.9 : isHighlighted ? 0.6 : 0.25}
          roughness={0.4}
        />
      </mesh>
      {isSelected && <OrganPulseHalo color={color} scale={1.8} />}
    </group>
  );
}

// ── Translucent Outer Skin Shell ─────────────────────────────────────────────
function TranslucentSkinShell({ visible, opacity, renderMode }) {
  const { scene } = useGLTF('/models/human_body.glb');

  const cloned = useMemo(() => {
    const clone = scene.clone();
    clone.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = false;
        child.receiveShadow = true;

        if (renderMode === 'hologram') {
          child.material = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color('#0284C7'),
            emissive: new THREE.Color('#0369A1'),
            emissiveIntensity: 0.35,
            roughness: 0.2,
            metalness: 0.1,
            transparent: true,
            opacity: Math.max(0.12, opacity * 0.7),
            depthWrite: false,
            side: THREE.DoubleSide
          });
        } else if (renderMode === 'xray') {
          child.material = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color('#94A3B8'),
            emissive: new THREE.Color('#475569'),
            emissiveIntensity: 0.25,
            roughness: 0.3,
            transparent: true,
            opacity: Math.max(0.08, opacity * 0.5),
            depthWrite: false,
            side: THREE.DoubleSide
          });
        } else {
          // Premium medical glass/fresnel translucent skin
          child.material = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color('#0EA5E9'),
            emissive: new THREE.Color('#0284C7'),
            emissiveIntensity: 0.12,
            roughness: 0.25,
            metalness: 0.05,
            transmission: 0.85,
            transparent: true,
            opacity: Math.max(0.05, opacity),
            depthWrite: false,
            side: THREE.DoubleSide
          });
        }
      }
    });
    return clone;
  }, [scene, renderMode, opacity]);

  if (!visible || opacity <= 0.02) return null;

  return (
    <group position={[0, 0, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[4.5, 4.5, 4.5]}>
      <primitive object={cloned} />
    </group>
  );
}

// ── Master Human Body Scene Component ────────────────────────────────────────
export default function HumanBodyModel({
  organs,
  selectedOrganId,
  highlightedOrganIds = [],
  hoveredOrganId,
  onSelectOrgan,
  onHoverOrgan,
  layerStates,
  renderMode = 'clinical',
  showLabels = true,
}) {
  const organMap = useMemo(() => {
    const map = {};
    organs.forEach((o) => { map[o.id] = o; });
    return map;
  }, [organs]);

  const activeOrgan = organMap[selectedOrganId] || (hoveredOrganId ? organMap[hoveredOrganId] : null);

  const isSelected = (id) => selectedOrganId === id;
  const isHovered = (id) => hoveredOrganId === id;
  const isHighlighted = (id) => highlightedOrganIds.includes(id);

  return (
    <group position={[0, 0, 0]}>
      {/* ── Outer Translucent Skin Shell ── */}
      <TranslucentSkinShell
        visible={layerStates?.skin?.visible ?? true}
        opacity={layerStates?.skin?.opacity ?? 0.25}
        renderMode={renderMode}
      />

      {/* ── Skeletal System ── */}
      <SkeletalSystem3D visible={layerStates?.skeletal?.visible ?? true} />

      {/* ── Visceral Organs (Toggled together or filtered by system) ── */}
      {(layerStates?.organs?.visible ?? true) && (
        <>
          {organMap.brain && (
            <BrainMesh
              organ={organMap.brain}
              isSelected={isSelected('brain')}
              isHovered={isHovered('brain')}
              isHighlighted={isHighlighted('brain')}
              onSelect={onSelectOrgan}
              onHover={onHoverOrgan}
            />
          )}

          {organMap.eyes && (
            <EyesMesh
              organ={organMap.eyes}
              isSelected={isSelected('eyes')}
              isHovered={isHovered('eyes')}
              isHighlighted={isHighlighted('eyes')}
              onSelect={onSelectOrgan}
              onHover={onHoverOrgan}
            />
          )}

          {organMap.heart && (
            <HeartMesh
              organ={organMap.heart}
              isSelected={isSelected('heart')}
              isHovered={isHovered('heart')}
              isHighlighted={isHighlighted('heart')}
              onSelect={onSelectOrgan}
              onHover={onHoverOrgan}
            />
          )}

          {organMap.lungs && (
            <LungsMesh
              organ={organMap.lungs}
              isSelected={isSelected('lungs')}
              isHovered={isHovered('lungs')}
              isHighlighted={isHighlighted('lungs')}
              onSelect={onSelectOrgan}
              onHover={onHoverOrgan}
            />
          )}

          {organMap.liver && (
            <LiverMesh
              organ={organMap.liver}
              isSelected={isSelected('liver')}
              isHovered={isHovered('liver')}
              isHighlighted={isHighlighted('liver')}
              onSelect={onSelectOrgan}
              onHover={onHoverOrgan}
            />
          )}

          {organMap.stomach && (
            <StomachMesh
              organ={organMap.stomach}
              isSelected={isSelected('stomach')}
              isHovered={isHovered('stomach')}
              isHighlighted={isHighlighted('stomach')}
              onSelect={onSelectOrgan}
              onHover={onHoverOrgan}
            />
          )}

          {organMap.pancreas && (
            <PancreasMesh
              organ={organMap.pancreas}
              isSelected={isSelected('pancreas')}
              isHovered={isHovered('pancreas')}
              isHighlighted={isHighlighted('pancreas')}
              onSelect={onSelectOrgan}
              onHover={onHoverOrgan}
            />
          )}

          {organMap.kidneys && (
            <KidneysMesh
              organ={organMap.kidneys}
              isSelected={isSelected('kidneys')}
              isHovered={isHovered('kidneys')}
              isHighlighted={isHighlighted('kidneys')}
              onSelect={onSelectOrgan}
              onHover={onHoverOrgan}
            />
          )}

          {organMap.intestines && (
            <IntestinesMesh
              organ={organMap.intestines}
              isSelected={isSelected('intestines')}
              isHovered={isHovered('intestines')}
              isHighlighted={isHighlighted('intestines')}
              onSelect={onSelectOrgan}
              onHover={onHoverOrgan}
            />
          )}

          {organMap.feet && (
            <FeetMesh
              organ={organMap.feet}
              isSelected={isSelected('feet')}
              isHovered={isHovered('feet')}
              isHighlighted={isHighlighted('feet')}
              onSelect={onSelectOrgan}
              onHover={onHoverOrgan}
            />
          )}
        </>
      )}

      {/* ── Circulatory / Vascular System ── */}
      {organMap.blood_vessels && (
        <VascularSystem3D
          organ={organMap.blood_vessels}
          isSelected={isSelected('blood_vessels')}
          isHovered={isHovered('blood_vessels')}
          isHighlighted={isHighlighted('blood_vessels')}
          onSelect={onSelectOrgan}
          onHover={onHoverOrgan}
          visible={layerStates?.circulatory?.visible ?? true}
        />
      )}

      {/* ── Nervous System ── */}
      {organMap.nerves && (
        <NervousSystem3D
          organ={organMap.nerves}
          isSelected={isSelected('nerves')}
          isHovered={isHovered('nerves')}
          isHighlighted={isHighlighted('nerves')}
          onSelect={onSelectOrgan}
          onHover={onHoverOrgan}
          visible={layerStates?.nervous?.visible ?? true}
        />
      )}

      {/* ── Floating 3D Tooltip Label for Selected or Hovered Organ ── */}
      {showLabels && activeOrgan && (
        <OrganFloatingLabel
          name={activeOrgan.name}
          riskLevel={activeOrgan.riskLevel}
          color={activeOrgan.color}
          position={[activeOrgan.position[0], activeOrgan.position[1] + 0.22, activeOrgan.position[2] + 0.1]}
        />
      )}
    </group>
  );
}
