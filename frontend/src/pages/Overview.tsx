import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { DashboardOverview, ParkingSlot, ActivityLog } from '../types';
import { StatCard } from '../components/common/StatCard';
import { Badge } from '../components/common/Badge';
import {
  Grid,
  CheckCircle,
  Car,
  Percent,
  Clock,
  Cpu,
  RefreshCw,
  Activity,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';

export const Overview: React.FC = () => {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [trends, setTrends] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const [overviewRes, slotsRes, actRes, trendsRes] = await Promise.all([
        api.get('/dashboard/overview'),
        api.get('/parking/slots'),
        api.get('/dashboard/recent-activity?limit=6'),
        api.get('/analytics/occupancy'),
      ]);

      if (overviewRes.data?.data) setOverview(overviewRes.data.data);
      if (slotsRes.data?.data) setSlots(slotsRes.data.data);
      if (actRes.data?.data) setActivities(actRes.data.data);
      if (trendsRes.data?.data) setTrends(trendsRes.data.data);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => fetchData(), 5000); // 5s live polling
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Top Banner / Welcome */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">System Overview</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time IoT telemetry, slot occupancy, and facility metrics
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-brand-600' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
          <Link
            to="/demo"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-brand-50 border border-brand-200 text-brand-700 hover:bg-brand-100 transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-brand-600" />
            <span>Interactive Simulator</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard
          title="Total Slots"
          value={overview?.total_slots ?? '-'}
          icon={Grid}
          colorScheme="blue"
        />
        <StatCard
          title="Available"
          value={overview?.available_slots ?? '-'}
          icon={CheckCircle}
          colorScheme="emerald"
        />
        <StatCard
          title="Occupied"
          value={overview?.occupied_slots ?? '-'}
          icon={Car}
          colorScheme="rose"
        />
        <StatCard
          title="Occupancy"
          value={overview ? `${overview.occupancy_rate}%` : '-'}
          icon={Percent}
          colorScheme="purple"
        />
        <StatCard
          title="Active Sessions"
          value={overview?.active_sessions ?? '-'}
          icon={Clock}
          colorScheme="amber"
        />
        <StatCard
          title="Online Devices"
          value={overview ? `${overview.online_devices}/${overview.total_devices}` : '-'}
          icon={Cpu}
          colorScheme="blue"
        />
      </div>

      {/* Main Grid: Live Slots Quick Glance & Occupancy Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Quick Live Bay View */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Live Parking Bays</h3>
              <p className="text-xs text-slate-400">Ultrasonic HC-SR04 real-time occupancy</p>
            </div>
            <Link
              to="/live"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
            >
              Full Interactive Bay View
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {slots.slice(0, 4).map((slot) => {
              const isOcc = slot.status === 'OCCUPIED';
              const isAvail = slot.status === 'AVAILABLE';
              const isErr = slot.status === 'SENSOR_ERROR';

              return (
                <div
                  key={slot.id}
                  className={`p-4 rounded-xl border transition-all ${
                    isOcc
                      ? 'bg-rose-50/40 border-rose-200'
                      : isAvail
                      ? 'bg-emerald-50/40 border-emerald-200'
                      : isErr
                      ? 'bg-amber-50/40 border-amber-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-sm text-slate-800">
                      Bay #{slot.slot_number}
                    </span>
                    <Badge status={slot.status} size="sm" />
                  </div>
                  <p className="text-xs text-slate-500 font-medium">{slot.slot_name}</p>
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-200/50">
                    <span>
                      Dist: {slot.last_distance_cm != null ? `${slot.last_distance_cm.toFixed(1)} cm` : 'N/A'}
                    </span>
                    <span>{slot.device_uid || 'Controller'}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Occupancy Chart */}
          <div className="mt-6 pt-6 border-t border-slate-100">
            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
              Hourly Occupancy Trend
            </h4>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends}>
                  <defs>
                    <linearGradient id="colorOcc" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}
                  />
                  <Area type="monotone" dataKey="occupied" stroke="#2563eb" strokeWidth={2} fillOpacity={1} fill="url(#colorOcc)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Live Activity Feed */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Live Activity Feed</h3>
              <p className="text-xs text-slate-400">Events, scans, and servo gates</p>
            </div>
            <Activity className="w-4 h-4 text-brand-600" />
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto">
            {activities.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-xs text-slate-400">
                No recent activity recorded
              </div>
            ) : (
              activities.map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1 hover:bg-slate-100/70 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{act.title}</span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>
                  {act.description && (
                    <p className="text-[11px] text-slate-500">{act.description}</p>
                  )}
                  {act.is_demo && (
                    <span className="inline-block text-[9px] font-bold bg-amber-100 text-amber-800 px-1 rounded">
                      SIMULATED
                    </span>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-center">
            <Link
              to="/activity"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              View Full Activity Log →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
