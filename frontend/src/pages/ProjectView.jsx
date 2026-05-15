import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiArrowLeft, FiBox, FiEdit2, FiTrash2, FiDownload, FiActivity, FiCheckCircle, FiAlertTriangle, FiPlus, FiSave } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { projects, cad, simulations, exports as exportApi } from '../services/api';
import { MATERIALS, PART_TYPES, MOUNTING_TYPES, EXPORT_FORMATS } from '../utils/constants';

export default function ProjectView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [cadModels, setCadModels] = useState([]);
  const [sims, setSims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editParams, setEditParams] = useState({});

  useEffect(() => {
    const load = async () => {
      try {
        const [projRes, cadRes, simRes] = await Promise.all([
          projects.getById(id),
          cad.listByProject(id),
          simulations.list(),
        ]);
        setProject(projRes.data.project);
        setCadModels(cadRes.data.models || []);
        setSims((simRes.data.simulations || []).filter(s => s.project === id));
        setEditParams(projRes.data.project.engineeringParams || {});
      } catch {
        toast.error('Failed to load project');
        navigate('/dashboard');
      } finally { setLoading(false); }
    };
    load();
  }, [id]);

  const handleSave = async () => {
    try {
      await projects.update(id, { engineeringParams: editParams });
      setProject(prev => ({ ...prev, engineeringParams: editParams }));
      setEditing(false);
      toast.success('Project updated');
    } catch { toast.error('Save failed'); }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this project?')) return;
    try {
      await projects.remove(id);
      toast.success('Project deleted');
      navigate('/dashboard');
    } catch { toast.error('Delete failed'); }
  };

  const handleExport = async (format) => {
    if (!cadModels.length) { toast.error('No CAD models to export'); return; }
    try {
      const { data } = await exportApi.create({ cadModelId: cadModels[0]._id, format });
      toast.success(`Exporting ${format.toUpperCase()}...`);
      window.open(data.downloadUrl, '_blank');
    } catch { toast.error('Export failed'); }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="text-surface-400">Loading...</div></div>;
  }

  const d = editParams?.dimensions || {};
  const ep = project?.engineeringParams || {};

  return (
    <div className="min-h-screen bg-surface-950">
      <nav className="glass border-b border-surface-700/50 h-14 flex items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <Link to="/dashboard" className="text-surface-400 hover:text-white"><FiArrowLeft className="w-5 h-5" /></Link>
          <span className="font-semibold">{project?.name}</span>
          <span className="text-xs text-surface-500 capitalize px-2 py-0.5 rounded-full bg-surface-800">{project?.status}</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setEditing(!editing)} className="text-sm text-surface-400 hover:text-white px-3 py-1.5 rounded-lg glass-hover flex items-center gap-1.5">
            <FiEdit2 className="w-3.5 h-3.5" /> {editing ? 'Cancel' : 'Edit'}
          </button>
          <button onClick={handleDelete} className="text-sm text-red-400 hover:text-red-300 px-3 py-1.5 rounded-lg glass-hover"><FiTrash2 className="w-3.5 h-3.5" /></button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="glass rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold flex items-center gap-2"><FiBox className="w-4 h-4 text-primary-400" /> Engineering Parameters</h3>
                {editing && (
                  <button onClick={handleSave} className="bg-primary-600 hover:bg-primary-500 text-xs px-4 py-2 rounded-lg flex items-center gap-1.5">
                    <FiSave className="w-3 h-3" /> Save
                  </button>
                )}
              </div>

              {editing ? (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-surface-500 block mb-1">Part Type</label>
                    <select value={editParams.partType || 'custom'} onChange={(e) => setEditParams(p => ({ ...p, partType: e.target.value }))} className="w-full bg-surface-800 border border-surface-700 rounded-lg px-3 py-2 text-sm text-white">
                      {PART_TYPES.map(pt => <option key={pt.value} value={pt.value}>{pt.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-surface-500 block mb-1">Material</label>
                    <select value={editParams.material || 'Steel'} onChange={(e) => setEditParams(p => ({ ...p, material: e.target.value }))} className="w-full bg-surface-800 border border-surface-700 rounded-lg px-3 py-2 text-sm text-white">
                      {MATERIALS.map(m => <option key={m.name} value={m.name}>{m.name}</option>)}
                    </select>
                  </div>
                  {[
                    { key: 'length', label: 'Length (mm)', val: d.length },
                    { key: 'width', label: 'Width (mm)', val: d.width },
                    { key: 'height', label: 'Height (mm)', val: d.height },
                    { key: 'thickness', label: 'Thickness (mm)', val: d.thickness },
                    { key: 'diameter', label: 'Diameter (mm)', val: d.diameter },
                    { key: 'holeDiameter', label: 'Hole Diameter (mm)', val: d.holeDiameter },
                    { key: 'holeCount', label: 'Hole Count', val: d.holeCount },
                    { key: 'safetyFactor', label: 'Safety Factor', val: editParams.safetyFactor },
                  ].map((field) => (
                    <div key={field.key}>
                      <label className="text-xs text-surface-500 block mb-1">{field.label}</label>
                      <input type="number" value={field.val || ''} onChange={(e) => setEditParams(p => ({ ...p, dimensions: { ...p.dimensions, [field.key]: parseFloat(e.target.value) || 0 }, safetyFactor: field.key === 'safetyFactor' ? parseFloat(e.target.value) || 0 : p.safetyFactor }))} className="w-full bg-surface-800 border border-surface-700 rounded-lg px-3 py-2 text-sm text-white" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Part Type', value: ep.partType || 'N/A' },
                    { label: 'Material', value: ep.material || 'N/A' },
                    { label: 'Safety Factor', value: ep.safetyFactor || 'N/A' },
                    { label: 'Mounting', value: ep.mountingType || 'N/A' },
                    { label: 'Length', value: d.length ? d.length + ' mm' : 'N/A' },
                    { label: 'Width', value: d.width ? d.width + ' mm' : 'N/A' },
                    { label: 'Thickness', value: (d.thickness || d.height) ? (d.thickness || d.height) + ' mm' : 'N/A' },
                    { label: 'Holes', value: d.holeCount ? d.holeCount + ' x &Oslash;' + (d.holeDiameter || '?') + 'mm' : 'N/A' },
                  ].map((f) => (
                    <div key={f.label} className="glass rounded-lg p-3">
                      <div className="text-xs text-surface-500 mb-1">{f.label}</div>
                      <div className="font-medium text-sm">{f.value}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass rounded-xl p-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2"><FiActivity className="w-4 h-4 text-accent-400" /> CAD Models</h3>
              {cadModels.length === 0 ? (
                <div className="text-center py-8 text-surface-500 text-sm">No CAD models generated yet. Use the AI chat to generate one.</div>
              ) : (
                <div className="space-y-3">
                  {cadModels.map((m) => (
                    <div key={m._id} className="flex items-center justify-between p-3 rounded-lg glass-hover">
                      <div>
                        <div className="text-sm font-medium">{m.name}</div>
                        <div className="text-xs text-surface-500">{m.partType} · v{m.version} · {new Date(m.createdAt).toLocaleDateString()}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${m.validationStatus === 'passed' ? 'bg-accent-500/20 text-accent-400' : m.validationStatus === 'failed' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'}`}>{m.validationStatus}</span>
                        <Link to={`/viewer/${m._id}`} className="text-xs text-primary-400 hover:underline">View 3D</Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="glass rounded-xl p-6">
              <h3 className="font-semibold mb-4">Validation</h3>
              {project?.validationResults?.length ? (
                <div className="space-y-2">
                  {project.validationResults.map((v, i) => (
                    <div key={i} className={`flex items-start gap-2 text-sm p-2 rounded-lg ${v.type === 'error' ? 'bg-red-500/10 text-red-400' : v.type === 'warning' ? 'bg-yellow-500/10 text-yellow-400' : 'bg-blue-500/10 text-blue-400'}`}>
                      {v.type === 'error' ? <FiAlertTriangle className="w-4 h-4 mt-0.5" /> : <FiCheckCircle className="w-4 h-4 mt-0.5" />}
                      <span>{v.message}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-surface-500 text-sm">No validation results</div>
              )}
            </div>

            <div className="glass rounded-xl p-6">
              <h3 className="font-semibold mb-4">Export</h3>
              <div className="grid grid-cols-2 gap-2">
                {EXPORT_FORMATS.map((fmt) => (
                  <button key={fmt} onClick={() => handleExport(fmt)} className="glass glass-hover p-3 rounded-lg text-center">
                    <div className="text-xs font-medium uppercase text-primary-400">.{fmt}</div>
                    <div className="text-[10px] text-surface-500 mt-0.5">Export</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="glass rounded-xl p-6">
              <h3 className="font-semibold mb-4">Simulations</h3>
              {sims.length === 0 ? (
                <div className="text-center py-6 text-surface-500 text-sm">No simulations yet</div>
              ) : (
                <div className="space-y-2">
                  {sims.map((s) => (
                    <div key={s._id} className="flex items-center justify-between p-3 rounded-lg glass-hover text-sm">
                      <span className="capitalize">{s.type}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${s.status === 'completed' ? 'bg-accent-500/20 text-accent-400' : s.status === 'running' ? 'bg-blue-500/20 text-blue-400' : 'bg-surface-800 text-surface-400'}`}>{s.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
