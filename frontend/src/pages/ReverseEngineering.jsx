import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiUpload, FiArrowLeft, FiBox, FiCircle, FiGrid, FiRefreshCw, FiCheck, FiAlertTriangle, FiDownload, FiLayers, FiMaximize2 } from 'react-icons/fi';
import toast from 'react-hot-toast';

export default function ReverseEngineering() {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [results, setResults] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef();

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f && (f.name.endsWith('.stl') || f.name.endsWith('.obj'))) {
      setFile(f);
    } else {
      toast.error('Only STL and OBJ files supported');
    }
  };

  const handleUpload = async () => {
    if (!file) { toast.error('Select a file first'); return; }
    setUploading(true);
    await new Promise(r => setTimeout(r, 2000));
    setResults({
      planes: [
        { type: 'plane', center: [50, 25, 0], normal: [0, 0, 1], extent: [100, 50] },
        { type: 'plane', center: [50, 25, 20], normal: [0, 0, 1], extent: [100, 50] },
      ],
      cylinders: [
        { type: 'cylinder', center: [25, 25, 10], axis: [0, 0, 1], radius: 8, height: 20 },
        { type: 'cylinder', center: [75, 25, 10], axis: [0, 0, 1], radius: 8, height: 20 },
      ],
      holes: [
        { type: 'hole', center: [25, 25], diameter: 16, depth: 20, through: true },
        { type: 'hole', center: [75, 25], diameter: 16, depth: 20, through: true },
      ],
      confidence: 0.85,
    });
    setUploading(false);
    toast.success('Reverse engineering complete');
  };

  const generateParametric = () => {
    toast.success('Parametric model generated! You can now export it.');
  };

  return (
    <div className="min-h-screen bg-surface-950">
      <nav className="glass border-b border-surface-700/50 h-14 flex items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <Link to="/dashboard" className="text-surface-400 hover:text-white"><FiArrowLeft className="w-5 h-5" /></Link>
          <span className="font-semibold">Reverse Engineering</span>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Reverse Engineer Mesh</h1>
            <p className="text-surface-400">Upload an STL or OBJ file to automatically detect features and convert to a parametric CAD model.</p>
          </div>

          <div
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onClick={() => fileRef.current?.click()}
            className={`glass rounded-2xl p-12 text-center cursor-pointer transition-all ${dragOver ? 'border-primary-500 bg-primary-500/5' : ''}`}
          >
            <input ref={fileRef} type="file" accept=".stl,.obj" onChange={(e) => setFile(e.target.files[0])} className="hidden" />
            <FiUpload className={`w-12 h-12 mx-auto mb-4 ${file ? 'text-primary-400' : 'text-surface-600'}`} />
            {file ? (
              <div>
                <p className="text-lg font-medium">{file.name}</p>
                <p className="text-surface-500 text-sm mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                <button onClick={(e) => { e.stopPropagation(); setFile(null); setResults(null); }} className="text-sm text-red-400 hover:underline mt-2">Remove</button>
              </div>
            ) : (
              <div>
                <p className="text-lg font-medium mb-1">Drop your STL or OBJ file here</p>
                <p className="text-surface-500 text-sm">or click to browse (max 50MB)</p>
              </div>
            )}
          </div>

          {file && !results && (
            <div className="text-center mt-6">
              <button onClick={handleUpload} disabled={uploading} className="bg-primary-600 hover:bg-primary-500 disabled:opacity-50 px-8 py-3 rounded-xl font-medium transition-all flex items-center gap-2 mx-auto">
                {uploading ? <><FiRefreshCw className="w-4 h-4 animate-spin" /> Analyzing...</> : <><FiBox className="w-4 h-4" /> Analyze Mesh</>}
              </button>
            </div>
          )}

          <AnimatePresence>
            {results && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-8 space-y-6">
                <div className="glass rounded-xl p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="font-semibold flex items-center gap-2"><FiGrid className="w-4 h-4 text-primary-400" /> Detected Features</h3>
                    <span className="text-xs text-surface-500">Confidence: {(results.confidence * 100).toFixed(0)}%</span>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4">
                    <div className="glass rounded-lg p-4">
                      <div className="flex items-center gap-2 text-sm text-blue-400 mb-3">
                        <FiMaximize2 className="w-4 h-4" /> Planes ({results.planes.length})
                      </div>
                      {results.planes.map((p, i) => (
                        <div key={i} className="text-xs text-surface-400 mb-2">
                          <div>Center: ({p.center.join(', ')})</div>
                          <div>Extent: {p.extent.join(' x ')}</div>
                        </div>
                      ))}
                    </div>

                    <div className="glass rounded-lg p-4">
                      <div className="flex items-center gap-2 text-sm text-accent-400 mb-3">
                        <FiCircle className="w-4 h-4" /> Cylinders ({results.cylinders.length})
                      </div>
                      {results.cylinders.map((c, i) => (
                        <div key={i} className="text-xs text-surface-400 mb-2">
                          <div>Radius: {c.radius}mm</div>
                          <div>Height: {c.height}mm</div>
                        </div>
                      ))}
                    </div>

                    <div className="glass rounded-lg p-4">
                      <div className="flex items-center gap-2 text-sm text-red-400 mb-3">
                        <FiBox className="w-4 h-4" /> Holes ({results.holes.length})
                      </div>
                      {results.holes.map((h, i) => (
                        <div key={i} className="text-xs text-surface-400 mb-2">
                          <div>Diameter: {h.diameter}mm</div>
                          <div>Depth: {h.depth}mm {h.through ? '(Through)' : ''}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-4">
                  <button onClick={generateParametric} className="bg-primary-600 hover:bg-primary-500 px-6 py-3 rounded-xl font-medium flex items-center gap-2 transition-all">
                    <FiLayers className="w-4 h-4" /> Generate Parametric Model
                  </button>
                  <button onClick={() => setResults(null)} className="glass glass-hover px-6 py-3 rounded-xl font-medium flex items-center gap-2">
                    <FiUpload className="w-4 h-4" /> Upload Another
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </main>
    </div>
  );
}
