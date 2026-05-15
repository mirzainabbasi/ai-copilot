import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Center, Edges, Html } from '@react-three/drei';
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { cad } from '../../services/api';

const FORGED_ALUMINUM = {
  color: '#c8cdd4',
  metalness: 0.92,
  roughness: 0.18,
  clearcoat: 0.3,
  clearcoatRoughness: 0.15,
  envMapIntensity: 1.6,
  ior: 1.52,
  transparent: false,
  opacity: 1,
  depthWrite: true,
  depthTest: true,
  side: THREE.DoubleSide,
  flatShading: false,
};

const MACHINED_STEEL = {
  color: '#7a838c',
  metalness: 0.88,
  roughness: 0.24,
  clearcoat: 0.25,
  clearcoatRoughness: 0.2,
  envMapIntensity: 1.2,
  ior: 1.48,
  transparent: false,
  opacity: 1,
  depthWrite: true,
  depthTest: true,
  side: THREE.DoubleSide,
  flatShading: false,
};

function EmptyPreview({ wireframe }) {
  const ref = useRef();
  useFrame(() => {
    if (ref.current) ref.current.rotation.y += 0.003;
  });

  return (
    <Center>
      <group ref={ref}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[3, 2, 0.4]} />
          <meshPhysicalMaterial {...FORGED_ALUMINUM} wireframe={wireframe} />
        </mesh>
      </group>
    </Center>
  );
}

function StatusLabel({ children, tone = 'surface' }) {
  const toneClass = tone === 'error' ? 'text-red-300 border-red-500/30 bg-red-500/10' : 'text-surface-300 border-surface-600/40 bg-surface-900/85';
  return (
    <Html center pointerEvents="none">
      <div className={`pointer-events-auto rounded-lg border px-3 py-2 text-xs shadow-xl whitespace-nowrap max-w-[min(90vw,22rem)] ${toneClass}`}>
        {children}
      </div>
    </Html>
  );
}

function LoadedMesh({ geometry, wireframe, showEdges }) {
  return (
    <Center precise>
      <mesh geometry={geometry} castShadow receiveShadow frustumCulled>
        <meshPhysicalMaterial {...FORGED_ALUMINUM} wireframe={wireframe} />
        {showEdges && !wireframe && (
          <Edges color="#5a6d80" threshold={18} />
        )}
      </mesh>
    </Center>
  );
}

function normalizeGeometry(geometry) {
  let normalized = geometry.clone();
  try {
    normalized.deleteAttribute('normal');
    normalized = mergeVertices(normalized, 8e-4);
  } catch {
    normalized.computeVertexNormals();
  }
  normalized.computeVertexNormals();
  normalized.computeBoundingBox();

  const box = normalized.boundingBox;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxAxis = Math.max(size.x, size.y, size.z) || 1;
  const scale = 4 / maxAxis;
  normalized.translate(-center.x, -center.y, -center.z);
  normalized.scale(scale, scale, scale);
  normalized.rotateX(-Math.PI / 2);
  normalized.computeBoundingBox();
  normalized.computeBoundingSphere();
  normalized.computeVertexNormals();
  return normalized;
}

/**
 * CAD mesh viewer. Camera orbit is handled by OrbitControls in the parent;
 * the part stays fixed for an engineering-style viewport.
 */
export default function STLModel({
  modelId,
  wireframe = false,
  showEdges = false,
  autoRotate: _meshAutoRotateLegacy = false,
  reloadKey = 0,
}) {
  const [modelData, setModelData] = useState(null);
  const [geometry, setGeometry] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadModel() {
      if (!modelId) {
        setModelData(null);
        setGeometry(null);
        setError('');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');
      setGeometry(null);

      try {
        const [modelResponse, stlResponse] = await Promise.all([
          cad.getById(modelId),
          cad.getStl(modelId),
        ]);

        if (cancelled) return;

        const buf = stlResponse.data;
        if (!buf || buf.byteLength === 0) {
          throw new Error('STL download was empty.');
        }
        const u8 = new Uint8Array(buf);
        const asciiHead = String.fromCharCode(...u8.slice(0, Math.min(5, u8.length)));
        if (asciiHead.startsWith('{') || asciiHead.startsWith('[')) {
          const errJson = JSON.parse(new TextDecoder().decode(u8));
          throw new Error(errJson.error || errJson.message || 'Server returned JSON instead of STL.');
        }

        let parsed;
        try {
          parsed = new STLLoader().parse(buf);
        } catch (parseErr) {
          throw new Error(parseErr?.message || 'STL data could not be parsed.');
        }
        setModelData(modelResponse.data.model);
        setGeometry(normalizeGeometry(parsed));
      } catch (err) {
        if (cancelled) return;
        let apiMsg = err.response?.data?.error;
        if (!apiMsg && err.response?.data && typeof err.response.data.byteLength === 'number') {
          try {
            const txt = new TextDecoder().decode(new Uint8Array(err.response.data).slice(0, 4000));
            const j = JSON.parse(txt);
            apiMsg = j.error || j.message;
          } catch {
            /* ignore */
          }
        }
        if (!apiMsg && typeof err.response?.data === 'string') apiMsg = err.response.data;
        setError(apiMsg || err.message || 'Real STL file is not available for this model.');
        setModelData(null);
        setGeometry(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadModel();

    return () => {
      cancelled = true;
    };
  }, [modelId, reloadKey]);

  useEffect(() => () => {
    if (geometry) geometry.dispose();
  }, [geometry]);

  const modelName = useMemo(() => modelData?.name || 'CAD model', [modelData]);

  if (!modelId) return <EmptyPreview wireframe={wireframe} />;
  if (loading) return <StatusLabel>Loading STL...</StatusLabel>;
  if (error) return <StatusLabel tone="error">{error}</StatusLabel>;
  if (!geometry) return <StatusLabel tone="error">No generated geometry found.</StatusLabel>;

  return <LoadedMesh key={modelName} geometry={geometry} wireframe={wireframe} showEdges={showEdges} />;
}
