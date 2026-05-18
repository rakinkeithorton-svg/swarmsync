
import * as React from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, RefreshCw, FileText, Radio, Activity, Info, Skull, Layout, MessageSquare, Loader2, AlertTriangle } from 'lucide-react';
import SimulationCanvas from './components/SimulationCanvas';
import Dashboard from './components/Dashboard';
import MissionAnalysisChart from './components/MissionAnalysisChart';
import { generateMapScenario, generateMissionReport } from './services/geminiService';
import { SwarmEngine } from './simulation/engine';
import { MapData, MissionStats, SimulationConfig, SwarmTactic, HistoryItem, EnvironmentDifficulty } from './types';

const INITIAL_CONFIG: SimulationConfig = {
  agentCount: 40,
  separationWeight: 1.8,
  alignmentWeight: 1.2,
  cohesionWeight: 0.8,
  targetAttractionWeight: 3.0,
  obstacleAvoidanceWeight: 4.5,
  activeTactic: SwarmTactic.STANDARD,
  maxSpeed: 3.2,
  perceptionRadius: 60,
  signalInterference: 0.1,
  batteryConsumptionRate: 1.0
};

const App: React.FC = () => {
  const [mapData, setMapData] = useState<MapData | null>(null);
  const [config, setConfig] = useState<SimulationConfig>(INITIAL_CONFIG);
  const [engine, setEngine] = useState<SwarmEngine | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [difficulty, setDifficulty] = useState<EnvironmentDifficulty>(EnvironmentDifficulty.MEDIUM);
  const [scenarioPrompt, setScenarioPrompt] = useState("Industrial disaster zone with collapsed structures and hazardous debris.");
  const [isGenerating, setIsGenerating] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [stats, setStats] = useState<MissionStats>({
    timeElapsed: 0,
    targetsFound: 0,
    totalTargets: 0,
    coveragePercent: 0,
    activeAgents: 0,
    failedAgents: 0
  });

  // Dynamic Theme Colors
  const themeColors = {
    [EnvironmentDifficulty.LOW]: { accent: 'text-emerald-500', bg: 'bg-emerald-500', border: 'border-emerald-500/30', glow: 'shadow-emerald-500/20' },
    [EnvironmentDifficulty.MEDIUM]: { accent: 'text-amber-500', bg: 'bg-amber-500', border: 'border-amber-500/30', glow: 'shadow-amber-500/20' },
    [EnvironmentDifficulty.HIGH]: { accent: 'text-red-500', bg: 'bg-red-500', border: 'border-red-500/30', glow: 'shadow-red-500/20' },
  };
  const theme = themeColors[difficulty];

  const timeRef = useRef(0);

  const initMission = useCallback((map: MapData) => {
    const newEngine = new SwarmEngine(map, config);
    setEngine(newEngine);
    setStats({
      timeElapsed: 0,
      targetsFound: 0,
      totalTargets: map.targets.length,
      coveragePercent: 0,
      activeAgents: config.agentCount,
      failedAgents: 0
    });
    
    setHistory([{ 
      time: 0, 
      found: 0, 
      active: config.agentCount, 
      efficiency: 0 
    }]);
    timeRef.current = 0;
    setReport(null);
  }, [config]);

  const handleGenerate = async (targetDifficulty?: EnvironmentDifficulty, targetPrompt?: string) => {
    const diff = targetDifficulty || difficulty;
    const prompt = targetPrompt || scenarioPrompt;
    
    setIsGenerating(true);
    setIsPlaying(false);
    try {
      const data = await generateMapScenario(prompt, diff);
      setMapData(data);
      initMission(data);
    } catch (error) {
      console.error("Generation error:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    if (isPlaying && engine) {
      const timer = setInterval(() => {
        timeRef.current++;
        const active = engine.agents.filter(a => a.state !== 'DEAD').length;
        const found = engine.mapData.targets.filter(t => t.found).length;
        const cov = (engine.mappedCells / engine.totalGridCells) * 100;
        
        setStats(prev => ({
          ...prev,
          timeElapsed: timeRef.current,
          activeAgents: active, 
          failedAgents: config.agentCount - active,
          coveragePercent: cov,
          targetsFound: found
        }));

        setHistory(prev => {
          const efficiency = active > 0 ? (found / config.agentCount) : 0;
          return [...prev, {
            time: timeRef.current,
            found,
            active,
            efficiency
          }];
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [isPlaying, engine, config.agentCount]);

  const updateParam = (key: keyof SimulationConfig, val: number | string) => {
    const newConfig = { ...config, [key]: val };
    setConfig(newConfig);
    if (engine) engine.config = newConfig;
  };

  const setPreset = (type: 'search' | 'rescue' | 'eco') => {
    let newConfig = { ...config };
    if (type === 'search') {
      newConfig = { ...newConfig, separationWeight: 3.5, cohesionWeight: 0.2, maxSpeed: 4.5 };
    } else if (type === 'rescue') {
      newConfig = { ...newConfig, separationWeight: 1.0, cohesionWeight: 2.5, maxSpeed: 2.5 };
    } else {
      newConfig = { ...newConfig, maxSpeed: 2.0, batteryConsumptionRate: 0.5, separationWeight: 1.5 };
    }
    setConfig(newConfig);
    if (engine) engine.config = newConfig;
  };

  return (
    <div className="flex flex-col h-screen bg-[#020617] overflow-hidden">
      <header className={`p-4 border-b ${theme.border} flex justify-between items-center bg-slate-900/50 backdrop-blur-md z-20 transition-all duration-500`}>
        <h1 className="font-black text-xl tracking-tighter text-white flex items-center gap-2">
          <Radio className={`${theme.accent} animate-pulse`} /> SWARMSYNC <span className="text-[10px] text-slate-500 font-mono">CORE_VX_8</span>
        </h1>
        <div className="flex gap-2">
          {difficulty === EnvironmentDifficulty.HIGH && (
            <div className="flex items-center gap-2 px-3 py-1 bg-red-950/30 border border-red-500/50 rounded-full animate-pulse mr-4">
               <AlertTriangle size={14} className="text-red-500" />
               <span className="text-[10px] text-red-500 font-bold uppercase tracking-widest">Extreme Hazard Warning</span>
            </div>
          )}
          <button 
            disabled={!mapData || isGenerating}
            onClick={() => setIsPlaying(!isPlaying)} 
            className={`px-6 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 ${
              isPlaying ? 'bg-slate-700 hover:bg-slate-600' : `${theme.bg} hover:brightness-110 shadow-lg ${theme.glow}`
            } text-white disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
            {isPlaying ? 'PAUSE MISSION' : 'START MISSION'}
          </button>
          <button 
            disabled={isGenerating}
            onClick={() => handleGenerate()} 
            className="p-2 bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors disabled:opacity-50"
          >
            <RefreshCw size={18} className={isGenerating ? 'animate-spin' : ''} />
          </button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        <aside className="w-80 border-r border-slate-800 p-4 space-y-6 overflow-y-auto bg-slate-900/30">
          <section>
            <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
              <MessageSquare size={12}/> Scenario Configuration
            </h3>
            <div className="space-y-4">
              <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-700">
                <label className="text-xs text-slate-400 block mb-2 font-medium">Mission Objective</label>
                <textarea 
                  value={scenarioPrompt}
                  onChange={(e) => setScenarioPrompt(e.target.value)}
                  placeholder="Describe the disaster zone..."
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-xs text-slate-300 h-20 resize-none focus:outline-none focus:border-sky-500 transition-colors font-mono"
                />
              </div>
              <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700">
                <label className="text-xs text-slate-400 block mb-2 font-medium">Map Complexity Level</label>
                <div className="flex gap-1">
                  {['LOW', 'MEDIUM', 'HIGH'].map(d => (
                    <button 
                      key={d} 
                      onClick={() => {
                        const newDiff = d as EnvironmentDifficulty;
                        setDifficulty(newDiff);
                        handleGenerate(newDiff);
                      }} 
                      className={`flex-1 py-1.5 rounded text-[10px] font-bold transition-all ${
                        difficulty === d 
                          ? `${theme.bg} text-white shadow-lg` 
                          : 'bg-slate-900 text-slate-500 border border-slate-800 hover:text-slate-300'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section>
            <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Activity size={12}/> Swarm Intelligence
            </h3>
            <div className="grid grid-cols-3 gap-2 mb-4">
              <button onClick={() => setPreset('search')} className="text-[9px] bg-slate-800 px-2 py-1 rounded border border-slate-700 hover:border-sky-500 transition-colors">SEARCH</button>
              <button onClick={() => setPreset('rescue')} className="text-[9px] bg-slate-800 px-2 py-1 rounded border border-slate-700 hover:border-amber-500 transition-colors">RESCUE</button>
              <button onClick={() => setPreset('eco')} className="text-[9px] bg-slate-800 px-2 py-1 rounded border border-slate-700 hover:border-emerald-500 transition-colors">ECO</button>
            </div>
            <div className="space-y-4">
              {[
                { label: 'Max Velocity', key: 'maxSpeed', min: 1, max: 8, step: 0.1, tip: "Higher speed = faster find but more crashes" },
                { label: 'Cohesion Force', key: 'cohesionWeight', min: 0, max: 5, step: 0.1, tip: "Tendency to group together" },
                { label: 'Separation', key: 'separationWeight', min: 0, max: 5, step: 0.1, tip: "Avoid bumping into neighbors" },
              ].map(p => (
                <div key={p.key} className="group relative">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs text-slate-300 flex items-center gap-1">{p.label} <Info size={10} className="text-slate-600"/></span>
                    <span className={`${theme.accent} text-xs font-bold`}>{(config as any)[p.key].toFixed(1)}</span>
                  </div>
                  <input type="range" min={p.min} max={p.max} step={p.step} value={(config as any)[p.key]} onChange={e => updateParam(p.key as any, parseFloat(e.target.value))} className={`w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-500`} />
                </div>
              ))}
            </div>
          </section>

          <button onClick={() => engine?.killRandomAgent()} className="w-full py-2 bg-red-950/20 border border-red-900/40 text-red-500 text-[10px] font-bold rounded flex items-center justify-center gap-2 hover:bg-red-900/30 transition-all">
            <Skull size={12}/> SIMULATE FAILURE
          </button>
        </aside>

        <div className="flex-1 flex flex-col p-4 gap-4 overflow-y-auto">
          <Dashboard stats={stats} history={history.map(h => ({ time: h.time, found: h.found }))} />
          
          <div className="flex flex-col lg:flex-row gap-4 flex-1 min-h-[500px]">
            <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden relative group shadow-2xl">
              {isGenerating && (
                <div className="absolute inset-0 z-10 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center text-sky-400 gap-4">
                  <Loader2 size={48} className="animate-spin" />
                  <div className="text-center">
                    <p className="font-bold text-lg tracking-widest uppercase">Initializing Sector</p>
                    <p className="text-xs text-slate-500 font-mono mt-1">Difficulty Context: {difficulty}</p>
                  </div>
                </div>
              )}
              
              {mapData ? (
                <SimulationCanvas engine={engine} mapData={mapData} isPlaying={isPlaying} onUpdateStats={(d) => setStats(s => ({...s, targetsFound: s.targetsFound + d}))} />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-600 gap-4 bg-slate-950">
                  <div className="p-8 border-2 border-dashed border-slate-800 rounded-3xl flex flex-col items-center">
                    <Layout size={64} className="opacity-10 mb-4" />
                    <p className="text-sm font-mono mb-6 uppercase tracking-widest">Awaiting Simulation Parameters</p>
                    <button 
                      onClick={() => handleGenerate()} 
                      disabled={isGenerating}
                      className="px-8 py-3 bg-sky-600 hover:bg-sky-500 text-white rounded font-bold shadow-lg transition-all active:scale-95 flex items-center gap-3"
                    >
                      <RefreshCw size={18} className={isGenerating ? 'animate-spin' : ''} />
                      GENERATE MISSION ZONE
                    </button>
                  </div>
                </div>
              )}
            </div>
            
            <div className="w-full lg:w-96 space-y-4 flex flex-col min-h-[500px]">
              <div className="flex-1 bg-slate-900/50 border border-slate-800 rounded-xl p-4 flex flex-col">
                <div className="flex justify-between items-center mb-4">
                   <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2"><FileText size={12}/> Tactical Intelligence</h4>
                   {report && (
                     <button onClick={() => setReport(null)} className="text-[10px] text-slate-600 hover:text-slate-400">CLEAR</button>
                   )}
                </div>
                {report ? (
                  <div className="text-[11px] leading-relaxed text-slate-400 font-mono overflow-y-auto flex-1 pr-2 prose prose-invert prose-xs">
                    {report}
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center p-4 border border-dashed border-slate-800 rounded-lg">
                    <p className="text-[10px] text-slate-600 uppercase">Analysis engine ready</p>
                    <button 
                      disabled={!mapData || stats.timeElapsed < 5}
                      onClick={async () => {
                        if (!mapData) return;
                        const r = await generateMissionReport(stats, mapData.description);
                        setReport(r);
                      }} 
                      className={`text-[10px] ${theme.accent} border ${theme.border} px-4 py-2 rounded hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed transition-all`}
                    >
                      {stats.timeElapsed < 5 ? 'AWAITING MISSION START' : 'GENERATE AI AUDIT'}
                    </button>
                  </div>
                )}
              </div>
              <div className="h-80 bg-slate-900/50 border border-slate-800 rounded-xl p-4">
                 <MissionAnalysisChart data={history} totalTargets={stats.totalTargets} totalAgents={config.agentCount} />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
