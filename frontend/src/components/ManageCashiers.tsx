import React, { useState, useEffect } from 'react';
import { usePharmacy } from '../context/PharmacyContext';
import { UserPlus, Trash2, User, Mail, Lock, Clock, X } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const ManageCashiers: React.FC = () => {
  const { users, currentUser, showToast, addCashier, removeCashier } = usePharmacy();
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cashierList, setCashierList] = useState(() =>
    users.filter(u => u.role === 'CASHIER')
  );

  useEffect(() => {
    fetch(`${API_BASE}/auth/users`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setCashierList(data.filter((u: any) => u.role === 'CASHIER'));
        }
      })
      .catch(() => {});
  }, []);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    shift: 'Morning'
  });

  const handleField = (field: string, value: string) =>
    setForm(prev => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      showToast('Please fill all required fields.', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/auth/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Id': currentUser?.id || ''
        },
        body: JSON.stringify(form)
      });

      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to register cashier.', 'error');
      } else {
        showToast(`Cashier "${form.name}" registered successfully.`, 'success');
        setCashierList(prev => [...prev, data.user]);
        addCashier(data.user);
        setForm({ name: '', email: '', password: '', shift: 'Morning' });
        setShowForm(false);
      }
    } catch {
      showToast('Could not connect to server.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (userId: string, userName: string) => {
    if (!window.confirm(`Remove cashier "${userName}"? They will no longer be able to log in.`)) return;

    try {
      const res = await fetch(`${API_BASE}/auth/users/${userId}`, {
        method: 'DELETE',
        headers: { 'X-User-Id': currentUser?.id || '' }
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not remove cashier.', 'error');
      } else {
        showToast(`${userName} has been removed.`, 'success');
        setCashierList(prev => prev.filter(u => u.id !== userId));
        removeCashier(userId);
      }
    } catch {
      showToast('Could not connect to server.', 'error');
    }
  };

  return (
    <div className="p-6 space-y-6">

      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#30363C]">Manage Staff</h1>
          <p className="text-sm text-[#8897A2] mt-0.5">Register and manage cashier accounts</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="btn-primary flex items-center gap-2 px-4 py-2 text-sm"
        >
          <UserPlus size={16} />
          Add Cashier
        </button>
      </div>

      {/* Add Cashier Form */}
      {showForm && (
        <div className="pe-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-[#30363C] flex items-center gap-2">
              <UserPlus size={18} className="text-[#10847E]" />
              Register New Cashier
            </h2>
            <button
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-lg text-[#B4C0D3] hover:text-[#30363C] hover:bg-[#F5F8FC] transition"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="pe-label flex items-center gap-1.5">
                <User size={12} className="text-[#8897A2]" /> Full Name <span className="text-red-500">*</span>
              </label>
              <input
                className="pe-input"
                placeholder="e.g. Priya Sharma"
                value={form.name}
                onChange={e => handleField('name', e.target.value)}
                required
              />
            </div>

            <div>
              <label className="pe-label flex items-center gap-1.5">
                <Mail size={12} className="text-[#8897A2]" /> Email Address <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                className="pe-input"
                placeholder="cashier@pharmapulse.in"
                value={form.email}
                onChange={e => handleField('email', e.target.value)}
                required
              />
            </div>

            <div>
              <label className="pe-label flex items-center gap-1.5">
                <Lock size={12} className="text-[#8897A2]" /> Password <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                className="pe-input"
                placeholder="Set a secure password"
                value={form.password}
                onChange={e => handleField('password', e.target.value)}
                required
              />
            </div>

            <div>
              <label className="pe-label flex items-center gap-1.5">
                <Clock size={12} className="text-[#8897A2]" /> Shift
              </label>
              <select
                className="pe-input"
                value={form.shift}
                onChange={e => handleField('shift', e.target.value)}
              >
                <option>Morning</option>
                <option>Afternoon</option>
                <option>Evening</option>
                <option>Night</option>
                <option>Full Day</option>
              </select>
            </div>

            <div className="md:col-span-2 flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-sm text-[#4F585E] border border-[#E6EBF4] rounded-lg hover:bg-[#F5F8FC] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary px-5 py-2 text-sm flex items-center gap-2"
              >
                {submitting ? (
                  <span className="inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : (
                  <UserPlus size={15} />
                )}
                {submitting ? 'Registering…' : 'Register Cashier'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Cashier List */}
      <div className="pe-card">
        <div className="px-5 py-4 border-b border-[#E6EBF4]">
          <h2 className="font-semibold text-[#30363C] text-sm">
            Active Cashiers
            <span className="ml-2 px-2 py-0.5 rounded-full bg-[#E8F7F3] text-[#10847E] text-xs font-bold">
              {cashierList.length}
            </span>
          </h2>
        </div>

        {cashierList.length === 0 ? (
          <div className="p-12 text-center text-[#8897A2] text-sm">
            No cashier accounts yet. Click <strong>Add Cashier</strong> to register one.
          </div>
        ) : (
          <table className="pe-table w-full">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Shift</th>
                <th>Role</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {cashierList.map(user => (
                <tr key={user.id}>
                  <td className="font-medium text-[#30363C]">{user.name}</td>
                  <td className="text-[#4F585E]">{user.email}</td>
                  <td>
                    <span className="badge-info">{user.shift || '—'}</span>
                  </td>
                  <td>
                    <span className="badge-success">Cashier</span>
                  </td>
                  <td className="text-right">
                    <button
                      onClick={() => handleRemove(user.id, user.name)}
                      title="Remove cashier"
                      className="p-1.5 rounded text-[#B4C0D3] hover:text-red-500 hover:bg-red-50 transition"
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
