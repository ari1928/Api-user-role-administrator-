import React from 'react';
import { User, Role } from '../types';
import { Shield, Key, Eye, UserCheck, LogOut, Info } from 'lucide-react';

interface SimulationHeaderProps {
  currentUser: User | null;
  users: User[];
  roles: Role[];
  onSelectUser: (user: User | null) => void;
}

export default function SimulationHeader({
  currentUser,
  users,
  roles,
  onSelectUser,
}: SimulationHeaderProps) {
  const currentRole = currentUser
    ? roles.find((r) => r.id === currentUser.roleId)
    : null;

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 p-4 md:px-6">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-indigo-500/15 rounded text-indigo-400">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">Express RBAC Portal</h1>
              <p className="text-xs text-slate-400">
                Playground & Dashboard Manajemen Hak Akses Pengguna
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* User selector */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
              Simulasi Pengguna Aktif:
            </label>
            <div className="flex items-center gap-2">
              <select
                id="simulated-user-select"
                value={currentUser?.id || 'anonymous'}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'anonymous') {
                    onSelectUser(null);
                  } else {
                    const found = users.find((u) => u.id === val);
                    if (found) onSelectUser(found);
                  }
                }}
                className="bg-slate-800 border border-slate-700 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block w-full p-2 text-white font-medium cursor-pointer"
              >
                <option value="anonymous" className="bg-slate-800">
                  👤 Anonymous Guest (Tanpa Login)
                </option>
                {users.map((user) => {
                  const r = roles.find((role) => role.id === user.roleId);
                  return (
                    <option key={user.id} value={user.id} className="bg-slate-800">
                      {user.username} ({r?.name || 'No Role'}) {!user.isActive ? '• [Nonaktif]' : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* User Profile Summary */}
          <div className="flex items-center gap-3 bg-slate-950/60 border border-slate-800/80 rounded-lg p-2.5 min-w-[240px]">
            {currentUser ? (
              <>
                <img
                  src={currentUser.avatar}
                  alt={currentUser.username}
                  className="w-10 h-10 rounded-full object-cover ring-2 ring-indigo-500/30"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold text-white truncate">
                      {currentUser.username}
                    </p>
                    {!currentUser.isActive && (
                      <span className="bg-rose-500/10 text-rose-400 text-[9px] px-1.5 py-0.2 rounded font-medium border border-rose-500/20">
                        Inaktif
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 truncate">{currentUser.email}</p>
                  <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded text-[10px] font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                    <Shield className="w-3 h-3" />
                    {currentRole?.name || 'Tanpa Peran'}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-3 w-full py-1 text-slate-400">
                <div className="p-2 bg-slate-800/80 rounded-full">
                  <LogOut className="w-5 h-5 text-slate-500" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-300">Tamu Anonim</p>
                  <p className="text-xs text-slate-500">Silakan pilih pengguna untuk simulasi</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Permissions banner */}
      <div className="max-w-7xl mx-auto mt-3 pt-3 border-t border-slate-800/60 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-400 font-medium">Izin Aktif (Active Permissions):</span>
        {currentRole && currentRole.permissions.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {currentRole.permissions.map((p) => (
              <span
                key={p}
                className="px-2 py-0.5 bg-emerald-500/10 text-emerald-300 rounded text-[11px] font-mono border border-emerald-500/20"
              >
                {p}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-slate-500 font-mono italic">
            {currentUser && !currentUser.isActive 
              ? 'Akun nonaktif - tidak memiliki izin' 
              : 'Tidak ada izin (Semua akses API ditolak except publik/auth)'}
          </span>
        )}
      </div>
    </header>
  );
}
