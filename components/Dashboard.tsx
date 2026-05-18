import React from 'react';
import { MissionStats } from '../types';
import { Target, Activity, Users, Clock, ShieldCheck } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface DashboardProps {
  stats: MissionStats;
  history: { time: number; found: number }[];
}

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; sub?: string }> = ({ title, value, icon, sub }) => (
  <div className="bg-slate-800 border border-slate-700 rounded-lg p-4 flex items-center space-x-4">
    <div className="p-3 bg-slate-700/50 rounded-full text-sky-400">
      {icon}
    </div>
    <div>
      <p className="text-slate-400 text-sm font-medium">{title}</p>
      <h3 className="text-2xl font-bold text-white">{value}</h3>
      {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
    </div>
  </div>
);

const Dashboard: React.FC<DashboardProps> = ({ stats, history }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
      <StatCard 
        title="Targets Found" 
        value={`${stats.targetsFound}/${stats.totalTargets}`} 
        icon={<Target size={24} />} 
        sub={`${((stats.targetsFound / stats.totalTargets) * 100).toFixed(0)}% completion`}
      />
      <StatCard 
        title="Active Swarm" 
        value={stats.activeAgents} 
        icon={<Users size={24} />} 
        sub="Drones operational"
      />
      <StatCard 
        title="Mission Time" 
        value={`${stats.timeElapsed.toFixed(0)}s`} 
        icon={<Clock size={24} />} 
        sub="Elapsed duration"
      />
      <StatCard 
        title="Coverage" 
        value={`${stats.coveragePercent.toFixed(1)}%`} 
        icon={<ShieldCheck size={24} />} 
        sub="Area mapped"
      />
      
      {/* Chart */}
      <div className="lg:col-span-4 bg-slate-800 border border-slate-700 rounded-lg p-4 h-64">
        <h3 className="text-sm font-medium text-slate-400 mb-4 flex items-center gap-2">
            <Activity size={16} /> Mission Progress
        </h3>
        <div className="w-full h-full pb-6">
            <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history}>
                <defs>
                <linearGradient id="colorFound" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0}/>
                </linearGradient>
                </defs>
                <XAxis dataKey="time" hide />
                <YAxis hide domain={[0, 'dataMax + 2']} />
                <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc' }}
                    itemStyle={{ color: '#38bdf8' }}
                    formatter={(value: number) => [`${value} Targets`, 'Found']}
                    labelFormatter={(label) => `${label}s`}
                />
                <Area type="monotone" dataKey="found" stroke="#38bdf8" fillOpacity={1} fill="url(#colorFound)" />
            </AreaChart>
            </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
