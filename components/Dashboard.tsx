
import React, { useState, useEffect, useMemo } from 'react';
import { AuthState, TimeRange, Instance, ASGData, TimeframeData, AccountSummary } from '../types';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface DashboardProps {
  user: AuthState;
  onLogout: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onLogout }) => {
  const [timeRange, setTimeRange] = useState<TimeRange>(TimeRange.ONE_DAY);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [expandedAccounts, setExpandedAccounts] = useState<Set<string>>(new Set(['Production-01']));
  
  // Real-time Clock effect
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Mock Data (In a real app, you would use useEffect to fetch from your API Gateway URL)
  const [instances] = useState<Instance[]>([
    { id: 'i-0987654321', type: 't3.medium', lifecycle: 'spot', account: 'Production-01', region: 'us-east-1', state: 'running', asg: 'web-fleet-asg', launchTime: '2023-10-27T10:00:00Z' },
    { id: 'i-1234567890', type: 'm5.large', lifecycle: 'on-demand', account: 'Staging-02', region: 'eu-west-1', state: 'running', asg: 'worker-asg', launchTime: '2023-10-26T14:30:00Z' },
    { id: 'i-5556667778', type: 'c5.xlarge', lifecycle: 'spot', account: 'Production-01', region: 'us-west-2', state: 'running', asg: 'web-fleet-asg', launchTime: '2023-10-27T12:00:00Z' },
    { id: 'i-9998887776', type: 't3.small', lifecycle: 'spot', account: 'Production-01', region: 'us-east-1', state: 'running', asg: 'db-asg', launchTime: '2023-10-27T12:00:00Z' },
  ]);

  const [asgs] = useState<ASGData[]>([
    { name: 'web-fleet-asg', account: 'Production-01', desired: 5, min: 2, max: 10, instanceTypes: ['t3.medium'], spotCount: 4, onDemandCount: 1 },
    { name: 'db-asg', account: 'Production-01', desired: 2, min: 2, max: 4, instanceTypes: ['m5.large'], spotCount: 0, onDemandCount: 2 },
    { name: 'worker-asg', account: 'Staging-02', desired: 12, min: 5, max: 20, instanceTypes: ['c5.xlarge'], spotCount: 8, onDemandCount: 4 },
  ]);

  const accountHierarchy = useMemo(() => {
    const summary: Record<string, AccountSummary> = {};
    asgs.forEach(asg => {
      if (!summary[asg.account]) {
        summary[asg.account] = { id: asg.account, asgs: [], totalSpot: 0, totalOnDemand: 0 };
      }
      summary[asg.account].asgs.push(asg);
      summary[asg.account].totalSpot += asg.spotCount;
      summary[asg.account].totalOnDemand += asg.onDemandCount;
    });
    return Object.values(summary);
  }, [asgs]);

  const historyData: TimeframeData[] = [
    { timestamp: '00:00', spotCount: 120, onDemandCount: 40 },
    { timestamp: '06:00', spotCount: 180, onDemandCount: 42 },
    { timestamp: '12:00', spotCount: 165, onDemandCount: 45 },
    { timestamp: '18:00', spotCount: 195, onDemandCount: 41 },
    { timestamp: '23:59', spotCount: 170, onDemandCount: 43 },
  ];

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  const toggleAccount = (accId: string) => {
    const next = new Set(expandedAccounts);
    if (next.has(accId)) next.delete(accId);
    else next.add(accId);
    setExpandedAccounts(next);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-[#05040a]">
        <div className="neon-text-yellow animate-pulse mb-4 text-xl font-bold">INIT_SYSTEM_SEQUENCE...</div>
        <div className="w-64 h-1 bg-gray-900 overflow-hidden relative border border-purple-900">
            <div className="absolute top-0 left-0 h-full bg-gradient-to-r from-purple-600 to-blue-500 animate-[loading_2s_infinite]"></div>
        </div>
        <style>{`@keyframes loading { 0% { left: -100%; width: 100% } 100% { left: 100%; width: 100% } }`}</style>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-screen-2xl mx-auto min-h-screen">
      {/* UNIX TOP BAR */}
      <div className="flex justify-between items-center text-[10px] font-black bg-[rgb(54,47,79)] border border-purple-900/50 px-4 py-1.5 rounded-t-sm tracking-widest text-blue-300">
        <div className="flex gap-6">
          <span>TERM: xterm-256color</span>
          <span>SHELL: /bin/cloud-sh</span>
          <span className="text-[rgb(228,255,48)]">UPTIME: 14:02:55</span>
        </div>
        <div className="flex gap-4 items-center">
          <span className="animate-pulse text-green-400">● LIVE_SIGNAL</span>
          <span className="bg-black px-2 py-0.5 rounded text-white border border-purple-800">
            {currentTime.toLocaleTimeString([], { hour12: false })}
          </span>
        </div>
      </div>

      <header className="flex flex-col md:flex-row md:items-end justify-between border-b border-purple-900/50 pb-6 gap-6">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight uppercase text-white terminal-cursor">
            <span className="text-[rgb(228,255,48)]">UNIX</span>_CLOUD_DASH
          </h1>
          <div className="flex gap-4 mt-2 text-[10px] font-bold tracking-widest uppercase">
            <span className="text-blue-400"># STATUS: NOMINAL</span>
            <span className="text-purple-400"># USER: {user.username}</span>
            <span className="text-gray-500"># TARGET: AWS_GLOBAL_INFRA</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex bg-[#1a1a2e] border border-purple-800 p-1 rounded-sm">
            {['1D', '7D'].map(r => (
              <button 
                key={r}
                onClick={() => setTimeRange(r as TimeRange)}
                className={`px-6 py-1.5 text-xs font-black transition-all ${timeRange === r ? 'bg-[rgb(91,35,255)] text-white shadow-[0_0_15px_rgba(91,35,255,0.6)]' : 'text-gray-500 hover:text-white'}`}
              >
                {r}
              </button>
            ))}
          </div>
          <button onClick={onLogout} className="px-5 py-2 text-xs font-black bg-transparent border-2 border-red-900 text-red-500 hover:bg-red-900 hover:text-white transition-all uppercase">
            Exit_Shell
          </button>
        </div>
      </header>

      {/* KPI BOXES */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'FLEET_TOTAL', value: instances.length, color: 'text-white' },
          { label: 'SPOT_INSTANCES', value: instances.filter(i => i.lifecycle === 'spot').length, color: 'text-[rgb(228,255,48)]' },
          { label: 'ON_DEMAND', value: instances.filter(i => i.lifecycle === 'on-demand').length, color: 'text-[rgb(0,139,255)]' },
          { label: 'RUNNING_ASGs', value: asgs.length, color: 'text-[rgb(91,35,255)]' },
        ].map((stat, idx) => (
          <div key={idx} className="unix-card p-6 border-l-4 border-l-[rgb(91,35,255)] relative group overflow-hidden">
            <div className="absolute top-0 right-0 p-2 text-[8px] text-gray-800 font-black">0x0{idx+1}</div>
            <div className="text-[10px] font-black text-gray-500 mb-2 tracking-widest uppercase">{stat.label}</div>
            <div className={`text-4xl font-black ${stat.color} tracking-tighter tabular-nums`}>{stat.value}</div>
            <div className="mt-2 w-full h-1 bg-gray-900 rounded-full overflow-hidden">
               <div className="h-full bg-current opacity-20" style={{ width: '70%' }}></div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* ACCOUNT -> ASG HIERARCHY */}
        <div className="lg:col-span-5">
          <div className="unix-card h-full flex flex-col rounded-sm">
            <div className="bg-[rgb(54,47,79)] px-5 py-3 border-b border-purple-800 flex justify-between items-center">
              <h2 className="text-xs font-black uppercase tracking-widest flex items-center gap-3">
                <span className="w-1.5 h-4 bg-[rgb(228,255,48)]"></span> ACCOUNT_HIERARCHY
              </h2>
              <span className="text-[10px] text-blue-400 font-bold font-mono">/root/accounts</span>
            </div>
            <div className="p-6 font-mono overflow-y-auto max-h-[600px] scrollbar-hide">
              {accountHierarchy.map((acc) => (
                <div key={acc.id} className="mb-6">
                  <div 
                    onClick={() => toggleAccount(acc.id)}
                    className="cursor-pointer group flex items-center justify-between p-3 rounded border border-transparent hover:border-purple-800 hover:bg-white/5 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-[rgb(91,35,255)] font-black text-xs">{expandedAccounts.has(acc.id) ? '▼' : '▶'}</span>
                      <span className="text-base font-bold text-white uppercase tracking-tight">/ {acc.id}</span>
                    </div>
                    <div className="text-[10px] flex gap-3">
                        <span className="text-[rgb(228,255,48)] bg-yellow-900/20 px-1 rounded">SPOT:{acc.totalSpot}</span>
                        <span className="text-[rgb(0,139,255)] bg-blue-900/20 px-1 rounded">OND:{acc.totalOnDemand}</span>
                    </div>
                  </div>
                  
                  {expandedAccounts.has(acc.id) && (
                    <div className="ml-6 mt-4 space-y-4 border-l-2 border-purple-900/30">
                      {acc.asgs.map((asg, idx) => (
                        <div key={asg.name} className={`${idx === acc.asgs.length - 1 ? 'tree-line-last' : 'tree-line'} pl-4`}>
                          <div className="bg-[#1a1a2e]/40 p-4 rounded-sm border border-purple-900/20 hover:border-purple-600/50 transition-colors shadow-lg">
                            <div className="text-[11px] font-black text-white uppercase mb-3 border-b border-purple-900/50 pb-1 flex justify-between">
                                <span>ASG: {asg.name}</span>
                                <span className="text-[9px] text-gray-600">STATE: ACTIVE</span>
                            </div>
                            <div className="grid grid-cols-2 gap-4 text-[10px]">
                              <div className="flex items-center gap-3">
                                <div className="w-2.5 h-2.5 bg-[rgb(228,255,48)] shadow-[0_0_5px_rgba(228,255,48,0.5)]"></div>
                                <span className="text-gray-400 uppercase">Spot_Units:</span> <span className="text-white font-black">{asg.spotCount}</span>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="w-2.5 h-2.5 bg-[rgb(0,139,255)] shadow-[0_0_5px_rgba(0,139,255,0.5)]"></div>
                                <span className="text-gray-400 uppercase">Demand_Units:</span> <span className="text-white font-black">{asg.onDemandCount}</span>
                              </div>
                              <div className="col-span-2 text-[9px] text-gray-500 font-bold border-t border-purple-900/20 pt-2 flex justify-between">
                                <span>CAPACITY: {asg.desired} / {asg.max} MAX</span>
                                <span>REGION: GLOBAL</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ANALYTICS & LOGS */}
        <div className="lg:col-span-7 space-y-8">
          <div className="unix-card p-6 border-t-2 border-t-[rgb(0,139,255)]">
            <h2 className="text-xs font-black uppercase tracking-widest mb-6 flex justify-between items-center">
              <span className="flex items-center gap-3">
                <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span> 
                HISTORICAL_FLEET_DYNAMICS
              </span>
              <span className="text-[9px] text-gray-500">RANGE: {timeRange} PERSISTED_STORAGE</span>
            </h2>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={historyData}>
                  <defs>
                    <linearGradient id="colorSpot" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="rgb(228,255,48)" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="rgb(228,255,48)" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorDemand" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="rgb(0,139,255)" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="rgb(0,139,255)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="2 8" stroke="rgba(91,35,255,0.15)" />
                  <XAxis dataKey="timestamp" stroke="#555" fontSize={10} axisLine={false} tickLine={false} />
                  <YAxis stroke="#555" fontSize={10} axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgb(54,47,79)', border: '1px solid rgb(91,35,255)', color: 'white', fontSize: '10px', borderRadius: '0px' }}
                    cursor={{ stroke: 'rgba(91,35,255,0.5)', strokeWidth: 1 }}
                  />
                  <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }}/>
                  <Area type="stepAfter" dataKey="spotCount" stroke="rgb(228,255,48)" fillOpacity={1} fill="url(#colorSpot)" name="SPOT_UNITS" strokeWidth={2} />
                  <Area type="stepAfter" dataKey="onDemandCount" stroke="rgb(0,139,255)" fillOpacity={1} fill="url(#colorDemand)" name="DEMAND_UNITS" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="unix-card overflow-hidden border-t-2 border-t-[rgb(228,255,48)]">
            <div className="bg-[rgb(54,47,79)] px-5 py-3 border-b border-purple-800 flex justify-between items-center">
              <span className="text-[11px] font-black tracking-widest uppercase flex items-center gap-2">
                <span className="w-2 h-2 bg-yellow-400"></span> REAL_TIME_PROCESS_LIST
              </span>
              <span className="text-[9px] text-gray-500 font-mono tracking-tighter">REFRESH: 1s</span>
            </div>
            <div className="max-h-[220px] overflow-y-auto scrollbar-hide text-[11px] font-mono">
              <table className="w-full text-left">
                <thead className="bg-[#1a1a2e] text-purple-400 uppercase font-black sticky top-0">
                  <tr>
                    <th className="px-5 py-3">INST_ID</th>
                    <th className="px-5 py-3">LIFECYCLE</th>
                    <th className="px-5 py-3">ASG</th>
                    <th className="px-5 py-3">STATUS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-900/30">
                  {instances.map(inst => (
                    <tr key={inst.id} className="hover:bg-white/5 transition-all group">
                      <td className="px-5 py-3 text-white font-bold group-hover:text-[rgb(228,255,48)]">{inst.id}</td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-0.5 rounded-sm border font-black text-[9px] ${inst.lifecycle === 'spot' ? 'border-yellow-600/50 text-[rgb(228,255,48)]' : 'border-blue-600/50 text-[rgb(0,139,255)]'}`}>
                          {inst.lifecycle.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-gray-500">{inst.asg || 'STANDALONE'}</td>
                      <td className="px-5 py-3">
                        <span className="text-green-500 flex items-center gap-2 font-black uppercase text-[10px]">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                          </span>
                          Healthy
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <footer className="text-[9px] text-gray-700 flex justify-between items-center font-bold font-mono py-6 border-t border-purple-900/30 uppercase tracking-[0.3em]">
        <div className="flex gap-8">
            <span>SYS_KERNEL: 5.15.0-v8+</span>
            <span className="text-purple-900">LAMBDA_TUNNEL_ESTABLISHED</span>
        </div>
        <div className="flex gap-4">
            <span className="text-blue-900">ENCRYPTION: AES_256_GCM</span>
            <span>© 2024 CLOUD_UNIX_CORP</span>
        </div>
      </footer>
    </div>
  );
};

export default Dashboard;
