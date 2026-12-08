import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  Sparkles,
  Play,
  Pause,
  Scan,
  Car,
  CheckCircle2,
  AlertTriangle,
  Cpu,
  RefreshCw,
  Radio,
} from 'lucide-react';

export const DemoMode: React.FC = () => {
  const [demoActive, setDemoActive] = useState(true);
  const [lastEvent, setLastEvent] = useState<string | null>(null);
  const [simulating, setSimulating] = useState(false);
  const { showToast } = useToast();

  const fetchStatus = async () => {
    try {
      const res = await api.get('/demo/status');
      if (res.data?.data) {
        setDemoActive(res.data.data.demo_mode_enabled);
      }
    } catch (err) {
      console.error('Failed to get demo status:', err);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleToggleDemo = async () => {
    try {
      const res = await api.post('/demo/toggle', { enabled: !demoActive });
      setDemoActive(res.data.data.demo_mode_enabled);
      showToast(res.data.message, 'success');
    } catch (err) {
      showToast('Failed to toggle demo mode', 'error');
    }
  };

  const handleSimulateSlot = async (slotNumber: number, state: 'OCCUPIED' | 'AVAILABLE') => {
    setSimulating(true);
    const dist = state === 'OCCUPIED' ? 5.2 : 28.5;
    try {
      await api.post('/devices/ESP32-DEMO-SIMULATOR/telemetry', {
        parking_lot_id: 1,
        slots: [
          {
            slot_number: slotNumber,
            distance_cm: dist,
            status: state,
            sensor_status: 'OK',
          },
        ],
      });
      const msg = `Simulated Slot #${slotNumber} as ${state} (${dist} cm)`;
      setLastEvent(msg);
      showToast(msg, 'success');
    } catch (err) {
      showToast('Slot simulation failed', 'error');
    } finally {
      setSimulating(false);
    }
  };

  const handleSimulateRfid = async (cardUid: string, label: string) => {
    setSimulating(true);
    try {
      const res = await api.post('/rfid/scan', {
        device_id: 'ESP32-DEMO-SIMULATOR',
        card_uid: cardUid,
        event: 'ENTRY_REQUEST',
      });
      const data = res.data?.data;
      const isAuth = data?.authorized;
      const action = data?.action;
      const msg = `Scanned ${label} (${cardUid}): ${isAuth ? 'ACCESS APPROVED (Gate Opened)' : 'ACCESS DENIED'}`;
      setLastEvent(msg);
      showToast(msg, isAuth ? 'success' : 'error');
    } catch (err) {
      showToast('RFID simulation failed', 'error');
    } finally {
      setSimulating(false);
    }
  };

  const handleSimulateHeartbeat = async () => {
    try {
      await api.post('/devices/heartbeat', {
        device_id: 'ESP32-DEMO-SIMULATOR',
        ip_address: '192.168.1.199 (Simulated)',
        firmware_version: '1.2.0-sim',
      });
      const msg = 'Heartbeat pulse received from ESP32-DEMO-SIMULATOR';
      setLastEvent(msg);
      showToast(msg, 'success');
    } catch (err) {
      showToast('Heartbeat failed', 'error');
    }
  };

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-brand-900 via-brand-800 to-indigo-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-brand-200 border border-white/15 text-xs font-semibold backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Full-Stack IoT Hardware Sandbox</span>
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight">Interactive IoT Hardware Simulator</h2>
            <p className="text-sm text-brand-100/80 max-w-xl">
              Allows you to test ultrasonic bay sensors, RFID gate scans, and telemetry workflows
              locally without requiring a physical ESP32 breadboard connected.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <button
              onClick={handleToggleDemo}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md ${
                demoActive
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                  : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
              }`}
            >
              {demoActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{demoActive ? 'Demo Mode Active' : 'Demo Mode Paused'}</span>
            </button>
            <span className="text-[11px] text-brand-200">
              Virtual Controller: <code className="bg-black/30 px-1.5 py-0.5 rounded font-mono">ESP32-DEMO-SIMULATOR</code>
            </span>
          </div>
        </div>
      </div>

      {/* Simulator Control Center */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Ultrasonic Sensor 1 Control */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-brand-600" />
            <h3 className="font-bold text-base text-slate-900">Bay #1 (HC-SR04 A)</h3>
          </div>
          <p className="text-xs text-slate-500">
            Simulate vehicle parking or departure on hardware bay #1 (GPIO 27/34).
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              onClick={() => handleSimulateSlot(1, 'OCCUPIED')}
              disabled={simulating}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-all"
            >
              <Car className="w-4 h-4" />
              <span>Simulate Parked</span>
            </button>
            <button
              onClick={() => handleSimulateSlot(1, 'AVAILABLE')}
              disabled={simulating}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-all"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Simulate Vacant</span>
            </button>
          </div>
        </div>

        {/* Ultrasonic Sensor 2 Control */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-brand-600" />
            <h3 className="font-bold text-base text-slate-900">Bay #2 (HC-SR04 B)</h3>
          </div>
          <p className="text-xs text-slate-500">
            Simulate vehicle parking or departure on hardware bay #2 (GPIO 14/35).
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              onClick={() => handleSimulateSlot(2, 'OCCUPIED')}
              disabled={simulating}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-all"
            >
              <Car className="w-4 h-4" />
              <span>Simulate Parked</span>
            </button>
            <button
              onClick={() => handleSimulateSlot(2, 'AVAILABLE')}
              disabled={simulating}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-all"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Simulate Vacant</span>
            </button>
          </div>
        </div>

        {/* RFID Gate Reader Simulation */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Scan className="w-5 h-5 text-brand-600" />
            <h3 className="font-bold text-base text-slate-900">RFID Entrance Gate (MFRC522)</h3>
          </div>
          <p className="text-xs text-slate-500">
            Simulate swiping cards to verify servo gate actuation and access decisions.
          </p>

          <div className="space-y-2 pt-1">
            <button
              onClick={() => handleSimulateRfid('A3B4219C', 'VIP Executive Card')}
              className="w-full flex items-center justify-between py-2 px-3 rounded-xl text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-200 hover:bg-brand-100 transition-all"
            >
              <span>Swipe Authorized Card (A3B4219C)</span>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">OPENS</span>
            </button>

            <button
              onClick={() => handleSimulateRfid('9F112233', 'Revoked Card')}
              className="w-full flex items-center justify-between py-2 px-3 rounded-xl text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200 hover:bg-rose-50 hover:text-rose-700 transition-all"
            >
              <span>Swipe Revoked Card (9F112233)</span>
              <span className="text-[10px] font-bold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">DENIED</span>
            </button>

            <button
              onClick={() => handleSimulateRfid('UNKNOWN-FFFF', 'Alien Card')}
              className="w-full flex items-center justify-between py-2 px-3 rounded-xl text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200 hover:bg-rose-50 hover:text-rose-700 transition-all"
            >
              <span>Swipe Unregistered Card</span>
              <span className="text-[10px] font-bold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">DENIED</span>
            </button>
          </div>
        </div>
      </div>

      {/* Simulator Console Status */}
      <div className="bg-slate-900 text-slate-100 rounded-2xl p-6 shadow-lg border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-xs font-bold tracking-wider text-slate-300 uppercase">Simulator Console</span>
          </div>
          <button
            onClick={handleSimulateHeartbeat}
            className="flex items-center gap-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-brand-300 transition-colors"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Emit Controller Heartbeat</span>
          </button>
        </div>

        <div className="bg-black/40 rounded-xl p-4 font-mono text-xs text-emerald-400 space-y-1">
          <div>[SIMULATOR READY] Virtual device ESP32-DEMO-SIMULATOR online.</div>
          <div>[STATUS] Distance threshold: 10.0 cm | Gate servo interval: 3000 ms.</div>
          {lastEvent && (
            <div className="text-amber-300">[LAST ACTION] {lastEvent}</div>
          )}
        </div>
      </div>
    </div>
  );
};
