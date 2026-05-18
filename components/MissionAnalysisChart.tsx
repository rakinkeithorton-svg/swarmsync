import React from 'react';
import { ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { HistoryItem } from '../types';

interface MissionAnalysisChartProps {
  data: HistoryItem[];
  totalTargets: number;
  totalAgents: number;
}

const MissionAnalysisChart: React.FC<MissionAnalysisChartProps> = ({ data, totalTargets, totalAgents }) => {
  return (
    <div className="w-full h-full flex flex-col p-1">
      <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
        <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse"></div>
        Tactical Efficiency Analysis
      </h3>
      <div className="flex-1 min-h-0 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorFound" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.4}/>
                <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="colorEff" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2}/>
                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} opacity={0.2} />
            <XAxis 
              dataKey="time" 
              stroke="#475569" 
              fontSize={9} 
              tickFormatter={(val) => `${val}s`} 
              tickLine={false}
              axisLine={false}
              minTickGap={30}
            />
            <YAxis 
              yAxisId="left" 
              stroke="#0ea5e9" 
              fontSize={9} 
              tickLine={false}
              axisLine={false}
              width={35}
            />
            <YAxis 
              yAxisId="right" 
              orientation="right" 
              stroke="#f59e0b" 
              fontSize={9} 
              domain={[0, 1]}
              tickLine={false}
              axisLine={false}
              width={35}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#0f172a', 
                borderColor: '#334155', 
                color: '#f8fafc',
                fontSize: '10px',
                borderRadius: '6px'
              }}
            />
            <Legend 
              iconType="rect" 
              wrapperStyle={{ fontSize: '8px', paddingTop: '10px' }} 
              verticalAlign="bottom"
              align="center"
            />
            
            <Area 
              yAxisId="left" 
              type="stepAfter" 
              dataKey="found" 
              name="Success Count" 
              stroke="#0ea5e9" 
              fill="url(#colorFound)" 
              strokeWidth={2}
              isAnimationActive={false}
            />
            <Line 
              yAxisId="left" 
              type="monotone" 
              dataKey="active" 
              name="Swarm Count" 
              stroke="#22c55e" 
              strokeWidth={1.5}
              dot={false}
              isAnimationActive={false}
            />
            <Area 
              yAxisId="right" 
              type="monotone" 
              dataKey="efficiency" 
              name="Efficiency" 
              stroke="#f59e0b" 
              fill="url(#colorEff)"
              strokeDasharray="4 4"
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="flex justify-between items-center mt-2 px-1">
        <span className="text-[7px] text-slate-600 uppercase font-mono">Real-time Telemetry v2.4</span>
        <span className="text-[7px] text-slate-600 uppercase font-mono">Sync Mode: Nominal</span>
      </div>
    </div>
  );
};

export default MissionAnalysisChart;