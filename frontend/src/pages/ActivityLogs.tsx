import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { ActivityLog } from '../types';
import { ListFilter, Search, RefreshCw } from 'lucide-react';

export const ActivityLogs: React.FC = () => {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [filter, setFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    try {
      const res = await api.get('/dashboard/recent-activity?limit=100');
      if (res.data?.data) setLogs(res.data.data);
    } catch (err) {
      console.error('Failed to load activity logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(() => fetchLogs(), 5000);
    return () => clearInterval(interval);
  }, []);

  const filteredLogs = logs.filter((log) => {
    if (filter !== 'ALL' && log.event_type !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      const title = log.title.toLowerCase();
      const desc = (log.description || '').toLowerCase();
      return title.includes(q) || desc.includes(q);
    }
    return true;
  });

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">System Activity Logs</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Audit trail of gate operations, RFID scans, sensor telemetry, and node status
          </p>
        </div>

        <button
          onClick={fetchLogs}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Logs</span>
        </button>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {['ALL', 'ENTRY_APPROVED', 'ENTRY_DENIED', 'SLOT_OCCUPIED', 'SLOT_AVAILABLE', 'DEVICE_ONLINE'].map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                filter === t
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events, UID, bay..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
      </div>

      {/* Activity Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50/70 text-slate-400 font-semibold border-b border-slate-100">
            <tr>
              <th className="px-6 py-4">Timestamp</th>
              <th className="px-6 py-4">Event Category</th>
              <th className="px-6 py-4">Event Description</th>
              <th className="px-6 py-4">Origin Controller</th>
              <th className="px-6 py-4">Bay / UID</th>
              <th className="px-6 py-4">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredLogs.map((log) => {
              let sevColor = 'bg-slate-100 text-slate-700';
              if (log.severity === 'success') sevColor = 'bg-emerald-50 text-emerald-700 border-emerald-200';
              if (log.severity === 'warning') sevColor = 'bg-amber-50 text-amber-700 border-amber-200';
              if (log.severity === 'error') sevColor = 'bg-rose-50 text-rose-700 border-rose-200';

              return (
                <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-6 py-4 text-slate-500 font-mono text-[11px]">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold border ${sevColor}`}>
                      {log.event_type.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-slate-900">{log.title}</div>
                    {log.description && <div className="text-[11px] text-slate-500 mt-0.5">{log.description}</div>}
                  </td>
                  <td className="px-6 py-4 font-mono text-[11px] text-slate-600">{log.device_uid || 'SYSTEM'}</td>
                  <td className="px-6 py-4 font-mono text-[11px] text-slate-600">
                    {log.slot_number ? `Bay #${log.slot_number}` : log.card_uid || '—'}
                  </td>
                  <td className="px-6 py-4">
                    {log.is_demo ? (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                        SIMULATED
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-brand-800">
                        HARDWARE
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
