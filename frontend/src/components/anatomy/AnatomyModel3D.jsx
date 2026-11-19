import React, { useRef, useEffect, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows, Html } from '@react-three/drei';
import * as THREE from 'three';
import HumanBodyModel from './HumanBodyModel';

// ── Smooth Camera Controller for Preset Views & Organ Focusing ───────────────
function CameraController({ selectedOrgan, viewPreset, controlsRef }) {
  const { camera } = useThree();
  const targetCamPos = useRef(new THREE.Vector3(0, 0, 5.8));
  const targetLookAt = useRef(new THREE.Vector3(0, 0, 0));

  // 1. View Preset Changes
  useEffect(() => {
    if (viewPreset === 'front') {
      targetCamPos.current.set(0, 0.0, 5.8);
      targetLookAt.current.set(0, 0.0, 0);
    } else if (viewPreset === 'back') {
      targetCamPos.current.set(0, 0.0, -5.8);
      targetLookAt.current.set(0, 0.0, 0);
    } else if (viewPreset === 'left') {
      targetCamPos.current.set(-5.8, 0.0, 0);
      targetLookAt.current.set(0, 0.0, 0);
    } else if (viewPreset === 'right') {
      targetCamPos.current.set(5.8, 0.0, 0);
      targetLookAt.current.set(0, 0.0, 0);
    } else if (viewPreset === 'upper') {
      targetCamPos.current.set(0, 1.15, 3.2);
      targetLookAt.current.set(0, 1.15, 0);
    } else if (viewPreset === 'lower') {
      targetCamPos.current.set(0, -0.65, 3.2);
      targetLookAt.current.set(0, -0.65, 0);
    }
  }, [viewPreset]);

  // 2. Organ Focusing (Glide smoothly to frame selected organ)
  useEffect(() => {
    if (!selectedOrgan || !selectedOrgan.cameraPreset) return;
    const [px, py, pz] = selectedOrgan.cameraPreset.position;
    const [tx, ty, tz] = selectedOrgan.cameraPreset.target;
    targetCamPos.current.set(px, py, pz);
    targetLookAt.current.set(tx, ty, tz);
  }, [selectedOrgan]);

  useFrame(() => {
    camera.position.lerp(targetCamPos.current, 0.055);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(targetLookAt.current, 0.055);
      controlsRef.current.update();
    }
  });

  return null;
}

// ── Loading Fallback Spinner ────────────────────────────────────────────────
function AnatomyLoadingFallback() {
  return (
    <Html center>
      <div
        style={{
          background: 'rgba(7, 11, 20, 0.90)',
          border: '1px solid rgba(56, 189, 248, 0.4)',
          backdropFilter: 'blur(16px)',
          padding: '16px 28px',
          borderRadius: '16px',
          color: '#F8FAFC',
          fontSize: '13px',
          fontWeight: 600,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '12px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.6), 0 0 20px rgba(56, 189, 248, 0.25)',
          whiteSpace: 'nowrap',
        }}
      >
        <div
          style={{
            width: 28,
            height: 28,
            border: '3px solid rgba(56, 189, 248, 0.2)',
            borderTopColor: '#38BDF8',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
          }}
        />
        <span>Initializing 3D Anatomy Engine...</span>
      </div>
    </Html>
  );
}

// ── Main Exported AnatomyModel3D Component ───────────────────────────────────
export default function AnatomyModel3D({
  organs,
  selectedOrganId,
  highlightedOrganIds = [],
  hoveredOrganId,
  onSelectOrgan,
  onHoverOrgan,
  layerStates,
  renderMode = 'clinical',
  autoRotate = false,
  viewPreset = 'front',
  showLabels = true,
}) {
  const controlsRef = useRef();
  const selectedOrgan = organs.find((o) => o.id === selectedOrganId);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
      <Canvas
        camera={{ position: [0, 0.0, 5.8], fov: 42 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
        }}
        dpr={[1, 2]}
        style={{ width: '100%', height: '100%', background: 'transparent' }}
      >
        {/* ── Studio Medical Illumination ── */}
        <ambientLight intensity={renderMode === 'hologram' ? 0.4 : 0.65} color="#E0F2FE" />
        <directionalLight position={[4, 6, 6]} intensity={1.3} color="#FFFFFF" castShadow />
        <directionalLight position={[-4, 3, 4]} intensity={0.8} color="#BAE6FD" />
        <directionalLight position={[0, 4, -5]} intensity={0.65} color="#38BDF8" />
        <pointLight position={[0, 0, 3.5]} intensity={0.4} color="#0284C7" />

        <Suspense fallback={<AnatomyLoadingFallback />}>
          {/* Complete 3D Human Anatomy Model */}
          <HumanBodyModel
            organs={organs}
            selectedOrganId={selectedOrganId}
            highlightedOrganIds={highlightedOrganIds}
            hoveredOrganId={hoveredOrganId}
            onSelectOrgan={onSelectOrgan}
            onHoverOrgan={onHoverOrgan}
            layerStates={layerStates}
            renderMode={renderMode}
            showLabels={showLabels}
          />

          {/* Smooth Camera Rig */}
          <CameraController
            selectedOrgan={selectedOrgan}
            viewPreset={viewPreset}
            controlsRef={controlsRef}
          />

          {/* Ground Contact Shadow */}
          <ContactShadows
            position={[0, -2.28, 0]}
            opacity={0.45}
            scale={4.5}
            blur={2.5}
            far={2.0}
            color="#0F172A"
          />

          {/* Orbit Controls */}
          <OrbitControls
            ref={controlsRef}
            enablePan={true}
            enableZoom={true}
            minDistance={1.8}
            maxDistance={8.5}
            minPolarAngle={Math.PI * 0.12}
            maxPolarAngle={Math.PI * 0.88}
            autoRotate={autoRotate}
            autoRotateSpeed={0.7}
            dampingFactor={0.06}
            enableDamping={true}
            makeDefault
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
