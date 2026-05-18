
import { GoogleGenAI } from "@google/genai";
import { MapGenerationSchema, MapData, MissionStats, EnvironmentDifficulty } from "../types";

const getApiKey = (): string => {
  const env = ((import.meta as any).env || {}) as Record<string, string | undefined>;
  const runtimeEnv = ((globalThis as any).process?.env || {}) as Record<string, string | undefined>;
  const queryKey = typeof window !== "undefined"
    ? new URLSearchParams(window.location.search).get("key")
    : "";

  return (
    env.VITE_GEMINI_API_KEY ||
    env.GEMINI_API_KEY ||
    env.API_KEY ||
    runtimeEnv.VITE_GEMINI_API_KEY ||
    runtimeEnv.GEMINI_API_KEY ||
    runtimeEnv.API_KEY ||
    queryKey ||
    ""
  );
};

const getAI = () => new GoogleGenAI({ apiKey: getApiKey() });

export const generateMapScenario = async (prompt: string, difficulty: EnvironmentDifficulty): Promise<MapData> => {
  try {
    const ai = getAI();
    const model = "gemini-3-pro-preview";
    
    let difficultyPrompt = "";
    switch (difficulty) {
      case EnvironmentDifficulty.LOW:
        difficultyPrompt = `
          DIFFICULTY LEVEL: LOW (Sparse & Intact)
          - Obstacle Density: 5% - 10% of total area.
          - Architectural Style: Minimal damage. Clean grids.
          - Features: Use only 'building', 'tree', and 'road'. 
          - Obstacles: 4-6 large units.
          - Debris: Zero 'rubble' or 'crater'.
          - Hazard Zones: 0-1 tiny 'smoke' zone.
          - Navigation: Wide 80px roads. Survivors are out in the open.
        `;
        break;
      case EnvironmentDifficulty.HIGH:
        difficultyPrompt = `
          DIFFICULTY LEVEL: HIGH (Total Devastation & Labyrinthine)
          - Obstacle Density: 40% - 60% of total area.
          - Architectural Style: Catastrophic wreckage. Nonlinear layouts.
          - Features: Heavy use of 'collapsed_structure', 'crater', 'rubble', 'pipeline', and 'shipping_container'.
          - Obstacles: 25-40 irregular units.
          - Debris: Massive fields of 'rubble' and deep 'crater' pits.
          - Hazard Zones: 6-8 overlapping zones of 'fire', 'radiation', 'electrical', and 'chemical'.
          - Navigation: Narrow 20px passages. Survivors hidden deep inside wreckage clusters.
        `;
        break;
      default: // MEDIUM
        difficultyPrompt = `
          DIFFICULTY LEVEL: MEDIUM (Mixed Damage & Moderate Hazards)
          - Obstacle Density: 20% - 30% of total area.
          - Architectural Style: Standard post-incident urban zone.
          - Features: Balanced mix of all types: 'building', 'industrial', 'utility_pole', 'vehicle'.
          - Obstacles: 12-18 units.
          - Debris: Moderate 'rubble' and 'vehicle' blockages.
          - Hazard Zones: 3-4 zones of 'fire' and 'flood'.
          - Navigation: Standard 40px roads with some debris obstructions.
        `;
    }

    const systemInstruction = `
      You are an elite procedural world-builder for disaster simulations. Generate a 2D map (800x600).
      
      ARCHITECTURAL KEY:
      - 'building': Intact structure.
      - 'small_building': Single unit house.
      - 'industrial': Large facility/tanks.
      - 'shipping_container': Stackable logistics boxes.
      - 'crater': Impact zone, jagged edges.
      - 'utility_pole': Small vertical obstacle.
      - 'pipeline': Long industrial conduit.
      - 'collapsed_structure': Large footprint wreckage.
      - 'rubble': Scattered debris.
      
      CONSTRAINTS:
      1. Safe Start Zone: Area x [0, 150] MUST be completely clear of obstacles.
      2. Continuity: Roads should ideally connect or be partially broken in high difficulty.
      3. Targets: Place 'survivor' and 'hazard' targets realistically within or near structures.
      4. MISSION SPECIFIC REQUIREMENTS: ${difficultyPrompt}
      5. Post-process: Ensure all 'x' and 'y' values are within [0, 800] and [0, 600].
      6. Respond ONLY with valid JSON.
    `;

    const fullPrompt = `Generate a map for: "${prompt}". You must strictly adhere to the density and architectural style of the ${difficulty} difficulty level.`;

    const response = await ai.models.generateContent({
      model,
      contents: fullPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: MapGenerationSchema,
      },
    });

    const text = response.text;
    if (!text) throw new Error("AI returned empty content");

    const data = JSON.parse(text) as MapData;
    // Ensure all targets have unique IDs
    data.targets = data.targets.map((t, idx) => ({ 
      ...t, 
      id: t.id || `target-${difficulty}-${idx}`,
      found: false 
    }));
    return data;

  } catch (error) {
    console.error("Map Generation Error:", error);
    // Enhanced Fallback based on difficulty
    return {
      name: "Local Backup Sector",
      description: "Automated grid recovery due to signal loss.",
      width: 800,
      height: 600,
      obstacles: difficulty === EnvironmentDifficulty.HIGH 
        ? [
            { x: 200, y: 50, width: 300, height: 200, type: 'collapsed_structure', complexity: 8 },
            { x: 550, y: 300, width: 200, height: 200, type: 'collapsed_structure', complexity: 8 },
            { x: 200, y: 350, width: 100, height: 100, type: 'crater', complexity: 5 }
          ]
        : [
            { x: 300, y: 200, width: 200, height: 200, type: 'building', complexity: 1 }
          ],
      hazardZones: difficulty === EnvironmentDifficulty.HIGH 
        ? [{ x: 400, y: 300, radius: 150, type: 'radiation', intensity: 0.9 }]
        : [],
      targets: [{ id: "fb-target", x: 400, y: 300, type: "survivor", found: false }],
    };
  }
};

export const generateMissionReport = async (stats: MissionStats, scenarioDescription: string): Promise<string> => {
  try {
    const ai = getAI();
    const model = "gemini-3-flash-preview";
    const prompt = `Analyze Mission: ${scenarioDescription}. Results: ${stats.targetsFound}/${stats.totalTargets} found. Coverage ${stats.coveragePercent.toFixed(1)}%. Evaluate swarm performance under current difficulty constraints. Be concise.`;
    const response = await ai.models.generateContent({ model, contents: prompt });
    return response.text || "Diagnostic summary complete.";
  } catch (error) {
    return "Tactical link severed.";
  }
};
