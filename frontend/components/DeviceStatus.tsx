import React from 'react';
import { Cpu, Wifi, WifiOff } from 'lucide-react';

interface DeviceStatusProps {
  deviceId: string;
  isConnected: boolean;
  lastUpdated: string | null;
}

export default function DeviceStatus({ deviceId, isConnected, lastUpdated }: DeviceStatusProps) {
  const formattedTime = lastUpdated 
    ? new Date(lastUpdated).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) 
    : 'Belum ada data';

  return (
    <div className="flex items-center gap-4 bg-slate-900/50 backdrop-blur-md border border-slate-800/80 px-4 py-2.5 rounded-2xl shadow-lg transition-all duration-300 hover:border-slate-700/60 select-none">
      {/* Device CPU Chip Icon */}
      <div className={`p-2 rounded-xl border ${isConnected ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400' : 'bg-slate-800 border-slate-700 text-slate-500'}`}>
        <Cpu className="w-5 h-5 animate-pulse" />
      </div>

      <div className="flex flex-col">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Device:</span>
          <span className="text-xs font-black text-slate-200">{deviceId || 'Simulated-Jetson'}</span>
        </div>
        <span className="text-[10px] font-semibold text-slate-500">
          Last Update: <span className="text-indigo-400 font-bold">{formattedTime}</span>
        </span>
      </div>

      {/* Connection Status Badge */}
      <div className={`ml-auto flex items-center gap-2 px-3 py-1 rounded-full border text-[10px] font-black uppercase tracking-wider
        ${isConnected 
          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
          : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
        }`}
      >
        <span className="relative flex h-2 w-2">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isConnected ? 'bg-emerald-400' : 'bg-rose-400'}`} />
          <span className={`relative inline-flex rounded-full h-2 w-2 ${isConnected ? 'bg-emerald-500' : 'bg-rose-500'}`} />
        </span>
        {isConnected ? 'Aktif' : 'Terputus'}
      </div>
    </div>
  );
}
