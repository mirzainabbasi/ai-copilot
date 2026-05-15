import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Suspense } from 'react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { FiSend, FiPlus, FiBox, FiCheckCircle, FiAlertTriangle, FiActivity, FiDownload, FiCpu, FiMenu, FiLoader, FiMaximize2, FiSettings, FiChevronLeft, FiChevronRight, FiZap, FiStar, FiTool, FiArrowRight, FiGrid } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { v4 as uuidv4 } from 'uuid';
import { ai, cad } from '../services/api';
import useAuthStore from '../store/authStore';
import STLModel from '../components/three/STLModel';
import IndustrialCadRig from '../components/three/IndustrialCadRig';
import { EXPORT_FORMATS, MATERIALS, PART_TYPES } from '../utils/constants';

function ValidationResults({ results }) {
  if (!results) return null;
  const all = [...(results.errors || []), ...(results.warnings || [])];
  if (!all.length && !results.info?.length) return null;
  return (
    <div className="mt-3 space-y-1.5">
      {results.errors?.map((e, i) => (
        <div key={i} className="flex items-start gap-2 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
          <FiAlertTriangle className="w-3 h-3 text-red-400 mt-0.5 shrink-0" />
          <span className="text-[11px] text-red-300">{e.message}</span>
        </div>
      ))}
      {results.warnings?.map((w, i) => (
        <div key={i} className="flex items-start gap-2 bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-3 py-2">
          <FiAlertTriangle className="w-3 h-3 text-yellow-400 mt-0.5 shrink-0" />
          <span className="text-[11px] text-yellow-300">{w.message}</span>
        </div>
      ))}
      {results.info?.map((inf, i) => (
        <div key={i} className="flex items-start gap-2 bg-blue-500/10 border border-blue-500/20 rounded-lg px-3 py-2">
          <FiCheckCircle className="w-3 h-3 text-blue-400 mt-0.5 shrink-0" />
          <span className="text-[11px] text-blue-300">{inf.message}</span>
        </div>
      ))}
      {results.suggestions?.length > 0 && (
        <div className="mt-2 pt-2 border-t border-surface-700/40">
          <div className="text-[9px] text-surface-500 uppercase tracking-wider mb-1.5">Suggestions</div>
          {results.suggestions.map((s, i) => (
            <div key={i} className="text-[10px] text-surface-400 flex items-start gap-1.5 py-0.5">
              <FiArrowRight className="w-2.5 h-2.5 text-primary-400 mt-0.5 shrink-0" />{s}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SimulationResults({ suggestions }) {
  if (!suggestions?.length) return null;
  return (
    <div className="mt-3 space-y-1.5">
      {suggestions.map((s, i) => (
        <div key={i} className="bg-accent-500/10 border border-accent-500/20 rounded-lg px-3 py-2">
          <div className="flex items-center gap-1.5 mb-1">
            <FiActivity className="w-3 h-3 text-accent-400" />
            <span className="text-[11px] font-medium text-accent-300 capitalize">{s.type}</span>
            {s.priority && (
              <span className={`text-[8px] px-1.5 py-0.5 rounded-full ${
                s.priority === 'high' ? 'bg-red-500/20 text-red-300' :
                s.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-300' :
                'bg-blue-500/20 text-blue-300'
              }`}>{s.priority}</span>
            )}
          </div>
          {s.description && <p className="text-[10px] text-surface-400">{s.description}</p>}
          {s.results && (
            <div className="mt-1.5 grid grid-cols-2 gap-1">
              {s.results.maxStress != null && <div className="text-[9px] text-surface-500">Stress: <span className="text-surface-300">{s.results.maxStress} MPa</span></div>}
              {s.results.safetyFactor != null && <div className="text-[9px] text-surface-500">Safety: <span className={`${s.results.safetyFactor >= 2 ? 'text-green-400' : s.results.safetyFactor >= 1 ? 'text-yellow-400' : 'text-red-400'}`}>{s.results.safetyFactor}</span></div>}
              {s.results.maxDisplacement != null && <div className="text-[9px] text-surface-500">Deflection: <span className="text-surface-300">{s.results.maxDisplacement} mm</span></div>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function ChatMessage({ msg, onSuggestionClick, showCadButton, onGenerateCad }) {
  const isUser = msg.role === 'user';
  const validationResults = msg.metadata?.validationResults;
  const simulationSuggestions = msg.metadata?.simulationSuggestions;
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} px-2`}>
      <div className={`max-w-[88%] ${isUser ? 'bg-primary-600/20 border border-primary-500/20 rounded-2xl rounded-br-md' : 'glass rounded-2xl rounded-bl-md'} p-3.5`}>
        {!isUser && (
          <div className="flex items-center gap-1.5 mb-2">
            <div className="w-5 h-5 rounded-md bg-primary-500/20 flex items-center justify-center"><FiCpu className="w-2.5 h-2.5 text-primary-400" /></div>
            <span className="text-[10px] font-semibold text-primary-400">Engineering AI</span>
            <span className="text-[8px] text-surface-600 ml-auto">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        )}
        <p className="text-sm leading-relaxed whitespace-pre-wrap text-surface-200">{msg.content}</p>

        {validationResults && <ValidationResults results={validationResults} />}
        {simulationSuggestions && <SimulationResults suggestions={simulationSuggestions} />}

        {msg.metadata?.suggestedQuestions?.length > 0 && (
          <div className="mt-4 pt-3 border-t border-surface-700/40">
            <div className="text-[9px] text-surface-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <FiZap className="w-2.5 h-2.5 text-yellow-400" /> Suggested follow-ups
            </div>
            <div className="flex flex-wrap gap-1.5">
              {msg.metadata.suggestedQuestions.map((q, i) => (
                <button key={i} onClick={() => onSuggestionClick?.(q)}
                  className="text-[11px] bg-primary-500/8 hover:bg-primary-500/20 text-primary-300 border border-primary-500/20 rounded-full px-3 py-1.5 transition-all hover:scale-[1.02] active:scale-95">
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {showCadButton && (
          <div className="mt-4 pt-3 border-t border-surface-700/40">
            <button onClick={onGenerateCad}
              className="w-full bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-500 hover:to-accent-500 text-white text-xs font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-98 shadow-lg shadow-primary-600/20">
              <FiZap className="w-3.5 h-3.5" /> Generate Parametric CAD Model
            </button>
          </div>
        )}

        {isUser && (
          <div className="text-[8px] text-surface-600 mt-1.5 text-right">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
        )}
      </div>
    </div>
  );
}

function StepIndicator({ step }) {
  const steps = [
    { key: 'prompt', label: 'Prompt', icon: FiCpu },
    { key: 'clarification', label: 'Details', icon: FiStar },
    { key: 'generation', label: 'CAD', icon: FiBox },
    { key: 'validation', label: 'Validate', icon: FiCheckCircle },
    { key: 'simulation', label: 'Simulate', icon: FiActivity },
    { key: 'export', label: 'Export', icon: FiDownload },
  ];
  const currentIdx = steps.findIndex(s => s.key === step);
  return (
    <div className="flex items-center gap-0 px-3 py-2">
      {steps.map((s, i) => {
        const Icon = s.icon;
        const active = i <= currentIdx;
        return (
          <div key={s.key} className="flex items-center">
            <div className={`flex items-center gap-1 text-[9px] ${active ? 'text-primary-400' : 'text-surface-600'}`}>
              <div className={`w-4 h-4 rounded-full flex items-center justify-center ${active ? 'bg-primary-500/20' : 'bg-surface-800'}`}>
                <Icon className="w-2 h-2" />
              </div>
              <span className={`hidden sm:inline ${active ? 'font-medium' : ''}`}>{s.label}</span>
            </div>
            {i < steps.length - 1 && <div className={`w-3 h-px mx-1 ${active && i < currentIdx ? 'bg-primary-500/40' : 'bg-surface-800'}`} />}
          </div>
        );
      })}
    </div>
  );
}

export default function ChatInterface() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [context, setContext] = useState({ currentStep: 'prompt' });
  const [currentSessionId, setCurrentSessionId] = useState(sessionId || uuidv4());
  const [loading, setLoading] = useState(false);
  const [cadModelId, setCadModelId] = useState(null);
  const [cadModel, setCadModel] = useState(null);
  const [cadParams, setCadParams] = useState(null);
  const [viewerReloadKey, setViewerReloadKey] = useState(0);
  const [wireframe, setWireframe] = useState(false);
  const [showEdges, setShowEdges] = useState(false);
  const [showParams, setShowParams] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [generating, setGenerating] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const exportMenuRef = useRef(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const onPointerDown = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [exportMenuOpen]);

  useEffect(() => {
    if (!cadModelId) {
      setCadModel(null);
      setCadParams(null);
      return;
    }

    cad.getById(cadModelId).then(({ data }) => {
      const model = data.model;
      setCadModel(model);
      setCadParams({
        partType: model.partType || 'custom',
        materialName: model.parameters?.material?.name || 'Steel',
        stylePreset: model.parameters?.generationOptions?.stylePreset || 'cadxstudio',
        detailLevel: model.parameters?.generationOptions?.detailLevel || 'high',
        visualClarity: model.parameters?.generationOptions?.visualClarity || 'solid_edges',
        finish: model.parameters?.generationOptions?.finish || 'machined',
        dimensions: {
          length: model.parameters?.dimensions?.length || '',
          width: model.parameters?.dimensions?.width || '',
          height: model.parameters?.dimensions?.height || '',
          thickness: model.parameters?.dimensions?.thickness || '',
          diameter: model.parameters?.dimensions?.diameter || '',
          holeDiameter: model.parameters?.dimensions?.holeDiameter || '',
          holeCount: model.parameters?.dimensions?.holeCount || '',
        },
      });
    }).catch(() => toast.error('Failed to load model parameters'));
  }, [cadModelId]);

  const handleSend = async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput('');
    setLoading(true);
    setCadModelId(null);
    setCadModel(null);
    setCadParams(null);
    setContext(prev => ({ ...prev, currentStep: 'prompt' }));
    setMessages(prev => [...prev, { role: 'user', content: msg, timestamp: new Date() }]);

    try {
      const { data } = await ai.chat({ message: msg, sessionId: currentSessionId });
      if (data.message?.content?.includes('image.png') || data.message?.content?.includes('does not support image')) {
        data.message.content = 'I had trouble processing that request. Could you rephrase?';
      }
      setMessages(prev => [...prev, data.message]);
      setContext(data.context);
    } catch {
      toast.error('Failed to send');
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I hit an error. Please try again.', timestamp: new Date() }]);
    } finally { setLoading(false); }
  };

  const handleGenerateCAD = async () => {
    setGenerating(true);
    try {
      const { data } = await ai.generateCAD({ sessionId: currentSessionId });
      const lastMsg = data.session.messages[data.session.messages.length - 1];
      setMessages(prev => [...prev, lastMsg]);
      setCadModelId(data.cadModel?._id || lastMsg?.metadata?.cadModelId);
      setCadModel(data.cadModel || null);
      setViewerReloadKey(prev => prev + 1);
      setContext(data.session.context);
      toast.success('CAD model generated successfully!');
    } catch (error) {
      toast.error(error.response?.data?.error || 'CAD generation failed');
    } finally { setGenerating(false); }
  };

  const updateCadParam = (path, value) => {
    setCadParams(prev => {
      if (!prev) return prev;
      if (path.startsWith('dimensions.')) {
        const key = path.split('.')[1];
        return { ...prev, dimensions: { ...prev.dimensions, [key]: value } };
      }
      return { ...prev, [path]: value };
    });
  };

  const handleUpdateModel = async () => {
    if (!cadModelId || !cadModel || !cadParams) return;

    const dimensions = Object.fromEntries(
      Object.entries(cadParams.dimensions)
        .filter(([, value]) => value !== '' && value != null)
        .map(([key, value]) => [key, Number(value)])
    );

    try {
      const parameters = {
        ...(cadModel.parameters || {}),
        dimensions,
        material: {
          ...(cadModel.parameters?.material || {}),
          name: cadParams.materialName,
        },
        generationOptions: {
          stylePreset: cadParams.stylePreset,
          detailLevel: cadParams.detailLevel,
          visualClarity: cadParams.visualClarity,
          finish: cadParams.finish,
        },
      };
      const { data } = await cad.update(cadModelId, { parameters });
      setCadModel(data.model);
      setViewerReloadKey(prev => prev + 1);
      toast.success('Model parameters updated');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Model update failed');
    }
  };

  const handleValidate = async () => {
    setLoading(true);
    try {
      const { data } = await ai.validate({ sessionId: currentSessionId });
      setMessages(prev => [...prev, data.session.messages[data.session.messages.length - 1]]);
      toast.success('Validation complete!');
    } catch { toast.error('Validation failed'); } finally { setLoading(false); }
  };

  const handleSimulate = async () => {
    setLoading(true);
    try {
      const { data } = await ai.simulate({ sessionId: currentSessionId });
      setMessages(prev => [...prev, data.session.messages[data.session.messages.length - 1]]);
      toast.success(`Suggested ${data.suggestions?.length || 0} simulations`);
    } catch { toast.error('Simulation failed'); } finally { setLoading(false); }
  };

  const handleExport = async (fmt) => {
    setExportMenuOpen(false);
    if (!cadModelId) { toast.error('Generate a CAD model first'); return; }
    try {
      const { default: api } = await import('../services/api');
      const { data } = await api.exports.create({ cadModelId, format: fmt });
      toast.success(`Exporting ${fmt.toUpperCase()}...`);
      window.open(data.downloadUrl, '_blank');
    } catch { toast.error('Export failed'); }
  };

  const newSession = () => {
    setCurrentSessionId(uuidv4());
    setMessages([]);
    setContext({ currentStep: 'prompt' });
    setCadModelId(null);
    setCadModel(null);
    setCadParams(null);
    navigate('/chat');
  };

  const showCadButton = context.currentStep !== 'prompt' && context.currentStep !== 'export' && !cadModelId;

  return (
    <div className="h-screen flex bg-surface-950 overflow-x-hidden min-h-0">
      {/* Left - Chat Panel */}
      <div className={`flex flex-col border-r border-surface-800 transition-all duration-300 ${collapsed ? 'w-0 overflow-hidden' : 'w-[440px] min-w-[340px] overflow-x-visible overflow-y-visible'}`}>
        {/* Header */}
        <div className="glass border-b border-surface-700/50 shrink-0">
          <div className="flex items-center justify-between h-11 px-4">
            <div className="flex items-center gap-2">
              <Link to="/" className="text-primary-400 font-bold">◆</Link>
              <span className="text-sm font-semibold">AI Copilot</span>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={newSession} className="text-surface-400 hover:text-white p-1.5 rounded-lg hover:bg-surface-800 transition-all"><FiPlus className="w-3.5 h-3.5" /></button>
              <Link to="/dashboard" className="text-surface-400 hover:text-white p-1.5 rounded-lg hover:bg-surface-800 transition-all"><FiMenu className="w-3.5 h-3.5" /></Link>
            </div>
          </div>
          <StepIndicator step={context.currentStep} />
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto py-3 space-y-3 scroll-smooth">
          {messages.length === 0 && (
            <div className="text-center pt-16 px-6">
              <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center">
                <FiCpu className="w-7 h-7 text-primary-400" />
              </div>
              <h2 className="text-xl font-bold mb-2">What should we build?</h2>
              <p className="text-xs text-surface-500 max-w-sm mx-auto mb-8 leading-relaxed">
                Describe the engineering part you need. I'll guide you through design, validation, and manufacturing prep.
              </p>
              <div className="space-y-2 max-w-sm mx-auto">
                {[
                  { text: 'Design a load-bearing bracket for 200kg', icon: FiTool },
                  { text: 'Create a mounting plate with 6 holes', icon: FiBox },
                  { text: 'Design a drive shaft 30mm diameter', icon: FiBox },
                  { text: 'Flange with bolt hole pattern', icon: FiGrid },
                ].map((p) => (
                  <button key={p.text} onClick={() => handleSend(p.text)}
                    className="w-full text-left text-xs text-surface-400 glass-hover p-3 rounded-xl border border-surface-800/50 hover:border-primary-500/30 hover:text-surface-200 transition-all flex items-center gap-3 group">
                    <p.icon className="w-4 h-4 text-primary-400/60 group-hover:text-primary-400" />
                    {p.text}
                  </button>
                ))}
              </div>
            </div>
          )}

          <AnimatePresence>
            {messages.map((msg, i) => {
              const isLastAi = i === messages.length - 1 && msg.role === 'assistant';
              return (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                  <ChatMessage
                    msg={msg}
                    onSuggestionClick={(q) => handleSend(q)}
                    showCadButton={isLastAi && showCadButton}
                    onGenerateCad={handleGenerateCAD}
                  />
                </motion.div>
              );
            })}
          </AnimatePresence>

          {loading && (
            <div className="flex justify-start px-2">
              <div className="glass rounded-2xl rounded-bl-md p-4">
                <div className="flex items-center gap-3">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 rounded-full bg-primary-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 rounded-full bg-primary-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 rounded-full bg-primary-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                  <span className="text-[11px] text-surface-400">Engineering AI is thinking...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Action buttons — Export uses click + opens downward so touch and small screens work */}
        <div className="border-t border-surface-800 px-3 py-2 shrink-0 bg-surface-950/95 backdrop-blur-sm z-20">
          <div className="flex flex-wrap gap-1.5 mb-2">
            {showCadButton && (
              <button onClick={handleGenerateCAD} disabled={generating}
                className="bg-primary-600 hover:bg-primary-500 disabled:opacity-40 px-3 py-1.5 rounded-lg text-[10px] font-semibold flex items-center gap-1.5 transition-all shadow-lg shadow-primary-600/20">
                <FiZap className="w-3 h-3" /> {generating ? 'Generating...' : 'Generate CAD'}
              </button>
            )}
            <button onClick={handleValidate} disabled={loading || !cadModelId}
              className="glass-hover px-3 py-1.5 rounded-lg text-[10px] flex items-center gap-1.5 text-accent-400 disabled:opacity-30">
              <FiCheckCircle className="w-3 h-3" /> Validate
            </button>
            <button onClick={handleSimulate} disabled={loading || !cadModelId}
              className="glass-hover px-3 py-1.5 rounded-lg text-[10px] flex items-center gap-1.5 text-yellow-400 disabled:opacity-30">
              <FiActivity className="w-3 h-3" /> Simulate
            </button>
            <div className="relative" ref={exportMenuRef}>
              <button
                type="button"
                disabled={!cadModelId}
                aria-expanded={exportMenuOpen}
                aria-haspopup="menu"
                onClick={() => cadModelId && setExportMenuOpen((o) => !o)}
                className="glass-hover px-3 py-1.5 rounded-lg text-[10px] flex items-center gap-1.5 text-surface-300 disabled:opacity-30"
              >
                <FiDownload className="w-3 h-3" /> Export {exportMenuOpen ? '▴' : '▾'}
              </button>
              {exportMenuOpen && (
                <div
                  className="absolute top-full left-0 mt-1 z-[200] min-w-[9rem] py-1 rounded-lg border border-surface-600 bg-surface-900 shadow-2xl"
                  role="menu"
                >
                  {EXPORT_FORMATS.map((f) => (
                    <button
                      key={f}
                      type="button"
                      role="menuitem"
                      onClick={() => handleExport(f)}
                      className="block w-full text-left px-4 py-2.5 text-[11px] text-surface-200 hover:bg-surface-700 active:bg-surface-600"
                    >
                      {f.toUpperCase()}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Input */}
          <div className="flex gap-2">
            <textarea ref={inputRef} value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
              placeholder="Describe the part you want to design..."
              className="flex-1 bg-surface-800/80 border border-surface-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-surface-500 focus:border-primary-500 focus:outline-none resize-none transition-all" rows={1} />
            <button onClick={() => handleSend()} disabled={!input.trim() || loading}
              className="bg-primary-600 hover:bg-primary-500 disabled:opacity-30 p-2.5 rounded-xl transition-all">
              <FiSend className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Collapse toggle */}
      <button onClick={() => setCollapsed(!collapsed)}
        className="absolute z-10 top-1/2 -translate-y-1/2 bg-surface-800 border border-surface-700 rounded-r-md p-1 hover:bg-surface-700 transition-all"
        style={{ left: collapsed ? '0' : '440px' }}>
        {collapsed ? <FiChevronRight className="w-3 h-3" /> : <FiChevronLeft className="w-3 h-3" />}
      </button>

      {/* Right - CAD Viewport */}
      <div className="flex-1 flex flex-col">
        <div className="glass border-b border-surface-700/50 h-11 flex items-center justify-between px-4 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium">{cadModelId ? 'CAD Model' : 'Design Viewport'}</span>
            {cadModelId && <span className="flex items-center gap-1 text-[9px] text-accent-400 bg-accent-500/10 px-2 py-0.5 rounded-full"><FiBox className="w-2.5 h-2.5" /> Model Ready</span>}
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => setWireframe(!wireframe)} className={`p-1.5 rounded-lg ${wireframe ? 'bg-primary-500/20 text-primary-400' : 'text-surface-400 hover:bg-surface-800'}`} title="Wireframe"><FiMaximize2 className="w-3.5 h-3.5" /></button>
            <button onClick={() => setShowEdges(!showEdges)} className={`p-1.5 rounded-lg ${showEdges ? 'bg-primary-500/20 text-primary-400' : 'text-surface-400 hover:bg-surface-800'}`} title="Edges"><FiBox className="w-3.5 h-3.5" /></button>
            <button onClick={() => setShowParams(!showParams)} className={`p-1.5 rounded-lg ${showParams ? 'bg-primary-500/20 text-primary-400' : 'text-surface-400 hover:bg-surface-800'}`} title="Parameters"><FiSettings className="w-3.5 h-3.5" /></button>
            {cadModelId && (
              <Link to={`/viewer/${cadModelId}`} className="bg-primary-600 hover:bg-primary-500 px-3 py-1.5 rounded-lg text-[10px] font-medium ml-1 transition-all">
                Full View
              </Link>
            )}
          </div>
        </div>

        <div className="flex-1 flex">
          <div className="flex-1 relative bg-gradient-to-b from-surface-950 via-surface-900 to-surface-950">
              <Canvas
                shadows
                className="touch-none select-none"
                style={{ touchAction: 'none', userSelect: 'none' }}
                dpr={[1, 2]}
                camera={{ position: [5.2, 3.4, 5.8], fov: 40, near: 0.1, far: 200 }}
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
                  <IndustrialCadRig compact showGizmo>
                    <OrbitControls
                      makeDefault
                      enableDamping
                      dampingFactor={0.08}
                      enableRotate
                      enablePan
                      enableZoom
                      rotateSpeed={0.65}
                      zoomSpeed={0.85}
                      minPolarAngle={0}
                      maxPolarAngle={Math.PI}
                      minDistance={2.2}
                      maxDistance={18}
                    />
                    <STLModel modelId={cadModelId} wireframe={wireframe} showEdges={showEdges} reloadKey={viewerReloadKey} />
                  </IndustrialCadRig>
                </Suspense>
              </Canvas>

            {!cadModelId && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center">
                  <FiBox className="w-16 h-16 mx-auto text-surface-800/50 mb-4" />
                  <p className="text-surface-700 text-sm">Chat with the AI to generate a CAD model</p>
                </div>
              </div>
            )}

            <div className="absolute bottom-3 left-3 glass rounded-lg px-3 py-1.5 text-[9px] text-surface-600">
              Drag to orbit · Scroll to zoom · Shift+drag to pan
            </div>
          </div>

          <AnimatePresence>
            {showParams && (
              <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: 300, opacity: 1 }} exit={{ width: 0, opacity: 0 }}
                className="glass border-l border-surface-700/50 overflow-hidden">
                <div className="p-4 text-xs space-y-3.5 w-[300px] overflow-y-auto h-full">
                  <h4 className="font-semibold text-sm flex items-center gap-1.5"><FiSettings className="w-3.5 h-3.5 text-primary-400" /> Parameters</h4>
                  {!cadParams ? (
                    <div className="text-surface-500 text-xs">Generate a model first.</div>
                  ) : (
                    <>
                      <div><label className="text-surface-500 block mb-1 text-[10px]">Generation Style</label>
                        <select value={cadParams.stylePreset} onChange={e => updateCadParam('stylePreset', e.target.value)} className="w-full bg-surface-800 border border-surface-700 rounded-lg px-2.5 py-2 text-xs text-white">
                          <option value="adamcad">AdamCAD Parametric</option>
                          <option value="cadxstudio">CadXStudio Detailed</option>
                          <option value="standard">Standard CAD</option>
                        </select></div>
                      <div className="grid grid-cols-2 gap-2">
                        <div><label className="text-surface-500 block mb-1 text-[10px]">Detail</label>
                          <select value={cadParams.detailLevel} onChange={e => updateCadParam('detailLevel', e.target.value)} className="w-full bg-surface-800 border border-surface-700 rounded-lg px-2.5 py-2 text-xs text-white">
                            <option value="high">High</option>
                            <option value="medium">Medium</option>
                            <option value="low">Low</option>
                          </select></div>
                        <div><label className="text-surface-500 block mb-1 text-[10px]">Finish</label>
                          <select value={cadParams.finish} onChange={e => updateCadParam('finish', e.target.value)} className="w-full bg-surface-800 border border-surface-700 rounded-lg px-2.5 py-2 text-xs text-white">
                            <option value="machined">Machined</option>
                            <option value="matte">Matte</option>
                            <option value="polished">Polished</option>
                          </select></div>
                      </div>
                      <div><label className="text-surface-500 block mb-1 text-[10px]">Part Type</label>
                        <select value={cadParams.partType} disabled className="w-full bg-surface-800 border border-surface-700 rounded-lg px-2.5 py-2 text-xs text-surface-400">{[...PART_TYPES, {value:'assembly',label:'Assembly'}, {value:'custom',label:'Custom'}].map(p => (<option key={p.value} value={p.value}>{p.label}</option>))}</select></div>
                      <div><label className="text-surface-500 block mb-1 text-[10px]">Material</label>
                        <select value={cadParams.materialName} onChange={e => updateCadParam('materialName', e.target.value)} className="w-full bg-surface-800 border border-surface-700 rounded-lg px-2.5 py-2 text-xs text-white">{MATERIALS.map(m => (<option key={m.name} value={m.name}>{m.name}</option>))}</select></div>
                      {[
                        ['length', 'Length'], ['width', 'Width'], ['height', 'Height'],
                        ['thickness', 'Thickness'], ['diameter', 'Diameter'],
                        ['holeDiameter', 'Hole Dia'], ['holeCount', 'Hole Count'],
                      ].map(([key, label]) => (
                        <div key={key}><label className="text-surface-500 block mb-1 text-[10px]">{label} {key !== 'holeCount' ? '(mm)' : ''}</label>
                          <input type="number" value={cadParams.dimensions[key]} onChange={e => updateCadParam(`dimensions.${key}`, e.target.value)} className="w-full bg-surface-800 border border-surface-700 rounded-lg px-2.5 py-2 text-xs text-white" /></div>
                      ))}
                      <button onClick={handleUpdateModel} className="w-full bg-primary-600 hover:bg-primary-500 py-2 rounded-lg text-xs font-medium transition-all">Update Model</button>
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
