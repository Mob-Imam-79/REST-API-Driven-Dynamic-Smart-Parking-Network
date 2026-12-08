import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { ParkingSlot } from '../types';
import { Badge } from '../components/common/Badge';
import { useToast } from '../context/ToastContext';
import {
  Car,
  CheckCircle,
  AlertTriangle,
  HelpCircle,
  RefreshCw,
  Radio,
  SlidersHorizontal,
  Cpu,
} from 'lucide-react';

export const LiveParking: React.FC = () => {
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'AVAILABLE' | 'OCCUPIED' | 'SENSOR_ERROR'>('ALL');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { showToast } = useToast();

  const fetchSlots = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await api.get('/parking/slots');
      if (res.data?.data) {
        setSlots(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load slots:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSlots();
    if (!autoRefresh) return;
    const interval = setInterval(() => fetchSlots(), 3000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const filteredSlots = slots.filter((slot) => {
    if (filter === 'ALL') return true;
    return slot.status === filter;
  });

  const availableCount = slots.filter((s) => s.status === 'AVAILABLE').length;
  const occupiedCount = slots.filter((s) => s.status === 'OCCUPIED').length;
  const errorCount = slots.filter((s) => s.status === 'SENSOR_ERROR').length;

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-emerald-600 animate-pulse" />
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Live Parking Monitor</h2>
          </div>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time ultrasonic bay sensors synchronized with ESP32 controllers
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 bg-white px-3 py-2 rounded-xl border border-slate-200 cursor-pointer shadow-xs">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded text-brand-600 focus:ring-brand-500"
            />
            <span>Auto Live Poll (3s)</span>
          </label>

          <button
            onClick={() => fetchSlots(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-brand-600' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/80 pb-4">
        <button
          onClick={() => setFilter('ALL')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            filter === 'ALL'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          All Bays ({slots.length})
        </button>

        <button
          onClick={() => setFilter('AVAILABLE')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            filter === 'AVAILABLE'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100/70'
          }`}
        >
          <CheckCircle className="w-3.5 h-3.5" />
          <span>Available ({availableCount})</span>
        </button>

        <button
          onClick={() => setFilter('OCCUPIED')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            filter === 'OCCUPIED'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'bg-rose-50 border border-rose-200 text-rose-800 hover:bg-rose-100/70'
          }`}
        >
          <Car className="w-3.5 h-3.5" />
          <span>Occupied ({occupiedCount})</span>
        </button>

        <button
          onClick={() => setFilter('SENSOR_ERROR')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            filter === 'SENSOR_ERROR'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100/70'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Sensor Faults ({errorCount})</span>
        </button>
      </div>

      {/* Parking Grid Visualization */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {filteredSlots.map((slot) => {
          const isOcc = slot.status === 'OCCUPIED';
          const isAvail = slot.status === 'AVAILABLE';
          const isErr = slot.status === 'SENSOR_ERROR';

          return (
            <div
              key={slot.id}
              className={`rounded-2xl p-6 border transition-all duration-300 relative overflow-hidden bg-white shadow-xs ${
                isOcc
                  ? 'border-rose-300 ring-2 ring-rose-500/10'
                  : isAvail
                  ? 'border-emerald-300 ring-2 ring-emerald-500/10'
                  : isErr
                  ? 'border-amber-300 ring-2 ring-amber-500/10'
                  : 'border-slate-200'
              }`}
            >
              {/* Status Header */}
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  BAY #{slot.slot_number}
                </span>
                <Badge status={slot.status} size="sm" />
              </div>

              {/* Bay Graphic */}
              <div
                className={`h-28 rounded-xl flex flex-col items-center justify-center border-2 border-dashed transition-all ${
                  isOcc
                    ? 'bg-rose-50/60 border-rose-300 text-rose-600'
                    : isAvail
                    ? 'bg-emerald-50/60 border-emerald-300 text-emerald-600'
                    : 'bg-slate-50 border-slate-300 text-slate-400'
                }`}
              >
                {isOcc && <Car className="w-12 h-12 animate-bounce-subtle" />}
                {isAvail && <CheckCircle className="w-10 h-10 opacity-70" />}
                {isErr && <AlertTriangle className="w-10 h-10 text-amber-500" />}
                {!isOcc && !isAvail && !isErr && <HelpCircle className="w-10 h-10" />}

                <span className="mt-2 text-xs font-bold">
                  {isOcc ? 'VEHICLE PARKED' : isAvail ? 'BAY AVAILABLE' : 'CHECK SENSOR'}
                </span>
              </div>

              {/* Bay Details */}
              <div className="mt-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Bay Name</span>
                  <span className="font-semibold text-slate-800">{slot.slot_name}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Measured Distance</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {slot.last_distance_cm != null ? `${slot.last_distance_cm.toFixed(1)} cm` : 'No reading'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Controller</span>
                  <span className="font-mono text-[11px] text-slate-600 flex items-center gap-1">
                    <Cpu className="w-3 h-3 text-slate-400" />
                    {slot.device_uid || 'ESP32-PARKING-001'}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-400">
                  <span>Last Updated</span>
                  <span>{new Date(slot.last_updated).toLocaleTimeString()}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
