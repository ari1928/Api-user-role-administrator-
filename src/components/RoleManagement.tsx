import React, { useState } from 'react';
import { Role, Permission, AVAILABLE_PERMISSIONS } from '../types';
import { Key, Plus, Trash2, ShieldAlert, Check, X, Shield, RefreshCw } from 'lucide-react';

interface RoleManagementProps {
  roles: Role[];
  currentSimulatedUser: User | null;
  onRefresh: () => void;
}

import { User } from '../types';

export default function RoleManagement({
  roles,
  currentSimulatedUser,
  onRefresh,
}: RoleManagementProps) {
  const [isOpenModal, setIsOpenModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<string | null>(null);
  const [successFeedback, setSuccessFeedback] = useState<string | null>(null);

  // Form states for new/editing role
  const [roleName, setRoleName] = useState('');
  const [roleDesc, setRoleDesc] = useState('');
  const [rolePermissions, setRolePermissions] = useState<Permission[]>([]);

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
    setRoleName('');
    setRoleDesc('');
    setRolePermissions([]);
    setIsOpenModal(true);
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName || !roleDesc) {
      setWithTimeout('error', 'Nama dan deskripsi peran wajib diisi.');
      return;
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (currentSimulatedUser) {
      headers['Authorization'] = `Bearer ${currentSimulatedUser.id}`;
    }

    try {
      const res = await fetch('/api/roles', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: roleName,
          description: roleDesc,
          permissions: rolePermissions,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Gagal membuat peran baru.');
      }

      setWithTimeout('success', data.message || 'Peran baru berhasil ditambahkan.');
      setIsOpenModal(false);
      onRefresh();
    } catch (err: any) {
      setWithTimeout('error', err.message);
    }
  };

  const handleTogglePermission = async (role: Role, perm: Permission) => {
    // If we click a checkbox, let's toggle that permission on the server immediately
    const updatedPermissions = role.permissions.includes(perm)
      ? role.permissions.filter((p) => p !== perm)
      : [...role.permissions, perm];

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (currentSimulatedUser) {
      headers['Authorization'] = `Bearer ${currentSimulatedUser.id}`;
    }

    try {
      const res = await fetch(`/api/roles/${role.id}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          permissions: updatedPermissions,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Gagal memperbarui izin peran.');
      }

      setWithTimeout('success', `Izin peran '${role.name}' berhasil diperbarui.`);
      onRefresh();
    } catch (err: any) {
      setWithTimeout('error', err.message);
    }
  };

  const handleDeleteRole = async (roleId: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus peran ini? Pengguna dengan peran ini akan dialihkan ke peran Guest.')) {
      return;
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (currentSimulatedUser) {
      headers['Authorization'] = `Bearer ${currentSimulatedUser.id}`;
    }

    try {
      const res = await fetch(`/api/roles/${roleId}`, {
        method: 'DELETE',
        headers,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Gagal menghapus peran.');
      }

      setWithTimeout('success', data.message || 'Peran berhasil dihapus.');
      onRefresh();
    } catch (err: any) {
      setWithTimeout('error', err.message);
    }
  };

  const handleCheckboxInNewRoleForm = (perm: Permission) => {
    if (rolePermissions.includes(perm)) {
      setRolePermissions(rolePermissions.filter((p) => p !== perm));
    } else {
      setRolePermissions([...rolePermissions, perm]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview Block */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-50">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              🛡️ Matriks Peran & Izin (Roles & Permissions)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Definisikan peran, lalu klik kotak centang untuk menambah atau menghapus izin secara instan di server.
            </p>
          </div>
          <button
            onClick={handleOpenAddModal}
            id="btn-add-role"
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Buat Peran Baru
          </button>
        </div>

        {/* Feedback Messages */}
        {successFeedback && (
          <div className="mx-5 mt-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-medium flex items-center gap-2">
            <div className="bg-emerald-500 text-white p-1 rounded-full">
              <Check className="w-3.5 h-3.5" />
            </div>
            <span>{successFeedback}</span>
          </div>
        )}

        {errorFeedback && (
          <div className="mx-5 mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs font-medium flex items-center gap-2">
            <div className="bg-rose-500 text-white p-1 rounded-full">
              <ShieldAlert className="w-3.5 h-3.5" />
            </div>
            <span>
              <strong>Izin Ditolak / Kesalahan:</strong> {errorFeedback}
            </span>
          </div>
        )}

        {/* Grid Roles Matrix */}
        <div className="p-5 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-slate-100/50 border border-slate-200 text-slate-700 text-xs font-bold uppercase tracking-wider">
                <th className="px-4 py-3 border-r border-slate-200 w-1/4">Peran (Role) & Deskripsi</th>
                {AVAILABLE_PERMISSIONS.map((perm) => (
                  <th key={perm.value} className="px-3 py-3 text-center text-[10px] max-w-[110px] whitespace-normal">
                    <span className="block font-bold">{perm.label}</span>
                    <span className="block font-normal text-[9px] text-slate-400 font-mono mt-0.5">{perm.value}</span>
                  </th>
                ))}
                <th className="px-4 py-3 text-center w-[80px]">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y border border-t-0 border-slate-200 divide-slate-200 text-slate-600 text-sm">
              {roles.length === 0 ? (
                <tr>
                  <td colSpan={AVAILABLE_PERMISSIONS.length + 2} className="px-6 py-12 text-center text-slate-400 font-medium">
                    Gagal memuat peran atau Peran Anda tidak memiliki izin untuk melihat matriks izin.
                  </td>
                </tr>
              ) : (
                roles.map((role) => {
                  const isDefaultRole = ['role-admin', 'role-manager', 'role-user', 'role-guest'].includes(role.id);
                  return (
                    <tr key={role.id} className="hover:bg-slate-50/40 transition">
                      {/* Name & Description */}
                      <td className="px-4 py-4 border-r border-slate-200">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900">{role.name}</span>
                            {isDefaultRole && (
                              <span className="text-[9px] bg-slate-100 text-slate-500 border border-slate-200 px-1 py-0.1 rounded font-medium font-mono">
                                System
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-1">{role.description}</p>
                        </div>
                      </td>

                      {/* Permissions Toggles */}
                      {AVAILABLE_PERMISSIONS.map((perm) => {
                        const hasPerm = role.permissions.includes(perm.value);
                        return (
                          <td key={perm.value} className="px-2 py-4 text-center border-r border-slate-100">
                            <div className="flex justify-center">
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={hasPerm}
                                  onChange={() => handleTogglePermission(role, perm.value)}
                                  className="sr-only peer"
                                />
                                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                              </label>
                            </div>
                          </td>
                        );
                      })}

                      {/* Delete */}
                      <td className="px-4 py-4 text-center">
                        {isDefaultRole ? (
                          <span className="text-slate-300 text-xs cursor-not-allowed italic" title="Peran sistem tidak boleh dihapus">
                            Locked
                          </span>
                        ) : (
                          <button
                            onClick={() => handleDeleteRole(role.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            title="Hapus Peran Custom"
                          >
                            <Trash2 className="w-4 h-4 mx-auto" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Permissions Glossary */}
      <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
          <Key className="w-4 h-4 text-indigo-500" />
          Daftar Penjelasan Izin (Permissions Glossary):
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
          {AVAILABLE_PERMISSIONS.map((perm) => (
            <div key={perm.value} className="bg-white p-3 rounded-lg border border-slate-100 flex items-start gap-2.5 shadow-xs">
              <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 font-mono text-[10px] font-bold rounded border border-indigo-100 mt-0.5">
                {perm.value}
              </span>
              <div>
                <p className="text-xs font-semibold text-slate-800">{perm.label}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{perm.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create Role Modal */}
      {isOpenModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-md font-bold text-slate-900">🛡️ Buat Peran Custom</h3>
              <button
                onClick={() => setIsOpenModal(false)}
                className="p-1 hover:bg-slate-200 text-slate-500 rounded-full transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRole} className="p-6 space-y-4">
              {/* Role Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Nama Peran <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Supervisor Gudang"
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 p-2.5 text-slate-900 font-medium"
                />
              </div>

              {/* Role Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Deskripsi Singkat <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="Jelaskan fungsionalitas dan kegunaan peran ini di dalam organisasi."
                  value={roleDesc}
                  onChange={(e) => setRoleDesc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 p-2.5 text-slate-900 font-medium"
                />
              </div>

              {/* Checkboxes of permissions */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Petakan Izin Awal (Initial Permissions)
                </label>
                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 border border-slate-200 rounded-lg">
                  {AVAILABLE_PERMISSIONS.map((perm) => {
                    const checked = rolePermissions.includes(perm.value);
                    return (
                      <label key={perm.value} className="flex items-start gap-2 p-1.5 hover:bg-slate-100 rounded cursor-pointer transition select-none">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleCheckboxInNewRoleForm(perm.value)}
                          className="w-4 h-4 text-indigo-600 bg-gray-100 border-gray-300 rounded focus:ring-indigo-500 focus:ring-2 mt-0.5 cursor-pointer"
                        />
                        <div>
                          <p className="text-xs font-semibold text-slate-800">{perm.label}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{perm.value}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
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
                  Buat Peran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
