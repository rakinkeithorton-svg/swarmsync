
import { Agent, AgentState, MapData, SimulationConfig, Vector2, SwarmTactic, HazardZone, Target } from "../types";

export class SwarmEngine {
  agents: Agent[] = [];
  mapData: MapData;
  config: SimulationConfig;
  
  fogGrid: boolean[][] = [];
  cellSize = 20;
  gridWidth = 0;
  gridHeight = 0;
  totalGridCells = 0;
  mappedCells = 0;

  constructor(mapData: MapData, config: SimulationConfig) {
    this.mapData = mapData;
    this.config = config;
    this.initFog();
    this.initializeAgents();
  }

  initFog() {
    this.gridWidth = Math.ceil(this.mapData.width / this.cellSize);
    this.gridHeight = Math.ceil(this.mapData.height / this.cellSize);
    this.totalGridCells = this.gridWidth * this.gridHeight;
    this.mappedCells = 0;
    this.fogGrid = Array(this.gridWidth).fill(null).map(() => Array(this.gridHeight).fill(false));
    
    const baseWidthCells = Math.ceil(150 / this.cellSize);
    for (let x = 0; x < baseWidthCells; x++) {
      for (let y = 0; y < this.gridHeight; y++) {
        if (x < this.gridWidth) {
          this.fogGrid[x][y] = true;
          this.mappedCells++;
        }
      }
    }
  }

  initializeAgents() {
    this.agents = [];
    for (let i = 0; i < this.config.agentCount; i++) {
      this.agents.push({
        id: i,
        position: { 
          x: 20 + Math.random() * 60,
          y: (this.mapData.height / 2) + (Math.random() - 0.5) * 150 
        },
        velocity: { 
          x: 1.0 + Math.random() * 2, 
          y: (Math.random() - 0.5) * 1.5 
        },
        state: AgentState.SEARCHING,
        battery: 100 + Math.random() * 25,
        maxSpeed: this.config.maxSpeed,
        heading: 0,
        scanProgress: 0
      });
    }
  }

  killAgent(id: number) {
    const agent = this.agents.find(a => a.id === id);
    if (agent && agent.state !== AgentState.DEAD) {
      agent.state = AgentState.DEAD;
      agent.velocity = { x: 0, y: 0 };
      if (agent.targetId) {
        const target = this.mapData.targets.find(t => t.id === agent.targetId);
        if (target) target.claimedBy = undefined;
        agent.targetId = undefined;
      }
    }
  }

  killRandomAgent() {
    const alive = this.agents.filter(a => a.state !== AgentState.DEAD);
    if (alive.length > 0) {
      this.killAgent(alive[Math.floor(Math.random() * alive.length)].id);
    }
  }

  limitVector(v: Vector2, max: number): Vector2 {
    const mag = Math.sqrt(v.x * v.x + v.y * v.y);
    if (mag > max) return { x: (v.x / mag) * max, y: (v.y / mag) * max };
    return v;
  }

  normalizeVector(v: Vector2): Vector2 {
    const mag = Math.sqrt(v.x * v.x + v.y * v.y);
    return mag === 0 ? { x: 0, y: 0 } : { x: v.x / mag, y: v.y / mag };
  }

  getFrontierForce(pos: Vector2): Vector2 {
    const gx = Math.floor(pos.x / this.cellSize);
    const gy = Math.floor(pos.y / this.cellSize);
    let force = { x: 0, y: 0 };
    let count = 0;
    const searchRange = 6;
    for (let i = -searchRange; i <= searchRange; i++) {
      for (let j = -searchRange; j <= searchRange; j++) {
        const cx = gx + i, cy = gy + j;
        if (cx >= 0 && cx < this.gridWidth && cy >= 0 && cy < this.gridHeight) {
          if (!this.fogGrid[cx][cy]) {
            force.x += i; force.y += j;
            count++;
          }
        }
      }
    }
    return count > 0 ? this.normalizeVector(force) : { x: 0.6, y: 0 };
  }

  update(deltaTime: number): { targetsFoundDelta: number } {
    let targetsFoundDelta = 0;
    const { width, height, obstacles, hazardZones } = this.mapData;
    const isPrecision = this.config.activeTactic === SwarmTactic.PRECISION_CORRIDOR;
    const distSq = (v1: Vector2, v2: Vector2) => (v1.x - v2.x) ** 2 + (v1.y - v2.y) ** 2;

    for (const agent of this.agents) {
      if (agent.state === AgentState.DEAD) continue;

      let speedMultiplier = 1.0;
      let batteryDrainFactor = 1.0;

      // Hazards
      for (const zone of hazardZones || []) {
        const d2 = distSq(agent.position, zone);
        if (d2 < zone.radius * zone.radius) {
          if (zone.type === 'fire') batteryDrainFactor += 2.0 * zone.intensity;
          speedMultiplier *= (1 - 0.4 * zone.intensity);
        }
      }

      // Trained: Road-speed interaction
      let roadForce = { x: 0, y: 0 };
      for (const obs of obstacles) {
        if (obs.type === 'road') {
          const dx = Math.max(obs.x - agent.position.x, 0, agent.position.x - (obs.x + obs.width));
          const dy = Math.max(obs.y - agent.position.y, 0, agent.position.y - (obs.y + obs.height));
          if (dx*dx + dy*dy < 40*40) {
            speedMultiplier *= 1.3; // Trained to fly faster over roads
            const centerX = obs.x + obs.width / 2;
            const centerY = obs.y + obs.height / 2;
            roadForce.x += (centerX - agent.position.x) * 0.1;
            roadForce.y += (centerY - agent.position.y) * 0.1;
          }
        }
      }

      // Battery logic
      const speedMag = Math.sqrt(agent.velocity.x**2 + agent.velocity.y**2);
      agent.battery -= (0.01 + (speedMag * 0.005)) * this.config.batteryConsumptionRate * batteryDrainFactor;
      
      const homeX = 75;
      const distToHome = Math.abs(agent.position.x - homeX);
      if (agent.battery < (distToHome / 4) + 10 && agent.state !== AgentState.RETURNING) {
        agent.state = AgentState.RETURNING;
        if (agent.targetId) {
          const t = this.mapData.targets.find(tg => tg.id === agent.targetId);
          if (t) t.claimedBy = undefined;
          agent.targetId = undefined;
        }
      }

      if (agent.position.x < 150) {
        agent.battery = Math.min(130, agent.battery + 2.5);
        if (agent.battery > 120 && agent.state === AgentState.RETURNING) agent.state = AgentState.SEARCHING;
      }

      if (agent.battery <= 0) { this.killAgent(agent.id); continue; }

      // Mapping logic
      const gx = Math.floor(agent.position.x / this.cellSize);
      const gy = Math.floor(agent.position.y / this.cellSize);
      for(let i = -3; i <= 3; i++) {
        for(let j = -3; j <= 3; j++) {
           const cx = gx + i, cy = gy + j;
           if(cx >= 0 && cx < this.gridWidth && cy >= 0 && cy < this.gridHeight && !this.fogGrid[cx][cy]) {
             this.fogGrid[cx][cy] = true;
             this.mappedCells++;
           }
        }
      }

      const acc = { x: 0, y: 0 };
      
      // AI Behavioral States
      if (agent.state === AgentState.SCANNING && agent.targetId) {
        const t = this.mapData.targets.find(tg => tg.id === agent.targetId);
        if (t) {
          agent.scanProgress += 2.0;
          const orbitAngle = agent.scanProgress * 0.08;
          const orbitRadius = 15;
          const targetX = t.x + Math.cos(orbitAngle) * orbitRadius;
          const targetY = t.y + Math.sin(orbitAngle) * orbitRadius;
          acc.x += (targetX - agent.position.x) * 0.4;
          acc.y += (targetY - agent.position.y) * 0.4;
          if (agent.scanProgress >= 100) {
             agent.state = AgentState.DELIVERING;
          }
        } else { agent.state = AgentState.SEARCHING; }
      } else if (agent.state === AgentState.SEARCHING) {
        const frontier = this.getFrontierForce(agent.position);
        acc.x += frontier.x * 1.8 + roadForce.x;
        acc.y += frontier.y * 1.8 + roadForce.y;

        for (const target of this.mapData.targets) {
          if (target.found || (target.type === 'survivor' && target.claimedBy !== undefined)) continue;
          if (distSq(agent.position, target) < 70 * 70) {
            if (target.type === 'hazard') { target.found = true; targetsFoundDelta++; }
            else { 
              target.claimedBy = agent.id; 
              agent.targetId = target.id; 
              agent.state = AgentState.SCANNING; 
              agent.scanProgress = 0;
              break; 
            }
          }
        }
      } else if (agent.state === AgentState.DELIVERING && agent.targetId) {
        const t = this.mapData.targets.find(tg => tg.id === agent.targetId);
        if (t) {
          const distToBase = agent.position.x;
          if (distToBase < 120) {
            t.found = true; targetsFoundDelta++;
            agent.state = AgentState.SEARCHING; agent.targetId = undefined;
          } else {
            const dir = this.normalizeVector({ x: 50 - agent.position.x, y: (height/2) - agent.position.y });
            acc.x += dir.x * 6; acc.y += dir.y * 6;
          }
        } else { agent.state = AgentState.SEARCHING; }
      } else if (agent.state === AgentState.RETURNING) {
        const dir = this.normalizeVector({ x: 50 - agent.position.x, y: (height/2) - agent.position.y });
        acc.x += dir.x * 4.5; acc.y += dir.y * 4.5;
      }

      // Predictive Obstacle Avoidance
      const lookAhead = 35;
      const futurePos = {
        x: agent.position.x + agent.velocity.x * lookAhead,
        y: agent.position.y + agent.velocity.y * lookAhead
      };
      for (const obs of obstacles) {
        if (obs.type === 'road' || obs.type === 'tree') continue;
        const padding = isPrecision ? 10 : 25;
        if (futurePos.x > obs.x - padding && futurePos.x < obs.x + obs.width + padding &&
            futurePos.y > obs.y - padding && futurePos.y < obs.y + obs.height + padding) {
          const dx = agent.position.x - (obs.x + obs.width/2);
          const dy = agent.position.y - (obs.y + obs.height/2);
          const push = this.normalizeVector({ x: dx, y: dy });
          acc.x += push.x * this.config.obstacleAvoidanceWeight * 2.5;
          acc.y += push.y * this.config.obstacleAvoidanceWeight * 2.5;
        }
      }

      // Boid Forces
      const sep = { x: 0, y: 0 };
      let align = { x: 0, y: 0 }, coh = { x: 0, y: 0 }, n = 0;
      const pRadiusSq = this.config.perceptionRadius ** 2;
      for (const other of this.agents) {
        if (agent.id === other.id || other.state === AgentState.DEAD) continue;
        const d2 = distSq(agent.position, other.position);
        if (d2 < pRadiusSq) {
          const d = Math.sqrt(d2);
          if (d < 35) {
            sep.x += (agent.position.x - other.position.x) / (d + 0.1);
            sep.y += (agent.position.y - other.position.y) / (d + 0.1);
          }
          align.x += other.velocity.x; align.y += other.velocity.y;
          coh.x += other.position.x; coh.y += other.position.y;
          n++;
        }
      }
      if (n > 0) {
        align = this.normalizeVector({ x: align.x / n, y: align.y / n });
        coh = this.normalizeVector({ x: (coh.x / n) - agent.position.x, y: (coh.y / n) - agent.position.y });
        acc.x += sep.x * this.config.separationWeight + align.x * this.config.alignmentWeight + coh.x * this.config.cohesionWeight;
        acc.y += sep.y * this.config.separationWeight + align.y * this.config.alignmentWeight + coh.y * this.config.cohesionWeight;
      }

      // Update Physics
      agent.velocity.x += acc.x * 0.2;
      agent.velocity.y += acc.y * 0.2;
      
      let maxS = (agent.state === AgentState.DELIVERING ? agent.maxSpeed * 0.7 : agent.maxSpeed) * speedMultiplier;
      if (agent.state === AgentState.SCANNING) maxS *= 0.4;
      
      agent.velocity = this.limitVector(agent.velocity, maxS);
      agent.position.x += agent.velocity.x;
      agent.position.y += agent.velocity.y;
      agent.heading = Math.atan2(agent.velocity.y, agent.velocity.x);

      // Map Bounds
      agent.position.x = Math.max(0, Math.min(width, agent.position.x));
      agent.position.y = Math.max(0, Math.min(height, agent.position.y));
    }
    return { targetsFoundDelta };
  }
}
