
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
  const [apiData, setApiData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // In a real environment, this would be your API Gateway URL
  const API_ENDPOINT = "/api/metrics"; 

  const fetchData = async () => {
    try {
      // Note: In real setup, include Cognito ID Token in Authorization header
      // const response = await fetch(`${API_ENDPOINT}?range=${timeRange}`, {
      //   headers: { 'Authorization': `Bearer ${token}` }
      // });
      // const data = await response.json();
      // setApiData(data);
      
      // Simulating API response delay
      await new Promise(r => setTimeout(r, 1000));
      setLoading(false);
    } catch (err) {
      setError("FAILED_TO_FETCH_REMOTE_METRICS");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const poll = setInterval(fetchData, 30000); // Poll every 30s
    return () => clearInterval(poll);
  }, [timeRange]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Use the API data or fall back to mock for demo
  const asgs: ASGData[] = useMemo(() => [
    { name: 'web-fleet-asg', account: 'Production-01', desired: 5, min: 2, max: 10, instanceTypes: ['t3.medium'], spotCount: 4, onDemandCount: 1 },
    { name: 'db-asg', account: 'Production-01', desired: 2, min: 2, max: 4, instanceTypes: ['m5.large'], spotCount: 0, onDemandCount: 2 },
    { name: 'worker-asg', account: 'Staging-02', desired: 12, min: 5, max: 20, instanceTypes: ['c5.xlarge'], spotCount: 8, onDemandCount: 4 },
  ], []);

  const historyData: TimeframeData[] = useMemo(() => [
    { timestamp: '00:00', spotCount: 120, onDemandCount: 40 },
    { timestamp: '06:00', spotCount: 180, onDemandCount: 42 },
    { timestamp: '12:00', spotCount: 165, onDemandCount: 45 },
    { timestamp: '18:00', spotCount: 195, onDemandCount: 41 },
    { timestamp: '23:59', spotCount: 170, onDemandCount: 43 },
  ], []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-[#05040a]">
        <div className="neon-text-yellow animate-pulse mb-4 text-xl font-bold tracking-widest">CONNECTING_TO_API_GATEWAY...</div>
        <div className="w-64 h-1 bg-gray-900 overflow-hidden relative border border-purple-900">
            <div className="absolute top-0 left-0 h-full bg-gradient-to-r from-purple-600 to-blue-500 animate-[loading_2s_infinite]"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-screen-2xl mx-auto min-h-screen">
      {/* Top Status Bar */}
      <div className="flex justify-between items-center text-[10px] font-black bg-[rgb(54,47,79)] border border-purple-900/50 px-4 py-1.5 rounded-t-sm tracking-widest text-blue-300">
        <div className="flex gap-6">
          <span>TERM: xterm-256color</span>
          <span>AUTH: COGNITO_OK</span>
          <span className="text-[rgb(228,255,48)] uppercase">Clock: {currentTime.toLocaleTimeString([], { hour12: false })}</span>
        </div>
        <div className="flex gap-4 items-center uppercase">
          <span className="animate-pulse text-green-400">● GATEWAY_SYNC_ACTIVE</span>
        </div>
      </div>

      <header className="flex flex-col md:flex-row md:items-end justify-between border-b border-purple-900/50 pb-6 gap-6">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight uppercase text-white terminal-cursor">
            <span className="text-[rgb(228,255,48)]">UNIX</span>_CLOUD_DASH
          </h1>
          <p className="text-[10px] text-purple-400 font-bold mt-2 uppercase tracking-widest">Target_Endpoint: Lambda@Edge / Multi-Account</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex bg-[#1a1a2e] border border-purple-800 p-1 rounded-sm">
            {['1D', '7D'].map(r => (
              <button 
                key={r}
                onClick={() => setTimeRange(r as TimeRange)}
                className={`px-6 py-1.5 text-xs font-black transition-all ${timeRange === r ? 'bg-[rgb(91,35,255)] text-white' : 'text-gray-500'}`}
              >
                {r}
              </button>
            ))}
          </div>
          <button onClick={onLogout} className="px-5 py-2 text-xs font-black border-2 border-red-900 text-red-500 uppercase">Exit</button>
        </div>
      </header>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'FLEET_TOTAL', value: 16, color: 'text-white' },
          { label: 'SPOT_INSTANCES', value: 12, color: 'text-[rgb(228,255,48)]' },
          { label: 'ON_DEMAND', value: 4, color: 'text-[rgb(0,139,255)]' },
          { label: 'RUNNING_ASGs', value: asgs.length, color: 'text-[rgb(91,35,255)]' },
        ].map((stat, idx) => (
          <div key={idx} className="unix-card p-6 border-l-4 border-l-[rgb(91,35,255)]">
            <div className="text-[10px] font-black text-gray-500 mb-2 uppercase tracking-widest">{stat.label}</div>
            <div className={`text-4xl font-black ${stat.color} tabular-nums tracking-tighter`}>{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 unix-card flex flex-col rounded-sm p-6 overflow-hidden">
            <h2 className="text-xs font-black uppercase mb-6 flex items-center gap-3">
                <span className="w-1.5 h-4 bg-[rgb(228,255,48)]"></span> ACCOUNT_TREE
            </h2>
            <div className="font-mono text-sm space-y-6">
                {['Production-01', 'Staging-02'].map(acc => (
                    <div key={acc}>
                        <div className="text-white font-bold mb-3">/ {acc}</div>
                        <div className="ml-4 space-y-3">
                            {asgs.filter(a => a.account === acc).map(asg => (
                                <div key={asg.name} className="tree-line pl-4 text-xs">
                                    <div className="bg-white/5 p-3 rounded border border-purple-900/20">
                                        <div className="font-bold text-blue-400 mb-1">{asg.name}</div>
                                        <div className="flex gap-4 text-[10px]">
                                            <span className="text-yellow-400">SPOT: {asg.spotCount}</span>
                                            <span className="text-blue-300">DMD: {asg.onDemandCount}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>

        <div className="lg:col-span-7 space-y-8">
          <div className="unix-card p-6">
            <h2 className="text-xs font-black uppercase mb-6 tracking-widest">7_DAY_TREND_ANALYSIS</h2>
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
                  <Tooltip contentStyle={{ backgroundColor: 'rgb(54,47,79)', border: 'none', color: 'white', borderRadius: '0' }} />
                  <Legend verticalAlign="top" height={36}/>
                  <Area type="stepAfter" dataKey="spotCount" stroke="rgb(228,255,48)" fill="url(#colorSpot)" name="SPOT" strokeWidth={2} />
                  <Area type="stepAfter" dataKey="onDemandCount" stroke="rgb(0,139,255)" fill="url(#colorDemand)" name="DEMAND" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="unix-card overflow-hidden">
            <div className="bg-[rgb(54,47,79)] px-5 py-2 text-[11px] font-black uppercase tracking-widest">SYSLOG: LIVE_PROCESSES</div>
            <div className="p-4 font-mono text-[10px] space-y-1 text-gray-400">
                <div>[INFO] Found 12 Spot Instances in Prod...</div>
                <div>[INFO] Syncing with Staging-02 via IAM Role...</div>
                <div className="text-green-500">[OK] 200 GET /metrics {timeRange}</div>
                <div className="terminal-cursor text-white mt-2">Listening for cloud events...</div>
            </div>
          </div>
        </div>
      </div>

      <footer className="text-[9px] text-gray-700 flex justify-between font-mono py-6 border-t border-purple-900/30 uppercase tracking-[0.3em]">
        <span>Build: Unix_v3_STABLE</span>
        <span className="text-purple-900">ENCRYPTED_API_GW_TUNNEL</span>
        <span>© 2024 CLOUD_UNIX_CORP</span>
      </footer>
    </div>
  );
};

export default Dashboard;
