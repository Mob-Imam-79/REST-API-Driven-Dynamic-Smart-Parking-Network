import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { ParkingLot } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/common/Modal';
import { Building2, Plus, MapPin, Edit2, Trash2, CheckCircle2 } from 'lucide-react';

export const ParkingLots: React.FC = () => {
  const [lots, setLots] = useState<ParkingLot[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLot, setEditingLot] = useState<ParkingLot | null>(null);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();
  const { showToast } = useToast();

  const isAuthorized = user?.role === 'Super Admin' || user?.role === 'Parking Administrator';

  const fetchLots = async () => {
    try {
      const res = await api.get('/parking/lots');
      if (res.data?.data) setLots(res.data.data);
    } catch (err) {
      console.error('Failed to load lots:', err);
    }
  };

  useEffect(() => {
    fetchLots();
  }, []);

  const openCreateModal = () => {
    setEditingLot(null);
    setName('');
    setLocation('');
    setDescription('');
    setIsModalOpen(true);
  };

  const openEditModal = (lot: ParkingLot) => {
    setEditingLot(lot);
    setName(lot.name);
    setLocation(lot.location);
    setDescription(lot.description || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingLot) {
        await api.put(`/parking/lots/${editingLot.id}`, { name, location, description });
        showToast('Parking lot updated successfully', 'success');
      } else {
        await api.post('/parking/lots', { name, location, description });
        showToast('Parking lot created successfully', 'success');
      }
      setIsModalOpen(false);
      fetchLots();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Operation failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (lotId: number) => {
    if (!window.confirm('Are you sure you want to delete this parking facility?')) return;
    try {
      await api.delete(`/parking/lots/${lotId}`);
      showToast('Parking lot deleted', 'success');
      fetchLots();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Delete failed', 'error');
    }
  };

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Parking Facilities</h2>
          <p className="text-sm text-slate-500 mt-0.5">Manage connected garages, zones, and facilities</p>
        </div>

        {isAuthorized && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-brand-600 text-white hover:bg-brand-700 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Facility</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {lots.map((lot) => {
          const occPct = lot.total_slots > 0 ? Math.round((lot.occupied_slots / lot.total_slots) * 100) : 0;
          return (
            <div key={lot.id} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-brand-600 flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  {isAuthorized && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(lot)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {user?.role === 'Super Admin' && (
                        <button
                          onClick={() => handleDelete(lot.id)}
                          className="p-1.5 rounded-lg text-rose-400 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <h3 className="font-bold text-base text-slate-900">{lot.name}</h3>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                  <span className="truncate">{lot.location}</span>
                </div>
                {lot.description && (
                  <p className="mt-2 text-xs text-slate-400 line-clamp-2">{lot.description}</p>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-500">Live Occupancy</span>
                  <span className="text-slate-800">{lot.occupied_slots} / {lot.total_slots} ({occPct}%)</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      occPct > 85 ? 'bg-rose-500' : occPct > 50 ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${occPct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingLot ? 'Edit Facility' : 'Create New Facility'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Facility Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Downtown Parking Annex"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Location Address</label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="100 Main St, Suite 4B"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Multi-story garage with IoT ultrasonic sensors..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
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
              {submitting ? 'Saving...' : editingLot ? 'Save Changes' : 'Create Facility'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
