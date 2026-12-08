import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { ParkingSlot } from '../types';
import { Badge } from '../components/common/Badge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/common/Modal';
import { Plus, Edit2, Sliders, RefreshCw } from 'lucide-react';

export const ParkingSlots: React.FC = () => {
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<ParkingSlot | null>(null);
  const [slotNumber, setSlotNumber] = useState(1);
  const [slotName, setSlotName] = useState('');
  const [status, setStatus] = useState('AVAILABLE');
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();
  const { showToast } = useToast();

  const isAuthorized = user?.role === 'Super Admin' || user?.role === 'Parking Administrator';

  const fetchSlots = async () => {
    try {
      const res = await api.get('/parking/slots');
      if (res.data?.data) setSlots(res.data.data);
    } catch (err) {
      console.error('Failed to load slots:', err);
    }
  };

  useEffect(() => {
    fetchSlots();
  }, []);

  const openCreateModal = () => {
    setEditingSlot(null);
    setSlotNumber(slots.length + 1);
    setSlotName(`Bay #${slots.length + 1}`);
    setStatus('AVAILABLE');
    setIsModalOpen(true);
  };

  const openEditModal = (slot: ParkingSlot) => {
    setEditingSlot(slot);
    setSlotNumber(slot.slot_number);
    setSlotName(slot.slot_name);
    setStatus(slot.status);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingSlot) {
        await api.put(`/parking/slots/${editingSlot.id}`, { slot_name: slotName, status });
        showToast('Bay updated successfully', 'success');
      } else {
        await api.post('/parking/slots', {
          parking_lot_id: 1,
          slot_number: Number(slotNumber),
          slot_name: slotName,
          status,
        });
        showToast('Bay created successfully', 'success');
      }
      setIsModalOpen(false);
      fetchSlots();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Operation failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Parking Bays & Slots</h2>
          <p className="text-sm text-slate-500 mt-0.5">Manage physical bays and sensor assignments</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchSlots}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          {isAuthorized && (
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-brand-600 text-white hover:bg-brand-700 shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add Parking Bay</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50/70 text-slate-400 font-semibold border-b border-slate-100">
            <tr>
              <th className="px-6 py-4">Bay #</th>
              <th className="px-6 py-4">Bay Identifier</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Measured Distance</th>
              <th className="px-6 py-4">IoT Controller</th>
              <th className="px-6 py-4">Last Updated</th>
              {isAuthorized && <th className="px-6 py-4 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {slots.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50/60 transition-colors">
                <td className="px-6 py-4 font-bold text-slate-900">#{s.slot_number}</td>
                <td className="px-6 py-4 font-medium text-slate-800">{s.slot_name}</td>
                <td className="px-6 py-4">
                  <Badge status={s.status} size="sm" />
                </td>
                <td className="px-6 py-4 font-mono font-medium text-slate-600">
                  {s.last_distance_cm != null ? `${s.last_distance_cm.toFixed(1)} cm` : '—'}
                </td>
                <td className="px-6 py-4 font-mono text-[11px] text-slate-500">{s.device_uid || 'ESP32-PARKING-001'}</td>
                <td className="px-6 py-4 text-slate-400">{new Date(s.last_updated).toLocaleTimeString()}</td>
                {isAuthorized && (
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => openEditModal(s)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSlot ? `Edit Bay #${editingSlot.slot_number}` : 'Provision New Parking Bay'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Bay Number</label>
            <input
              type="number"
              required
              disabled={!!editingSlot}
              value={slotNumber}
              onChange={(e) => setSlotNumber(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-hidden disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Bay Name / Label</label>
            <input
              type="text"
              required
              value={slotName}
              onChange={(e) => setSlotName(e.target.value)}
              placeholder="Bay 1 - HC-SR04 A"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="AVAILABLE">AVAILABLE (Empty)</option>
              <option value="OCCUPIED">OCCUPIED (Parked)</option>
              <option value="SENSOR_ERROR">SENSOR_ERROR (Fault)</option>
              <option value="UNKNOWN">UNKNOWN</option>
            </select>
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
              {submitting ? 'Saving...' : editingSlot ? 'Update Bay' : 'Create Bay'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
