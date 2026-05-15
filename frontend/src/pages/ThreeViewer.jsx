import { useState, useEffect, Suspense } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { FiBox, FiRefreshCw, FiDownload, FiGrid, FiArrowLeft, FiEye, FiEyeOff, FiActivity, FiMaximize2, FiMinimize2 } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { cad } from '../services/api';
import STLModel from '../components/three/STLModel';
import IndustrialCadRig from '../components/three/IndustrialCadRig';

function StressHighlight() {
  return (
    <mesh position={[1.2, 0.8, 0.7]} castShadow>
      <sphereGeometry args={[0.15, 24, 24]} />
      <meshStandardMaterial
        color="#dc2626"
        metalness={0.35}
        roughness={0.42}
        emissive="#450a0a"
        emissiveIntensity={0.15}
        transparent={false}
        opacity={1}
      />
    </mesh>
  );
}

export default function ThreeViewer() {
  const { modelId } = useParams();
  const [model, setModel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [showEdges, setShowEdges] = useState(false);
  const [showStress, setShowStress] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);

  useEffect(() => {
    if (modelId) {
      cad.getById(modelId).then((res) => {
        setModel(res.data.model);
        setLoading(false);
      }).catch(() => {
        setLoading(false);
        toast.error('Failed to load model');
      });
    } else {
      setLoading(false);
    }
  }, [modelId]);

  return (
    <div className="h-screen flex flex-col bg-surface-950">
      <nav className="glass border-b border-surface-700/50 h-14 flex items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <Link to="/chat" className="text-surface-400 hover:text-white flex items-center gap-2 text-sm">
            <FiArrowLeft className="w-4 h-4" /> Back
          </Link>
          <span className="text-surface-300 font-medium text-sm">{model?.name || '3D Viewer'}</span>
          {model && (
            <span className="text-surface-500 text-xs">{model.partType} · v{model.version}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setWireframe(!wireframe)} className={`p-2 rounded-lg text-xs flex items-center gap-1.5 ${wireframe ? 'bg-primary-500/20 text-primary-400' : 'text-surface-400 hover:bg-surface-800'}`}>
            {wireframe ? <FiEyeOff className="w-3.5 h-3.5" /> : <FiEye className="w-3.5 h-3.5" />} Wireframe
          </button>
          <button type="button" onClick={() => setShowEdges(!showEdges)} className={`p-2 rounded-lg text-xs flex items-center gap-1.5 ${showEdges ? 'bg-primary-500/20 text-primary-400' : 'text-surface-400 hover:bg-surface-800'}`}>
            <FiGrid className="w-3.5 h-3.5" /> Edges
          </button>
          <button type="button" onClick={() => setShowStress(!showStress)} className={`p-2 rounded-lg text-xs flex items-center gap-1.5 ${showStress ? 'bg-red-500/20 text-red-400' : 'text-surface-400 hover:bg-surface-800'}`}>
            <FiActivity className="w-3.5 h-3.5" /> Stress
          </button>
          <button type="button" onClick={() => setAutoRotate(!autoRotate)} className={`p-2 rounded-lg text-xs ${autoRotate ? 'bg-primary-500/20 text-primary-400' : 'text-surface-400 hover:bg-surface-800'}`}>
            {autoRotate ? <FiMaximize2 className="w-3.5 h-3.5" /> : <FiMinimize2 className="w-3.5 h-3.5" />}
          </button>
          {modelId && (
            <Link to="/chat" className="bg-primary-600 hover:bg-primary-500 px-4 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5">
              <FiDownload className="w-3 h-3" /> Export
            </Link>
          )}
        </div>
      </nav>

      <div className="flex-1 relative">
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex items-center gap-3 text-surface-400"><FiRefreshCw className="w-5 h-5 animate-spin" /> Loading model...</div>
          </div>
        ) : (
          <Canvas
            shadows
            className="touch-none select-none"
            style={{ touchAction: 'none', userSelect: 'none' }}
            dpr={[1, 2]}
            camera={{ position: [6.2, 4.2, 7.5], fov: 42, near: 0.1, far: 200 }}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => {
              gl.toneMapping = THREE.ACESFilmicToneMapping;
              gl.toneMappingExposure = 0.92;
              gl.outputColorSpace = THREE.SRGBColorSpace;
              gl.shadowMap.enabled = true;
              gl.shadowMap.type = THREE.PCFSoftShadowMap;
            }}
          >
            <Suspense fallback={null}>
              <IndustrialCadRig compact={false} showGizmo>
                <OrbitControls
                  makeDefault
                  autoRotate={autoRotate}
                  autoRotateSpeed={0.65}
                  enableDamping
                  dampingFactor={0.06}
                  enableRotate
                  enablePan
                  enableZoom
                  rotateSpeed={0.65}
                  zoomSpeed={0.85}
                      minPolarAngle={0}
                      maxPolarAngle={Math.PI}
                  minDistance={2.5}
                  maxDistance={22}
                />
                <STLModel modelId={modelId} wireframe={wireframe} showEdges={showEdges} reloadKey={0} />
                {showStress && <StressHighlight />}
              </IndustrialCadRig>
            </Suspense>
          </Canvas>
        )}

        <div className="absolute bottom-4 left-4 glass rounded-lg px-4 py-3 text-xs text-surface-400">
          <div className="flex items-center gap-4">
            <span>Rotate: Drag</span>
            <span>Zoom: Scroll</span>
            <span>Pan: Shift+Drag</span>
          </div>
        </div>

        {model?.geometryData && (
          <div className="absolute bottom-4 right-4 glass rounded-lg px-4 py-3 text-xs text-surface-400 space-y-1">
            <div className="text-surface-500 font-medium mb-1">Geometry</div>
            <div>Volume: {model.geometryData.volume?.toFixed(1)} mm&sup3;</div>
            <div>Surface: {model.geometryData.surfaceArea?.toFixed(1)} mm&sup2;</div>
            <div>Vertices: {model.geometryData.vertices}</div>
          </div>
        )}
      </div>
    </div>
  );
}
