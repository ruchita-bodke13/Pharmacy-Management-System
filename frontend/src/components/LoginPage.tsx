import React, { useState, useEffect } from 'react';
import { usePharmacy } from '../context/PharmacyContext';
import { Pill, Shield, UserCheck, AlertCircle } from 'lucide-react';
import { User } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const LoginPage: React.FC = () => {
  const { login, users, addCashier } = usePharmacy();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadingUser, setLoadingUser] = useState<string | null>(null);
  const [activeUsers, setActiveUsers] = useState<User[]>(users);

  // Sync users with backend on mount so any newly added cashier from MySQL / SQLite is visible
  useEffect(() => {
    fetch(`${API_BASE}/auth/users`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setActiveUsers(data);
          data.forEach(u => {
            if (u.role === 'CASHIER') addCashier(u);
          });
        }
      })
      .catch(() => {});
  }, []);

  // Update whenever context users change
  useEffect(() => {
    setActiveUsers(users);
  }, [users]);

  const adminUser = activeUsers.find(u => u.role === 'ADMIN');
  const cashiers  = activeUsers.filter(u => u.role === 'CASHIER');

  const handleQuickLogin = async (user: User) => {
    setErrorMessage(null);
    setLoadingUser(user.id);
    await new Promise(r => setTimeout(r, 200));
    const res = login(user.email, user.password || 'cashier');
    setLoadingUser(null);
    if (!res.success) setErrorMessage(res.message);
  };

  return (
    <div
      className="min-h-screen bg-[#F5F8FC] flex flex-col items-center justify-center p-6"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      {/* Brand */}
      <div className="flex flex-col items-center mb-8">
        <div className="w-16 h-16 rounded-2xl bg-[#10847E] flex items-center justify-center shadow-lg mb-3">
          <Pill size={32} className="text-white" />
        </div>
        <h1 className="text-2xl font-bold text-[#30363C] tracking-tight">MediCare</h1>
        <p className="text-sm text-[#8897A2] mt-0.5">Pharmacy Management System</p>
      </div>

      {/* Login Card */}
      <div className="bg-white rounded-2xl shadow-[0_4px_24px_rgba(33,33,33,0.08)] border border-[#E6EBF4] w-full max-w-md p-7">
        <h2 className="text-base font-semibold text-[#30363C] text-center mb-1">
          Select Account to Sign In
        </h2>
        <p className="text-xs text-[#8897A2] text-center mb-6">
          1-click demo login &bull; No password required
        </p>

        <div className="space-y-4">
          {/* Admin Section */}
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8897A2] block mb-2 px-1">
              Store Owner / Management
            </span>
            {adminUser && (
              <button
                key={adminUser.id}
                onClick={() => handleQuickLogin(adminUser)}
                disabled={loadingUser !== null}
                className="w-full flex items-center gap-3.5 p-3.5 rounded-xl border-2 border-[#E6EBF4] hover:border-[#10847E] hover:bg-[#E8F7F3] transition-all group disabled:opacity-60 text-left"
              >
                <div className="w-11 h-11 rounded-xl bg-[#E8F7F3] group-hover:bg-[#10847E] flex items-center justify-center transition-colors flex-shrink-0">
                  <Shield size={20} className="text-[#10847E] group-hover:text-white transition-colors" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#30363C] truncate">
                    {loadingUser === adminUser.id ? 'Signing in…' : adminUser.name}
                  </p>
                  <p className="text-xs text-[#8897A2] truncate">Full Admin Access (Catalog, Reports, Staff)</p>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#10847E] text-white flex-shrink-0">
                  Admin
                </span>
              </button>
            )}
          </div>

          {/* Cashiers Section */}
          <div>
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8897A2]">
                Counter Cashiers ({cashiers.length})
              </span>
              <span className="text-[10px] text-[#10847E] font-medium">POS &amp; Dispensing</span>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {cashiers.map(cashier => (
                <button
                  key={cashier.id}
                  onClick={() => handleQuickLogin(cashier)}
                  disabled={loadingUser !== null}
                  className="w-full flex items-center gap-3.5 p-3 rounded-xl border-2 border-[#E6EBF4] hover:border-blue-500 hover:bg-blue-50 transition-all group disabled:opacity-60 text-left"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-50 group-hover:bg-blue-600 flex items-center justify-center transition-colors flex-shrink-0">
                    <UserCheck size={18} className="text-blue-600 group-hover:text-white transition-colors" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#30363C] truncate">
                      {loadingUser === cashier.id ? 'Signing in…' : cashier.name}
                    </p>
                    <p className="text-xs text-[#8897A2] truncate">
                      {cashier.shift || 'Counter Cashier'}
                    </p>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-600 text-white flex-shrink-0">
                    Cashier
                  </span>
                </button>
              ))}

              {cashiers.length === 0 && (
                <div className="p-3 text-center text-xs text-[#8897A2] border border-dashed rounded-xl">
                  No cashiers registered yet. Admin can add cashiers from "Manage Staff".
                </div>
              )}
            </div>
          </div>
        </div>

        {errorMessage && (
          <div className="mt-4 flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
            <AlertCircle size={14} className="flex-shrink-0" />
            {errorMessage}
          </div>
        )}
      </div>

      <p className="text-[11px] text-[#B4C0D3] mt-6">MediCare Pharmacy &bull; Internal Staff Portal</p>
    </div>
  );
};
