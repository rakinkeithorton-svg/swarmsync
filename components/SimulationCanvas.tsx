
import * as React from 'react';
import { useRef, useEffect } from 'react';
import { Agent, MapData, AgentState, Obstacle, HazardZone } from '../types';
import { SwarmEngine } from '../simulation/engine';

interface SimulationCanvasProps {
  engine: SwarmEngine | null;
  mapData: MapData;
  isPlaying: boolean;
  onUpdateStats: (targetsFound: number) => void;
}

const SimulationCanvas: React.FC<SimulationCanvasProps> = ({ engine, mapData, isPlaying, onUpdateStats }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  
  const colors = {
    bg: '#020617',
    grid: '#1e293b',
    building: '#1e293b',
    smallBuilding: '#334155',
    road: '#0f172a',
    roadLine: '#334155',
    tree: '#064e3b',
    vehicle: '#475569',
    industrial: '#475569',
    rubble: '#454e59',
    collapsed: '#1e293b',
    shipping: '#4338ca',
    crater: '#111827',
    pipeline: '#64748b',
    utility: '#94a3b8',
    agentSearch: '#0ea5e9',
    agentScanning: '#22d3ee',
    agentDeliver: '#f59e0b',
    agentReturn: '#a855f7',
    agentDead: '#ef4444',
    survivor: '#22c55e',
    hazard: '#f97316',
    mesh: 'rgba(34, 211, 238, 0.08)',
    fog: 'rgba(2, 6, 23, 0.94)',
  };

  const drawObstacle = (ctx: CanvasRenderingContext2D, obs: Obstacle) => {
    const { x, y, width, height, type } = obs;
    ctx.save();

    if (type === 'road') {
      ctx.fillStyle = colors.road;
      ctx.fillRect(x, y, width, height);
      ctx.strokeStyle = colors.roadLine;
      ctx.setLineDash([10, 10]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (width > height) {
        ctx.moveTo(x, y + height/2); ctx.lineTo(x + width, y + height/2);
      } else {
        ctx.moveTo(x + width/2, y); ctx.lineTo(x + width/2, y + height);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (type === 'rubble') {
      ctx.fillStyle = colors.rubble;
      for (let i = 0; i < 5; i++) {
        const rx = x + Math.random() * width;
        const ry = y + Math.random() * height;
        const rs = 4 + Math.random() * 6;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + rs, ry - rs/2);
        ctx.lineTo(rx + rs, ry + rs/2);
        ctx.fill();
      }
    } else if (type === 'collapsed_structure') {
      ctx.fillStyle = colors.collapsed;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + width * 0.9, y + height * 0.1);
      ctx.lineTo(x + width, y + height * 0.6);
      ctx.lineTo(x + width * 0.7, y + height);
      ctx.lineTo(x + width * 0.1, y + height * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (type === 'crater') {
      ctx.fillStyle = colors.crater;
      ctx.beginPath();
      ctx.ellipse(x + width/2, y + height/2, width/2, height/2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (type === 'shipping_container') {
      ctx.fillStyle = colors.shipping;
      ctx.fillRect(x, y, width, height);
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.strokeRect(x + 2, y + 2, width - 4, height - 4);
      for(let i = 5; i < width; i += 10) {
        ctx.beginPath(); ctx.moveTo(x + i, y + 2); ctx.lineTo(x + i, y + height - 2); ctx.stroke();
      }
    } else if (type === 'pipeline') {
      ctx.strokeStyle = colors.pipeline;
      ctx.lineWidth = 12;
      ctx.beginPath();
      if (width > height) {
        ctx.moveTo(x, y + height/2); ctx.lineTo(x + width, y + height/2);
      } else {
        ctx.moveTo(x + width/2, y); ctx.lineTo(x + width/2, y + height);
      }
      ctx.stroke();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 4;
      ctx.stroke();
    } else if (type === 'utility_pole') {
      ctx.fillStyle = colors.utility;
      ctx.beginPath(); ctx.arc(x + width/2, y + height/2, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = colors.utility; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + width/2 - 10, y + height/2); ctx.lineTo(x + width/2 + 10, y + height/2); ctx.stroke();
    } else if (type === 'industrial') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(x, y, width, height);
      ctx.fillStyle = '#1e293b';
      if (width > height) {
        ctx.beginPath(); ctx.arc(x + width * 0.25, y + height/2, height * 0.35, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x + width * 0.75, y + height/2, height * 0.35, 0, Math.PI * 2); ctx.fill();
      }
    } else if (type === 'building') {
      ctx.fillStyle = colors.building;
      ctx.fillRect(x, y, width, height);
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.1)';
      ctx.lineWidth = 1;
      for (let i = 10; i < width; i += 20) {
        for (let j = 10; j < height; j += 20) {
          ctx.strokeRect(x + i, y + j, 6, 6);
        }
      }
    } else if (type === 'tree') {
      ctx.fillStyle = colors.tree;
      ctx.beginPath(); ctx.arc(x + width/2, y + height/2, width/2, 0, Math.PI*2); ctx.fill();
    } else {
      ctx.fillStyle = colors.smallBuilding;
      ctx.fillRect(x, y, width, height);
    }

    ctx.restore();
  };

  const drawHazard = (ctx: CanvasRenderingContext2D, h: HazardZone) => {
    const pulse = Math.sin(Date.now()/500)*0.08;
    const r = h.radius * (1 + pulse);
    const grad = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, r);
    
    let rgb = '100, 116, 139'; // Default smoke
    if (h.type === 'fire') rgb = '239, 68, 68';
    if (h.type === 'radiation') rgb = '168, 85, 247';
    if (h.type === 'chemical') rgb = '34, 197, 94';
    if (h.type === 'electrical') rgb = '245, 158, 11';
    if (h.type === 'flood') rgb = '14, 165, 233';

    grad.addColorStop(0, `rgba(${rgb}, ${h.intensity * 0.5})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(h.x, h.y, r, 0, Math.PI*2); ctx.fill();
    
    if (h.intensity > 0.8) {
      ctx.strokeStyle = `rgba(${rgb}, 0.2)`;
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.arc(h.x, h.y, r * 0.8, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
  };

  const draw = (ctx: CanvasRenderingContext2D, engine: SwarmEngine) => {
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, mapData.width, mapData.height);

    // Layer 1: Roads & Base Hazards
    mapData.obstacles.filter(o => o.type === 'road').forEach(o => drawObstacle(ctx, o));
    mapData.hazardZones.forEach(h => drawHazard(ctx, h));
    
    // Layer 2: Architecture
    mapData.obstacles.filter(o => o.type !== 'road').forEach(o => drawObstacle(ctx, o));

    // UI Base Zone
    ctx.fillStyle = 'rgba(16, 185, 129, 0.04)';
    ctx.fillRect(0, 0, 150, mapData.height);
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.2)';
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(4, 4, 142, mapData.height - 8);
    ctx.setLineDash([]);

    // Mesh Network
    ctx.strokeStyle = colors.mesh; ctx.lineWidth = 1;
    ctx.beginPath();
    const meshRange = engine.config.perceptionRadius;
    for (let i = 0; i < engine.agents.length; i++) {
      const a = engine.agents[i];
      if (a.state === AgentState.DEAD) continue;
      for (let j = i + 1; j < engine.agents.length; j++) {
        const b = engine.agents[j];
        if (b.state === AgentState.DEAD) continue;
        const dx = a.position.x - b.position.x;
        const dy = a.position.y - b.position.y;
        if (dx*dx + dy*dy < meshRange*meshRange) {
           ctx.moveTo(a.position.x, a.position.y);
           ctx.lineTo(b.position.x, b.position.y);
        }
      }
    }
    ctx.stroke();

    // Targets
    for (const t of mapData.targets) {
      const isS = t.type === 'survivor';
      ctx.beginPath(); ctx.arc(t.x, t.y, isS ? 7 : 5, 0, Math.PI * 2);
      if (t.found) {
        ctx.fillStyle = isS ? colors.survivor : colors.hazard;
        ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      } else {
        const pulse = 0.6 + Math.sin(Date.now()/250) * 0.4;
        ctx.fillStyle = isS ? `rgba(34, 197, 94, ${pulse})` : `rgba(249, 115, 22, ${pulse})`;
        ctx.fill();
      }
    }

    // Agents
    for (const a of engine.agents) {
      if (a.state === AgentState.DEAD) {
        ctx.fillStyle = colors.agentDead;
        ctx.beginPath(); ctx.arc(a.position.x, a.position.y, 3, 0, Math.PI*2); ctx.fill();
        continue;
      }

      if (a.state === AgentState.SCANNING) {
        const sr = 15 + Math.sin(Date.now()/200) * 5;
        ctx.strokeStyle = colors.agentScanning; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(a.position.x, a.position.y, sr, 0, Math.PI*2); ctx.stroke();
      }

      ctx.save();
      ctx.translate(a.position.x, a.position.y);
      ctx.rotate(a.heading);
      let c = colors.agentSearch;
      if (a.state === AgentState.SCANNING) c = colors.agentScanning;
      if (a.state === AgentState.DELIVERING) c = colors.agentDeliver;
      if (a.state === AgentState.RETURNING) c = colors.agentReturn;
      
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-5, 6); ctx.lineTo(-3, 0); ctx.lineTo(-5, -6); ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Fog of War (Post Processing)
    const cell = engine.cellSize;
    ctx.fillStyle = colors.fog;
    for (let i = 0; i < engine.gridWidth; i++) {
      for (let j = 0; j < engine.gridHeight; j++) {
        if (!engine.fogGrid[i][j]) ctx.fillRect(i * cell, j * cell, cell, cell);
      }
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !engine) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const loop = () => {
      if (isPlaying) {
        const { targetsFoundDelta } = engine.update(16);
        if (targetsFoundDelta > 0) onUpdateStats(targetsFoundDelta);
      }
      draw(ctx, engine);
      animationRef.current = requestAnimationFrame(loop);
    };
    animationRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationRef.current);
  }, [engine, isPlaying, mapData, onUpdateStats]);

  return (
    <div className="relative rounded-xl overflow-hidden shadow-2xl border border-slate-800 bg-slate-950 flex justify-center items-center">
      <canvas ref={canvasRef} width={mapData.width} height={mapData.height} className="max-w-full h-auto block shadow-inner" />
      <div className="absolute top-4 left-4 flex flex-col gap-2 pointer-events-none">
        <div className="flex gap-2">
          <Badge color="#0ea5e9" label="SURVEY" />
          <Badge color="#22d3ee" label="SCANNING" />
          <Badge color="#f59e0b" label="CARGO" />
        </div>
      </div>
    </div>
  );
};

const Badge: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <div className="text-[9px] font-bold text-slate-300 bg-slate-900/80 backdrop-blur-sm px-2 py-1 rounded border border-slate-700 flex items-center gap-1.5 uppercase tracking-wider">
     <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }}></span>
     {label}
  </div>
);

export default SimulationCanvas;
