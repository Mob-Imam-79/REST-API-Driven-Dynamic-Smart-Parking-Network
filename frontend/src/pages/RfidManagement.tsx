import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { RFIDCard, User } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/common/Modal';
import {
  CreditCard,
  Plus,
  ShieldCheck,
  ShieldAlert,
  Trash2,
  CheckCircle,
  XCircle,
  Scan,
} from 'lucide-react';

export const RfidManagement: React.FC = () => {
  const [cards, setCards] = useState<RFIDCard[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [uid, setUid] = useState('');
  const [cardName, setCardName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();
  const { showToast } = useToast();

  const isAuthorized = user?.role === 'Super Admin' || user?.role === 'Parking Administrator';

  const fetchCards = async () => {
    try {
      const res = await api.get('/rfid/cards');
      if (res.data?.data) setCards(res.data.data);
    } catch (err) {
      console.error('Failed to load cards:', err);
    }
  };

  useEffect(() => {
    fetchCards();
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/rfid/cards', { uid, card_name: cardName, is_authorized: true });
      showToast('RFID Card registered successfully', 'success');
      setIsModalOpen(false);
      setUid('');
      setCardName('');
      fetchCards();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Registration failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleAuthorization = async (card: RFIDCard) => {
    try {
      const endpoint = card.is_authorized
        ? `/rfid/cards/${card.id}/revoke`
        : `/rfid/cards/${card.id}/authorize`;
      await api.post(endpoint);
      showToast(
        card.is_authorized ? `Revoked access for ${card.card_name}` : `Authorized ${card.card_name}`,
        'success'
      );
      fetchCards();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Action failed', 'error');
    }
  };

  const handleDelete = async (cardId: number) => {
    if (!window.confirm('Are you sure you want to delete this RFID card?')) return;
    try {
      await api.delete(`/rfid/cards/${cardId}`);
      showToast('Card deleted', 'success');
      fetchCards();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Delete failed', 'error');
    }
  };

  const handleTestScan = async (cardUid: string) => {
    try {
      const res = await api.post('/rfid/scan', {
        device_id: 'ESP32-PARKING-001',
        card_uid: cardUid,
      });
      const data = res.data?.data;
      if (data?.authorized) {
        showToast(`Test Scan: Access GRANTED! ${data.message}`, 'success');
      } else {
        showToast(`Test Scan: Access DENIED! ${data.message}`, 'error');
      }
    } catch (err: any) {
      showToast('Scan test failed', 'error');
    }
  };

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">RFID Card Registry</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Credential authorization, vehicle passes, and gate access policies
          </p>
        </div>

        {isAuthorized && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-brand-600 text-white hover:bg-brand-700 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Enroll New Card</span>
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50/70 text-slate-400 font-semibold border-b border-slate-100">
            <tr>
              <th className="px-6 py-4">Card UID</th>
              <th className="px-6 py-4">Card Name / Vehicle</th>
              <th className="px-6 py-4">Assigned User</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Authorization</th>
              <th className="px-6 py-4">Enrolled At</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cards.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                <td className="px-6 py-4 font-mono font-bold text-slate-900">{c.uid}</td>
                <td className="px-6 py-4 font-medium text-slate-800">{c.card_name}</td>
                <td className="px-6 py-4 text-slate-600">{c.user_name || 'Driver / Guest'}</td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold text-[11px] px-2 py-0.5 rounded-full ${
                      c.is_active
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {c.is_active ? 'Active' : 'Deactivated'}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold text-[11px] px-2 py-0.5 rounded-full ${
                      c.is_authorized
                        ? 'bg-blue-50 text-brand-700 border border-blue-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {c.is_authorized ? (
                      <>
                        <ShieldCheck className="w-3 h-3 text-brand-600" />
                        <span>Authorized</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="w-3 h-3 text-rose-600" />
                        <span>Revoked</span>
                      </>
                    )}
                  </span>
                </td>
                <td className="px-6 py-4 text-slate-400">
                  {new Date(c.created_at).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => handleTestScan(c.uid)}
                      title="Simulate Card Scan at Gate"
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-brand-50 hover:text-brand-700 transition-colors flex items-center gap-1"
                    >
                      <Scan className="w-3 h-3" />
                      <span>Test Scan</span>
                    </button>
                    {isAuthorized && (
                      <button
                        onClick={() => handleToggleAuthorization(c)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          c.is_authorized
                            ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {c.is_authorized ? 'Revoke' : 'Authorize'}
                      </button>
                    )}
                    {user?.role === 'Super Admin' && (
                      <button
                        onClick={() => handleDelete(c.id)}
                        className="p-1.5 rounded-lg text-rose-400 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Enroll RFID Card"
      >
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Card UID (Hex Code)
            </label>
            <input
              type="text"
              required
              value={uid}
              onChange={(e) => setUid(e.target.value.toUpperCase())}
              placeholder="e.g. A3B4219C"
              className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Card Label / Vehicle Plate
            </label>
            <input
              type="text"
              required
              value={cardName}
              onChange={(e) => setCardName(e.target.value)}
              placeholder="e.g. Tesla Model 3 (ABC-1234)"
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
              {submitting ? 'Enrolling...' : 'Enroll Card'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
