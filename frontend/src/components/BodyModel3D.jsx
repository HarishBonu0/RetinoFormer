/**
 * BodyModel3D - Backwards-compatible proxy forwarding to the upgraded 3D Anatomy Engine
 */
import React from 'react';
import AnatomyModel3D from './anatomy/AnatomyModel3D';
import { ANATOMICAL_ORGANS } from './anatomy/anatomyData';

export default function BodyModel3D({
  organs = ANATOMICAL_ORGANS,
  selectedOrgan = 'heart',
  onSelectOrgan,
  renderMode = 'clinical',
  autoRotate = false,
  viewPreset = 'front',
  showLabels = true,
  t,
}) {
  return (
    <AnatomyModel3D
      organs={organs}
      selectedOrganId={selectedOrgan}
      highlightedOrganIds={[selectedOrgan]}
      onSelectOrgan={onSelectOrgan}
      renderMode={renderMode}
      autoRotate={autoRotate}
      viewPreset={viewPreset}
      showLabels={showLabels}
      layerStates={{
        skin: { visible: true, opacity: 0.28 },
        organs: { visible: true, opacity: 1.0 },
        circulatory: { visible: true, opacity: 0.95 },
        nervous: { visible: true, opacity: 0.9 },
        skeletal: { visible: true, opacity: 0.65 },
      }}
    />
  );
}

export { AnatomyModel3D };
