# SwarmSync - Disaster Response Simulator

SwarmSync is an interactive swarm robotics simulator for disaster response planning. It visualizes a drone swarm exploring hazardous terrain, discovering survivors and hazards, adapting to failures, and reporting mission progress through real-time telemetry.

The app combines a local boid-style simulation engine with Gemini-generated disaster scenarios. Users can describe a mission zone, select a difficulty level, tune swarm behavior, run the mission, and generate a concise tactical audit from the observed mission stats.

## Highlights

- AI-generated 2D disaster zones with obstacles, hazards, roads, survivors, and hazard targets.
- Real-time swarm simulation with separation, alignment, cohesion, frontier exploration, obstacle avoidance, battery drain, and return-to-base behavior.
- Configurable swarm presets for search, rescue, and energy-conscious operations.
- Canvas-based mission visualization with fog of war, mesh communication links, hazard fields, target states, and drone state indicators.
- Live mission telemetry for targets found, active agents, elapsed time, coverage, and efficiency.
- Failure simulation for testing resilience under agent loss.
- Gemini-powered mission reports based on current mission performance.

## Tech Stack

- React 19
- TypeScript
- Vite
- Tailwind CSS
- Recharts
- Lucide React
- Google GenAI SDK

## Getting Started

### Prerequisites

- Node.js 20 or newer
- npm
- Gemini API key for AI-generated scenarios and mission reports

### Installation

```bash
npm install
```

### Run Locally

```bash
npm run dev
```

The Vite dev server is configured for:

```text
http://localhost:3000
```

### Gemini API Key

For local development, add your Gemini API key to `.env.local`:

```text
VITE_GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

The app also supports a temporary query-string key for demos:

```text
http://localhost:3000?key=YOUR_GEMINI_API_KEY
```

Use the query-string option only for local testing or short demos because it exposes the key in the browser URL.

If no key is provided, scenario generation falls back to a local backup sector and mission reports return a fallback status message.

For production deployment, route Gemini requests through a server-side API or secure proxy.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite development server. |
| `npm run build` | Type-checks the project and creates a production build. |
| `npm run preview` | Serves the production build locally. |

## How To Use

1. Enter a disaster scenario in the mission objective field.
2. Choose a map complexity level: `LOW`, `MEDIUM`, or `HIGH`.
3. Generate a mission zone.
4. Tune swarm behavior with the preset buttons or sliders.
5. Start the mission and monitor coverage, discoveries, and swarm health.
6. Use `SIMULATE FAILURE` to remove an active drone and observe recovery behavior.
7. After the mission has run for a few seconds, generate an AI audit from the tactical intelligence panel.

## Project Structure

```text
.
├── App.tsx                         # Main application shell and simulation controls
├── index.html                      # HTML entry and global app styles
├── index.tsx                       # React entry point
├── components/
│   ├── Dashboard.tsx               # Mission KPI cards and progress chart
│   ├── MissionAnalysisChart.tsx    # Swarm efficiency and telemetry chart
│   └── SimulationCanvas.tsx        # Canvas renderer for map, agents, hazards, and fog
├── services/
│   └── geminiService.ts            # Scenario generation and mission report calls
├── simulation/
│   └── engine.ts                   # Swarm physics, behavior states, mapping, and target logic
├── types.ts                        # Shared domain types and response schema
├── vite.config.ts                  # Vite configuration
└── package.json                    # Scripts and dependencies
```

## Simulation Model

SwarmSync models each drone as an autonomous agent with position, velocity, heading, battery level, mission state, and optional target assignment.

Agents can be in one of five states:

- `SEARCHING`: explores unmapped territory and reacts to nearby targets.
- `SCANNING`: orbits and verifies survivor targets.
- `DELIVERING`: returns confirmed survivor information to base.
- `RETURNING`: heads back to base when battery is low.
- `DEAD`: removed from active operations after failure or battery depletion.

The simulation engine updates agents with:

- Frontier-seeking behavior for fog-of-war exploration.
- Boid-style separation, alignment, and cohesion.
- Predictive obstacle avoidance.
- Hazard effects that slow agents and increase battery consumption.
- Road-following bias for faster traversal through safer corridors.
- Battery recharge when agents return to the base zone.

## AI Scenario Generation

`services/geminiService.ts` uses Gemini to generate structured map data that matches the selected difficulty level. The response is constrained by a JSON schema in `types.ts` and includes:

- Map name and description
- Obstacles
- Hazard zones
- Survivor and hazard targets
- Map dimensions

Difficulty levels change obstacle density, hazard intensity, navigability, and target placement.

## Notes

- The simulator is intended for visualization, experimentation, and interface prototyping. It is not a validated emergency response planning tool.
- The generated map data is constrained to an 800x600 canvas.
- The current implementation is entirely client-side.
- Build artifacts in `dist/` and installed dependencies in `node_modules/` are not part of the source architecture.
