import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { ParkingSession } from '../types';
import { Badge } from '../components/common/Badge';
import { useToast } from '../context/ToastContext';
import { Clock, Download, Search, RefreshCw, CheckCircle } from 'lucide-react';

export const ParkingSessions: React.FC = () => {
  const [sessions, setSessions] = useState<ParkingSession[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED'>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const fetchSessions = async () => {
    try {
      const res = await api.get('/sessions?limit=100');
      if (res.data?.data) setSessions(res.data.data);
    } catch (err) {
      console.error('Failed to load sessions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
    const interval = setInterval(() => fetchSessions(), 6000);
    return () => clearInterval(interval);
  }, []);

  const handleEndSession = async (sessionId: number) => {
    try {
      await api.post('/sessions/exit', { session_id: sessionId });
      showToast('Parking session closed successfully', 'success');
      fetchSessions();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to close session', 'error');
    }
  };

  const exportToCSV = () => {
    if (sessions.length === 0) {
      showToast('No sessions to export', 'error');
      return;
    }

    const headers = ['ID,User,Card UID,Bay,Entry Time,Exit Time,Duration (s),Status'];
    const rows = sessions.map((s) =>
      [
        s.id,
        `"${s.user_name || 'Driver'}"`,
        s.rfid_card_uid || 'N/A',
        s.slot_number || 'Unassigned',
        s.entry_time,
        s.exit_time || 'ACTIVE',
        s.duration || 0,
        s.status,
      ].join(',')
    );

    const blob = new Blob([headers.concat(rows).join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `parking_sessions_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    showToast('Sessions exported to CSV', 'success');
  };

  const filteredSessions = sessions.filter((s) => {
    if (filter !== 'ALL' && s.status !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      const userName = (s.user_name || '').toLowerCase();
      const cardUid = (s.rfid_card_uid || '').toLowerCase();
      const bay = String(s.slot_number || '');
      return userName.includes(q) || cardUid.includes(q) || bay.includes(q);
    }
    return true;
  });

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Parking Sessions</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Active and historical vehicular occupancy tracking
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={exportToCSV}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={fetchSessions}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {(['ALL', 'ACTIVE', 'COMPLETED'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                filter === tab
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.charAt(0) + tab.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search driver, UID, bay..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50/70 text-slate-400 font-semibold border-b border-slate-100">
            <tr>
              <th className="px-6 py-4">Session ID</th>
              <th className="px-6 py-4">Driver / User</th>
              <th className="px-6 py-4">RFID Card</th>
              <th className="px-6 py-4">Assigned Bay</th>
              <th className="px-6 py-4">Entry Time</th>
              <th className="px-6 py-4">Exit Time</th>
              <th className="px-6 py-4">Duration</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredSessions.map((s) => {
              const durationMins = s.duration ? Math.floor(s.duration / 60) : 0;
              const durationSecs = s.duration ? s.duration % 60 : 0;

              return (
                <tr key={s.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-6 py-4 font-mono font-bold text-slate-900">#{s.id}</td>
                  <td className="px-6 py-4 font-medium text-slate-800">{s.user_name || 'Driver / Guest'}</td>
                  <td className="px-6 py-4 font-mono text-[11px] text-slate-600">{s.rfid_card_uid || 'Manual Entry'}</td>
                  <td className="px-6 py-4 font-medium text-slate-800">
                    {s.slot_number ? `Bay #${s.slot_number}` : 'Gate Access'}
                  </td>
                  <td className="px-6 py-4 text-slate-500">
                    {new Date(s.entry_time).toLocaleTimeString()}
                  </td>
                  <td className="px-6 py-4 text-slate-500">
                    {s.exit_time ? new Date(s.exit_time).toLocaleTimeString() : 'In Progress'}
                  </td>
                  <td className="px-6 py-4 font-mono font-semibold text-slate-700">
                    {durationMins}m {durationSecs}s
                  </td>
                  <td className="px-6 py-4">
                    <Badge status={s.status} size="sm" />
                  </td>
                  <td className="px-6 py-4 text-right">
                    {s.status === 'ACTIVE' && (
                      <button
                        onClick={() => handleEndSession(s.id)}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                      >
                        End Session
                      </button>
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
