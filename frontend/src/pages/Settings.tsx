import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Settings as SettingsIcon,
  User,
  Shield,
  Sliders,
  Network,
  Cpu,
  CheckCircle,
} from 'lucide-react';

export const Settings: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [threshold, setThreshold] = useState('10.0');
  const [gateDuration, setGateDuration] = useState('3');
  const [timeout, setTimeoutSec] = useState('60');

  const handleSaveParameters = (e: React.FormEvent) => {
    e.preventDefault();
    showToast('Hardware operating parameters updated', 'success');
  };

  return (
    <div className="p-8 space-y-8 max-w-5xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">System & Hardware Settings</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Global thresholds, device timeouts, and authentication policy
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* User Profile Card */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs h-fit space-y-4">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-brand-600" />
            <h3 className="font-bold text-base text-slate-900">User Profile</h3>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <div className="w-12 h-12 rounded-full bg-brand-100 text-brand-700 font-bold text-lg flex items-center justify-center border border-brand-200">
              {user?.name.charAt(0)}
            </div>
            <div>
              <p className="font-bold text-sm text-slate-900">{user?.name}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
              <span className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
                {user?.role}
              </span>
            </div>
          </div>
        </div>

        {/* Hardware Operating Parameters Form */}
        <div className="md:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-6">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-brand-600" />
            <h3 className="font-bold text-base text-slate-900">IoT Hardware Calibration Parameters</h3>
          </div>

          <form onSubmit={handleSaveParameters} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ultrasonic Occupancy Threshold (cm)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.5"
                  value={threshold}
                  onChange={(e) => setThreshold(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-brand-500/20"
                />
                <span className="text-xs text-slate-400 font-medium">cm</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Measured distance strictly below 10 cm marks a bay as OCCUPIED.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Gate Servo Open Interval (Seconds)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={gateDuration}
                  onChange={(e) => setGateDuration(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-brand-500/20"
                />
                <span className="text-xs text-slate-400 font-medium">sec</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Duration the SG90 servo motor remains at 90 degrees before closing safely.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Device Offline Heartbeat Timeout (Seconds)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={timeout}
                  onChange={(e) => setTimeoutSec(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-brand-500/20"
                />
                <span className="text-xs text-slate-400 font-medium">sec</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                If no heartbeat is received within this timeout, controller status transitions to OFFLINE.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-brand-600 text-white hover:bg-brand-700 shadow-sm transition-all"
              >
                Save Hardware Configuration
              </button>
            </div>
          </form>

          {/* Network API Info Box */}
          <div className="pt-6 border-t border-slate-100">
            <div className="flex items-center gap-2 mb-2 text-slate-800 font-semibold text-xs">
              <Network className="w-4 h-4 text-brand-600" />
              <span>Physical ESP32 Network Endpoint Info</span>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px] text-slate-700 space-y-1">
              <div>Base API URL: <span className="font-bold text-brand-700">http://&lt;YOUR_MAC_LAN_IP&gt;:5001/api/v1</span></div>
              <div>Telemetry Route: <span className="text-slate-600">POST /devices/{`{device_uid}`}/telemetry</span></div>
              <div>RFID Scan Route: <span className="text-slate-600">POST /rfid/scan</span></div>
              <div>Heartbeat Route: <span className="text-slate-600">POST /devices/heartbeat</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
