import React, { useState } from 'react';
import { User, Role } from '../types';
import { UserPlus, Pencil, Trash2, ShieldAlert, Check, X, Shield } from 'lucide-react';

interface UserManagementProps {
  users: User[];
  roles: Role[];
  currentSimulatedUser: User | null;
  onRefresh: () => void;
}

export default function UserManagement({
  users,
  roles,
  currentSimulatedUser,
  onRefresh,
}: UserManagementProps) {
  const [isOpenModal, setIsOpenModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<string | null>(null);
  const [successFeedback, setSuccessFeedback] = useState<string | null>(null);

  // Form states
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [roleId, setRoleId] = useState('');
  const [isActive, setIsActive] = useState(true);

  // Clear feedback after 4 seconds
  const setWithTimeout = (type: 'success' | 'error', message: string) => {
    if (type === 'success') {
      setSuccessFeedback(message);
      setErrorFeedback(null);
      setTimeout(() => setSuccessFeedback(null), 4000);
    } else {
      setErrorFeedback(message);
      setSuccessFeedback(null);
      setTimeout(() => setErrorFeedback(null), 4000);
    }
  };

  const handleOpenAddModal = () => {
    setEditingUser(null);
    setUsername('');
    setEmail('');
    setRoleId(roles[2]?.id || roles[0]?.id || '');
    setIsActive(true);
    setIsOpenModal(true);
  };

  const handleOpenEditModal = (user: User) => {
    setEditingUser(user);
    setUsername(user.username);
    setEmail(user.email);
    setRoleId(user.roleId);
    setIsActive(user.isActive);
    setIsOpenModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !email || !roleId) {
      setWithTimeout('error', 'Semua kolom bertanda bintang (*) wajib diisi.');
      return;
    }

    const payload = { username, email, roleId, isActive };
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (currentSimulatedUser) {
      headers['Authorization'] = `Bearer ${currentSimulatedUser.id}`;
    }

    try {
      const url = editingUser ? `/api/users/${editingUser.id}` : '/api/users';
      const method = editingUser ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Terjadi kesalahan pada server.');
      }

      setWithTimeout('success', data.message || 'Data pengguna berhasil disimpan.');
      setIsOpenModal(false);
      onRefresh();
    } catch (err: any) {
      setWithTimeout('error', err.message);
    }
  };

  const handleDelete = async (userId: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus pengguna ini?')) return;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (currentSimulatedUser) {
      headers['Authorization'] = `Bearer ${currentSimulatedUser.id}`;
    }

    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
        headers,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Gagal menghapus pengguna.');
      }

      setWithTimeout('success', data.message || 'Pengguna berhasil dihapus.');
      onRefresh();
    } catch (err: any) {
      setWithTimeout('error', err.message);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Tab Header */}
      <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-50">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            👤 Manajemen Pengguna (Users)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Lihat, tambah, edit detail, atau ubah penugasan peran dari pengguna sistem.
          </p>
        </div>
        <button
          onClick={handleOpenAddModal}
          id="btn-add-user"
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-all cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Tambah Pengguna
        </button>
      </div>

      {/* Real-time Feedback Toast Panels */}
      {successFeedback && (
        <div className="mx-5 mt-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-medium flex items-center gap-2">
          <div className="bg-emerald-500 text-white p-1 rounded-full">
            <Check className="w-3.5 h-3.5" />
          </div>
          <span className="flex-1">{successFeedback}</span>
        </div>
      )}

      {errorFeedback && (
        <div className="mx-5 mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs font-medium flex items-center gap-2">
          <div className="bg-rose-500 text-white p-1 rounded-full">
            <ShieldAlert className="w-3.5 h-3.5" />
          </div>
          <span className="flex-1">
            <strong>Izin Ditolak / Kesalahan:</strong> {errorFeedback}
          </span>
        </div>
      )}

      {/* Users Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100/50 border-b border-slate-200 text-slate-700 text-xs font-bold uppercase tracking-wider">
              <th className="px-6 py-4">Pengguna</th>
              <th className="px-6 py-4">Peran (Role)</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-600 text-sm">
            {users.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-slate-400 font-medium">
                  Gagal memuat pengguna atau Peran Anda tidak memiliki izin untuk melihat pengguna.
                </td>
              </tr>
            ) : (
              users.map((user) => {
                const userRole = roles.find((r) => r.id === user.roleId);
                return (
                  <tr key={user.id} className="hover:bg-slate-50/50 transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={user.avatar}
                          alt={user.username}
                          className="w-10 h-10 rounded-full object-cover border border-slate-200"
                        />
                        <div>
                          <p className="font-semibold text-slate-950 flex items-center gap-1.5">
                            {user.username}
                            {currentSimulatedUser?.id === user.id && (
                              <span className="text-[10px] bg-indigo-100 text-indigo-700 border border-indigo-200 px-1.5 py-0.2 rounded font-medium">
                                Anda
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500 font-mono">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                        <Shield className="w-3.5 h-3.5 text-slate-500" />
                        {userRole?.name || 'Tanpa Peran'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {user.isActive ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          Aktif
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-500 border border-slate-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                          Nonaktif
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleOpenEditModal(user)}
                          className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg hover:text-indigo-600 transition cursor-pointer"
                          title="Edit Pengguna"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(user.id)}
                          className="p-1.5 hover:bg-rose-50 text-slate-600 rounded-lg hover:text-rose-600 transition cursor-pointer"
                          title="Hapus Pengguna"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {isOpenModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-md font-bold text-slate-900">
                {editingUser ? '✏️ Ubah Pengguna' : '👤 Tambah Pengguna Baru'}
              </h3>
              <button
                onClick={() => setIsOpenModal(false)}
                className="p-1 hover:bg-slate-200 text-slate-500 rounded-full transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Username */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Username <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Misal: dewi_lestari"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 p-2.5 text-slate-900 font-medium"
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Alamat Email <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="Misal: dewi@perusahaan.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 p-2.5 text-slate-900 font-medium"
                />
              </div>

              {/* Role Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Pilih Peran (Role) <span className="text-rose-500">*</span>
                </label>
                <select
                  value={roleId}
                  onChange={(e) => setRoleId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 p-2.5 text-slate-900 font-medium cursor-pointer"
                >
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status toggle */}
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div>
                  <span className="block text-sm font-semibold text-slate-800">
                    Status Pengguna Aktif
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Pengguna nonaktif tidak dapat mengakses API yang dilindungi.
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                </label>
              </div>

              {/* Buttons */}
              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsOpenModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm rounded-lg font-semibold transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm rounded-lg font-semibold shadow-sm transition cursor-pointer"
                >
                  {editingUser ? 'Perbarui Data' : 'Simpan Pengguna'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
