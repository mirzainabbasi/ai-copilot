import {
  AccumulativeShadows,
  RandomizedLight,
  ContactShadows,
  Grid,
  Environment,
  GizmoHelper,
  GizmoViewport,
} from '@react-three/drei';

const FLOOR_Y = -1.52;

/**
 * Studio lighting, HDRI, contact + accumulative ground shadows,
 * dark reflective floor, and engineering grid for CAD visualization.
 */
export default function IndustrialCadRig({ children, compact = false, showGizmo = true }) {
  const accFrames = compact ? 28 : 42;
  const gridFade = compact ? 18 : 28;

  return (
    <>
      <color attach="background" args={['#05070c']} />

      <hemisphereLight args={['#e2e8f0', '#1e293b']} intensity={0.45} />
      <ambientLight intensity={0.06} color="#cbd5e1" />

      <directionalLight
        position={[14, 22, 10]}
        intensity={2.8}
        color="#fffaf4"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={0.5}
        shadow-camera-far={48}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.00028}
        shadow-normalBias={0.025}
      />

      <directionalLight position={[-10, 6, -8]} intensity={0.45} color="#d4dce6" />
      <directionalLight position={[6, 8, -14]} intensity={0.25} color="#94a3b8" />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, 0]} receiveShadow>
        <planeGeometry args={[56, 56]} />
        <meshStandardMaterial
          color="#0a0e16"
          metalness={0.52}
          roughness={0.62}
          envMapIntensity={0.7}
        />
      </mesh>

      <AccumulativeShadows
        temporal
        frames={accFrames}
        blend={Math.max(28, accFrames)}
        scale={18}
        position={[0, FLOOR_Y + 0.025, 0]}
        opacity={0.62}
        color="#020408"
        toneMapped
      >
        <RandomizedLight
          amount={compact ? 6 : 9}
          position={[7, 11, 5]}
          radius={4.5}
          intensity={1.75}
          bias={0.0009}
          mapSize={compact ? 768 : 1024}
        />
      </AccumulativeShadows>

      <ContactShadows
        position={[0, FLOOR_Y + 0.015, 0]}
        opacity={0.5}
        scale={18}
        blur={2.8}
        far={9}
        color="#000000"
      />

      <Grid
        position={[0, FLOOR_Y + 0.002, 0]}
        args={[compact ? 14 : 22, 22]}
        cellSize={0.25}
        cellThickness={0.65}
        cellColor="#1c3555"
        sectionSize={1}
        sectionThickness={1.05}
        sectionColor="#3d4f63"
        fadeDistance={gridFade}
        fadeStrength={1}
        infiniteGrid
        followCamera={false}
      />

      <Environment preset="studio" resolution={1024} />

      {children}

      {showGizmo && (
        <GizmoHelper alignment="bottom-right" margin={[compact ? 56 : 72, compact ? 56 : 72]}>
          <GizmoViewport
            axisColors={['#c24141', '#2d8a54', '#2563be']}
            labelColor="#f1f5f9"
          />
        </GizmoHelper>
      )}
    </>
  );
}

export { FLOOR_Y };
