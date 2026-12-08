import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { IoTDevice } from '../types';
import { Badge } from '../components/common/Badge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/common/Modal';
import { Cpu, Plus, Wifi, Activity, Key, RefreshCw } from 'lucide-react';

export const Devices: React.FC = () => {
  const [devices, setDevices] = useState<IoTDevice[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deviceName, setDeviceName] = useState('');
  const [deviceUid, setDeviceUid] = useState('');
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();
  const { showToast } = useToast();

  const isAuthorized = user?.role === 'Super Admin' || user?.role === 'Parking Administrator';

  const fetchDevices = async () => {
    try {
      const res = await api.get('/devices');
      if (res.data?.data) setDevices(res.data.data);
    } catch (err) {
      console.error('Failed to load devices:', err);
    }
  };

  useEffect(() => {
    fetchDevices();
    const interval = setInterval(() => fetchDevices(), 5000);
    return () => clearInterval(interval);
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/devices/register', {
        device_name: deviceName,
        device_uid: deviceUid,
        parking_lot_id: 1,
        firmware_version: '1.2.0-esp32',
      });
      const data = res.data?.data;
      setCreatedKey(data?.api_key || null);
      showToast('Device provisioned successfully', 'success');
      fetchDevices();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Provisioning failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePingHeartbeat = async (deviceUid: string) => {
    try {
      await api.post('/devices/heartbeat', {
        device_id: deviceUid,
        ip_address: '192.168.1.150',
        firmware_version: '1.2.0-esp32',
      });
      showToast(`Heartbeat sent to ${deviceUid}`, 'success');
      fetchDevices();
    } catch (err) {
      showToast('Heartbeat failed', 'error');
    }
  };

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">IoT Controllers & Hardware</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            ESP32 microcontrollers, servo gate drivers, and sensor network nodes
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchDevices}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          {isAuthorized && (
            <button
              onClick={() => {
                setCreatedKey(null);
                setDeviceName('');
                setDeviceUid('');
                setIsModalOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-brand-600 text-white hover:bg-brand-700 shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Provision ESP32 Node</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {devices.map((d) => (
          <div key={d.id} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-brand-600 flex items-center justify-center">
                  <Cpu className="w-5 h-5" />
                </div>
                <div className="flex items-center gap-2">
                  {d.is_demo && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                      SIMULATOR
                    </span>
                  )}
                  <Badge status={d.status} size="sm" />
                </div>
              </div>

              <h3 className="font-bold text-base text-slate-900">{d.device_name}</h3>
              <p className="font-mono text-xs text-brand-600 font-semibold mt-0.5">{d.device_uid}</p>

              <div className="mt-4 space-y-2 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">IP Address</span>
                  <span className="font-mono">{d.ip_address || '192.168.1.150'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Firmware</span>
                  <span className="font-mono">{d.firmware_version}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Assigned Facility</span>
                  <span>{d.parking_lot_name || 'Central Plaza Smart Garage'}</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-400">
                  <span>Last Heartbeat</span>
                  <span>{new Date(d.last_seen).toLocaleTimeString()}</span>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                onClick={() => handlePingHeartbeat(d.device_uid)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-brand-50 hover:text-brand-700 transition-colors flex items-center gap-1.5"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Test Heartbeat</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Provision IoT Controller Node"
      >
        {createdKey ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">
              <p className="font-bold mb-1">Device Successfully Provisioned!</p>
              <p className="text-slate-600">
                Copy this API key now. It is hashed in the database and cannot be retrieved later:
              </p>
              <div className="mt-2 p-2 bg-white rounded-lg border font-mono text-slate-900 font-bold select-all break-all">
                {createdKey}
              </div>
            </div>
            <button
              onClick={() => setIsModalOpen(false)}
              className="w-full py-2 text-xs font-semibold rounded-xl bg-brand-600 text-white hover:bg-brand-700"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Device Identifier</label>
              <input
                type="text"
                required
                value={deviceUid}
                onChange={(e) => setDeviceUid(e.target.value.toUpperCase())}
                placeholder="e.g. ESP32-PARKING-002"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Friendly Name</label>
              <input
                type="text"
                required
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                placeholder="e.g. East Entrance Gate Controller"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {submitting ? 'Generating...' : 'Provision Device'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
