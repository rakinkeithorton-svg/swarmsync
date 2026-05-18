
import { Type } from "@google/genai";

export enum AgentState {
  SEARCHING = 'SEARCHING',
  SCANNING = 'SCANNING',
  DELIVERING = 'DELIVERING',
  RETURNING = 'RETURNING',
  DEAD = 'DEAD'
}

export enum SwarmTactic {
  STANDARD = 'STANDARD',
  PRECISION_CORRIDOR = 'PRECISION_CORRIDOR'
}

export enum EnvironmentDifficulty {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH'
}

export interface Vector2 {
  x: number;
  y: number;
}

export interface Agent {
  id: number;
  position: Vector2;
  velocity: Vector2;
  state: AgentState;
  battery: number;
  targetId?: string;
  maxSpeed: number;
  heading: number;
  scanProgress: number;
}

export type ObstacleType = 
  | 'building' 
  | 'small_building' 
  | 'industrial' 
  | 'rubble' 
  | 'collapsed_structure' 
  | 'road' 
  | 'tree' 
  | 'vehicle'
  | 'shipping_container'
  | 'crater'
  | 'utility_pole'
  | 'pipeline';

export interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  type: ObstacleType;
  complexity: number; 
  isHazardous?: boolean;
}

export interface HazardZone {
  x: number;
  y: number;
  radius: number;
  type: 'fire' | 'radiation' | 'smoke' | 'chemical' | 'electrical' | 'flood';
  intensity: number; 
}

export interface Target {
  id: string;
  x: number;
  y: number;
  found: boolean;
  type: 'survivor' | 'hazard';
  claimedBy?: number;
}

export interface SimulationConfig {
  agentCount: number;
  separationWeight: number;
  alignmentWeight: number;
  cohesionWeight: number;
  targetAttractionWeight: number;
  obstacleAvoidanceWeight: number;
  activeTactic: SwarmTactic;
  maxSpeed: number;
  perceptionRadius: number;
  signalInterference: number;
  batteryConsumptionRate: number;
}

export interface MapData {
  obstacles: Obstacle[];
  hazardZones: HazardZone[];
  targets: Target[];
  width: number;
  height: number;
  name: string;
  description: string;
}

export interface MissionStats {
  timeElapsed: number;
  targetsFound: number;
  totalTargets: number;
  coveragePercent: number;
  activeAgents: number;
  failedAgents: number;
}

export interface HistoryItem {
  time: number;
  found: number;
  active: number;
  efficiency: number;
}

export const MapGenerationSchema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    description: { type: Type.STRING },
    width: { type: Type.NUMBER },
    height: { type: Type.NUMBER },
    obstacles: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          x: { type: Type.NUMBER },
          y: { type: Type.NUMBER },
          width: { type: Type.NUMBER },
          height: { type: Type.NUMBER },
          type: { type: Type.STRING, enum: [
            'building', 'small_building', 'industrial', 'rubble', 'collapsed_structure', 
            'road', 'tree', 'vehicle', 'shipping_container', 'crater', 'utility_pole', 'pipeline'
          ] },
          complexity: { type: Type.INTEGER },
          isHazardous: { type: Type.BOOLEAN },
        },
        required: ["x", "y", "width", "height", "type", "complexity"],
      },
    },
    hazardZones: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          x: { type: Type.NUMBER },
          y: { type: Type.NUMBER },
          radius: { type: Type.NUMBER },
          type: { type: Type.STRING, enum: ['fire', 'radiation', 'smoke', 'chemical', 'electrical', 'flood'] },
          intensity: { type: Type.NUMBER },
        },
        required: ["x", "y", "radius", "type", "intensity"],
      },
    },
    targets: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          x: { type: Type.NUMBER },
          y: { type: Type.NUMBER },
          type: { type: Type.STRING, enum: ["survivor", "hazard"] },
        },
        required: ["id", "x", "y", "type"],
      },
    },
  },
  required: ["name", "description", "obstacles", "hazardZones", "targets", "width", "height"],
};
