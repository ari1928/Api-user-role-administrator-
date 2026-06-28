import React, { useState, useEffect } from 'react';
import { User, Role, ApiLog } from './types';
import SimulationHeader from './components/SimulationHeader';
import UserManagement from './components/UserManagement';
import RoleManagement from './components/RoleManagement';
import { 
  Shield, 
  Terminal, 
  Lock, 
  CheckCircle, 
  AlertTriangle, 
  Play, 
  Database, 
  Users, 
  FileText, 
  Settings, 
  Layers, 
  Code,
  Sparkles,
  RefreshCw,
  Trash2
} from 'lucide-react';

export default function App() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [apiLogs, setApiLogs] = useState<ApiLog[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  
  // Navigation
  const [activeTab, setActiveTab] = useState<'playground' | 'users' | 'roles'>('playground');
  
  // Playground states
  const [lastResponse, setLastResponse] = useState<{
    endpoint: string;
    status: number;
    data: any;
    timestamp: string;
    ok: boolean;
  } | null>(null);
  const [isLoadingApi, setIsLoadingApi] = useState(false);

  // Selected Code Snippet in the Guide panel
  const [activeCodeTab, setActiveCodeTab] = useState<'checkRole' | 'checkPermission' | 'usage'>('checkRole');

  // Fetch initial data
  const fetchData = async () => {
    try {
      // We pass the simulated user id in Authorization header to make sure the load works if we are simulated.
      // But initially, to list users/roles, we should query as admin token by default to populate the UI properly,
      // or we just fetch with whatever the currently selected user is (or fallback to user-1 which is the admin).
      const token = currentUser ? currentUser.id : 'user-1'; 
      const headers = { 'Authorization': `Bearer ${token}` };

      const [rolesRes, usersRes, logsRes] = await Promise.all([
        fetch('/api/roles', { headers }),
        fetch('/api/users', { headers }),
        fetch('/api/logs')
      ]);

      if (rolesRes.ok) {
        const rolesData = await rolesRes.json();
        setRoles(rolesData);
      }
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setUsers(usersData);
        // Set first user as active if not set yet
        if (!currentUser && usersData.length > 0) {
          setCurrentUser(usersData[0]);
        }
      }
      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setApiLogs(logsData);
      }
    } catch (err) {
      console.error('Gagal mengambil data dari server:', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Whenever currentUser changes, fetch logs to refresh active session indicator
  useEffect(() => {
    fetchLogs();
  }, [currentUser]);

  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/logs');
      if (res.ok) {
        const data = await res.json();
        setApiLogs(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearLogs = async () => {
    try {
      const res = await fetch('/api/logs/clear', { method: 'POST' });
      if (res.ok) {
        setApiLogs([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Run a custom API request to test the middleware
  const testEndpoint = async (endpoint: string, method: 'GET' | 'POST' = 'GET', customBody?: any) => {
    setIsLoadingApi(true);
    setLastResponse(null);
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (currentUser) {
      headers['Authorization'] = `Bearer ${currentUser.id}`;
    }

    try {
      const options: RequestInit = {
        method,
        headers,
      };
      if (method === 'POST' && customBody) {
        options.body = JSON.stringify(customBody);
      }

      const res = await fetch(endpoint, options);
      const contentType = res.headers.get('content-type');
      let data;
      if (contentType && contentType.includes('application/json')) {
        data = await res.json();
      } else {
        data = { message: await res.text() };
      }

      setLastResponse({
        endpoint: `${method} ${endpoint}`,
        status: res.status,
        data,
        timestamp: new Date().toLocaleTimeString('id-ID'),
        ok: res.ok
      });

      // Stagger slightly so user feels the loading state
      setTimeout(() => {
        fetchLogs();
        setIsLoadingApi(false);
      }, 300);

    } catch (err: any) {
      setLastResponse({
        endpoint: `${method} ${endpoint}`,
        status: 500,
        data: { error: err.message || 'Koneksi gagal ke server.' },
        timestamp: new Date().toLocaleTimeString('id-ID'),
        ok: false
      });
      setIsLoadingApi(false);
    }
  };

  // Code templates
  const codeSnippets = {
    checkRole: `/**
 * Middleware untuk mencocokkan peran pengguna (Role-Based Access Control)
 * Memeriksa apakah Peran aktif pengguna saat ini terdaftar di allowedRoleIds.
 */
const checkRole = (allowedRoleIds: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = req.user; // Dari auth middleware
    const role = req.role; // Detail peran tersemat

    if (!user) {
      return res.status(401).json({ error: 'Akses ditolak: Belum login.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'Akun Anda dinonaktifkan.' });
    }

    // Validasi apakah peran pengguna terdaftar
    if (!role || !allowedRoleIds.includes(role.id)) {
      return res.status(403).json({
        error: \`Terlarang: Peran \${role?.name} tidak diizinkan.\`
      });
    }

    next(); // Lolos validasi, lanjutkan ke route handler
  };
};`,
    checkPermission: `/**
 * Middleware untuk validasi granular (Permission-Based Access Control)
 * Memeriksa apakah Peran pengguna mengandung izin spesifik.
 */
const checkPermission = (requiredPermission: Permission) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = req.user;
    const role = req.role;

    if (!user) {
      return res.status(401).json({ error: 'Akses ditolak: Belum login.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'Akun Anda dinonaktifkan.' });
    }

    // Validasi hak izin granular di dalam array permissions
    if (!role || !role.permissions.includes(requiredPermission)) {
      return res.status(403).json({
        error: \`Terlarang: Anda tidak memiliki izin [\${requiredPermission}].\`
      });
    }

    next();
  };
};`,
    usage: `// --- CONTOH PENERAPAN DI EXPRESS JS ---

// 1. Menggunakan Middleware berbasis Role (checkRole)
app.get(
  '/api/admin-only', 
  checkRole(['role-admin']), 
  (req, res) => {
    res.json({ message: "Welcome Admin!" });
  }
);

app.get(
  '/api/management-hub', 
  checkRole(['role-admin', 'role-manager']), 
  (req, res) => {
    res.json({ message: "Welcome Admin or Manager!" });
  }
);

// 2. Menggunakan Middleware berbasis Izin Granular (checkPermission)
app.post(
  '/api/users', 
  checkPermission('users:write'), 
  (req, res) => {
    res.json({ message: "User created successfully!" });
  }
);`
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Simulation Header */}
      <SimulationHeader 
        currentUser={currentUser}
        users={users}
        roles={roles}
        onSelectUser={setCurrentUser}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">
        
        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 bg-white p-1 rounded-xl shadow-xs gap-1">
          <button
            onClick={() => setActiveTab('playground')}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'playground'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Play className="w-4 h-4" />
            Playground & Demo API
          </button>
          <button
            onClick={() => {
              setActiveTab('users');
              fetchData();
            }}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'users'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Users className="w-4 h-4" />
            Manajemen Pengguna
          </button>
          <button
            onClick={() => {
              setActiveTab('roles');
              fetchData();
            }}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'roles'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-4 h-4" />
            Matriks Peran & Izin
          </button>
        </div>

        {/* Tab Contents */}
        {activeTab === 'playground' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left: Endpoint Trigger Buttons */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Middleware Interactive Playground */}
              <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
                <div className="p-5 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                  <div>
                    <h2 className="text-md font-bold text-slate-900 flex items-center gap-1.5">
                      <Terminal className="w-5 h-5 text-indigo-600" />
                      Uji Endpoint API & Jalankan Middleware
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Klik salah satu tombol endpoint di bawah ini untuk mengirim permintaan HTTP nyata dengan identitas pengguna terpilih.
                    </p>
                  </div>
                  <button 
                    onClick={fetchData}
                    className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition"
                    title="Perbarui Data"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-5">
                  
                  {/* Category 1: Role-Based Endpoints (NEW!) */}
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                      1. Endpoint Terproteksi Peran (checkRole Middleware)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      
                      {/* Admin only route */}
                      <button
                        onClick={() => testEndpoint('/api/admin-only', 'GET')}
                        disabled={isLoadingApi}
                        className="group flex items-start gap-3 p-3 bg-slate-50 hover:bg-indigo-50/50 border border-slate-200 hover:border-indigo-200 rounded-xl transition text-left cursor-pointer disabled:opacity-50"
                      >
                        <span className="px-2 py-1 bg-amber-500 text-white font-mono text-[10px] font-bold rounded">GET</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 truncate">/api/admin-only</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">Hanya peran <strong className="text-slate-700">Administrator</strong></p>
                        </div>
                      </button>

                      {/* Manager or admin route */}
                      <button
                        onClick={() => testEndpoint('/api/manager-or-admin', 'GET')}
                        disabled={isLoadingApi}
                        className="group flex items-start gap-3 p-3 bg-slate-50 hover:bg-indigo-50/50 border border-slate-200 hover:border-indigo-200 rounded-xl transition text-left cursor-pointer disabled:opacity-50"
                      >
                        <span className="px-2 py-1 bg-amber-500 text-white font-mono text-[10px] font-bold rounded">GET</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 truncate">/api/manager-or-admin</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">Hanya peran <strong className="text-slate-700">Admin atau Manager</strong></p>
                        </div>
                      </button>

                    </div>
                  </div>

                  {/* Category 2: Permission-Based Endpoints */}
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      2. Endpoint Terproteksi Izin Granular (checkPermission Middleware)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      
                      {/* Read users route */}
                      <button
                        onClick={() => testEndpoint('/api/users', 'GET')}
                        disabled={isLoadingApi}
                        className="group flex items-start gap-3 p-3 bg-slate-50 hover:bg-indigo-50/50 border border-slate-200 hover:border-indigo-200 rounded-xl transition text-left cursor-pointer disabled:opacity-50"
                      >
                        <span className="px-2 py-1 bg-teal-500 text-white font-mono text-[10px] font-bold rounded">GET</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 truncate">/api/users</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">Izin yang diperlukan: <code className="text-indigo-600 bg-indigo-50 px-1 py-0.2 rounded font-mono">users:read</code></p>
                        </div>
                      </button>

                      {/* Write users route (simulated) */}
                      <button
                        onClick={() => testEndpoint('/api/users', 'POST', {
                          username: `pendaftar_${Math.floor(Math.random() * 1000)}`,
                          email: `simulasi.${Date.now()}@example.com`,
                          roleId: 'role-user'
                        })}
                        disabled={isLoadingApi}
                        className="group flex items-start gap-3 p-3 bg-slate-50 hover:bg-indigo-50/50 border border-slate-200 hover:border-indigo-200 rounded-xl transition text-left cursor-pointer disabled:opacity-50"
                      >
                        <span className="px-2 py-1 bg-indigo-500 text-white font-mono text-[10px] font-bold rounded">POST</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 truncate">/api/users (Create)</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">Izin yang diperlukan: <code className="text-indigo-600 bg-indigo-50 px-1 py-0.2 rounded font-mono">users:write</code></p>
                        </div>
                      </button>

                      {/* Read roles route */}
                      <button
                        onClick={() => testEndpoint('/api/roles', 'GET')}
                        disabled={isLoadingApi}
                        className="group flex items-start gap-3 p-3 bg-slate-50 hover:bg-indigo-50/50 border border-slate-200 hover:border-indigo-200 rounded-xl transition text-left cursor-pointer disabled:opacity-50"
                      >
                        <span className="px-2 py-1 bg-teal-500 text-white font-mono text-[10px] font-bold rounded">GET</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 truncate">/api/roles</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">Izin yang diperlukan: <code className="text-indigo-600 bg-indigo-50 px-1 py-0.2 rounded font-mono">roles:read</code></p>
                        </div>
                      </button>

                      {/* Read reports route */}
                      <button
                        onClick={() => testEndpoint('/api/reports/dashboard', 'GET')}
                        disabled={isLoadingApi}
                        className="group flex items-start gap-3 p-3 bg-slate-50 hover:bg-indigo-50/50 border border-slate-200 hover:border-indigo-200 rounded-xl transition text-left cursor-pointer disabled:opacity-50"
                      >
                        <span className="px-2 py-1 bg-teal-500 text-white font-mono text-[10px] font-bold rounded">GET</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 truncate">/api/reports/dashboard</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">Izin yang diperlukan: <code className="text-indigo-600 bg-indigo-50 px-1 py-0.2 rounded font-mono">reports:read</code></p>
                        </div>
                      </button>

                      {/* Write settings route */}
                      <button
                        onClick={() => testEndpoint('/api/settings', 'POST', {
                          siteName: 'Enterprise Secure Portal v2',
                          maintenanceMode: false
                        })}
                        disabled={isLoadingApi}
                        className="group flex items-start gap-3 p-3 bg-slate-50 hover:bg-indigo-50/50 border border-slate-200 hover:border-indigo-200 rounded-xl transition text-left cursor-pointer disabled:opacity-50 col-span-1 sm:col-span-2"
                      >
                        <span className="px-2 py-1 bg-indigo-500 text-white font-mono text-[10px] font-bold rounded">POST</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 truncate">/api/settings (Update Settings)</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">Izin yang diperlukan: <code className="text-indigo-600 bg-indigo-50 px-1 py-0.2 rounded font-mono">settings:write</code></p>
                        </div>
                      </button>

                    </div>
                  </div>

                </div>
              </div>

              {/* Console Output Panel */}
              <div className="bg-slate-900 rounded-2xl shadow-md border border-slate-800 overflow-hidden">
                <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950">
                  <div className="flex items-center gap-2 text-indigo-400">
                    <Terminal className="w-4 h-4" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300">HTTP Response Console</span>
                  </div>
                  {lastResponse && (
                    <span className="text-[10px] font-mono text-slate-500">
                      Response Time: {lastResponse.timestamp}
                    </span>
                  )}
                </div>

                <div className="p-5 font-mono text-xs min-h-[160px] flex flex-col justify-between">
                  {isLoadingApi ? (
                    <div className="flex items-center justify-center flex-1 text-slate-400 py-10 gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-500"></div>
                      <span>Sedang menghubungi endpoint Express...</span>
                    </div>
                  ) : lastResponse ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-2">
                        <span className="text-indigo-400 font-bold">{lastResponse.endpoint}</span>
                        <span className={`px-2 py-0.5 rounded font-bold ${
                          lastResponse.ok 
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}>
                          HTTP STATUS {lastResponse.status}
                        </span>
                      </div>
                      
                      <pre className="text-slate-300 overflow-x-auto p-3 bg-slate-950 rounded-lg max-h-56 leading-relaxed">
                        {JSON.stringify(lastResponse.data, null, 2)}
                      </pre>

                      <div className="flex items-center gap-2 text-[11px]">
                        {lastResponse.ok ? (
                          <div className="flex items-center gap-1 text-emerald-400">
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Akses Diizinkan! Middleware berhasil memvalidasi hak akses.</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 text-rose-400">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Akses Ditolak! Middleware memblokir permintaan secara otomatis.</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-500 py-12 text-center">
                      <Code className="w-8 h-8 text-slate-700 mb-2" />
                      <p>Belum ada permintaan dikirim.</p>
                      <p className="text-[11px] text-slate-600 mt-1">Silakan klik salah satu endpoint di atas untuk memulai simulasi request.</p>
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Right: Code Implementation Viewer */}
            <div className="lg:col-span-5 space-y-6">
              
              <div className="bg-slate-950 rounded-2xl shadow-md border border-slate-800 overflow-hidden flex flex-col h-full">
                <div className="p-4 border-b border-slate-800 bg-slate-900/60">
                  <div className="flex items-center gap-1 text-emerald-400">
                    <Sparkles className="w-4 h-4" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-200">Express Middleware Code</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Berikut adalah kode backend real-time yang sedang melindungi server Anda saat ini:
                  </p>
                </div>

                {/* Snippet Selector tabs */}
                <div className="flex border-b border-slate-800 bg-slate-950 p-1">
                  <button
                    onClick={() => setActiveCodeTab('checkRole')}
                    className={`flex-1 text-center py-2 text-xs font-bold transition rounded-md cursor-pointer ${
                      activeCodeTab === 'checkRole'
                        ? 'bg-slate-850 text-white border-b-2 border-indigo-500'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    1. checkRole()
                  </button>
                  <button
                    onClick={() => setActiveCodeTab('checkPermission')}
                    className={`flex-1 text-center py-2 text-xs font-bold transition rounded-md cursor-pointer ${
                      activeCodeTab === 'checkPermission'
                        ? 'bg-slate-850 text-white border-b-2 border-indigo-500'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    2. checkPermission()
                  </button>
                  <button
                    onClick={() => setActiveCodeTab('usage')}
                    className={`flex-1 text-center py-2 text-xs font-bold transition rounded-md cursor-pointer ${
                      activeCodeTab === 'usage'
                        ? 'bg-slate-850 text-white border-b-2 border-indigo-500'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    3. Contoh Rute
                  </button>
                </div>

                {/* Snippet Code block */}
                <div className="p-4 font-mono text-[11px] text-indigo-200 bg-slate-950 overflow-auto max-h-[460px] flex-1">
                  <pre className="leading-relaxed">
                    <code>{codeSnippets[activeCodeTab]}</code>
                  </pre>
                </div>
              </div>

            </div>

          </div>
        )}

        {activeTab === 'users' && (
          <UserManagement 
            users={users}
            roles={roles}
            currentSimulatedUser={currentUser}
            onRefresh={fetchData}
          />
        )}

        {activeTab === 'roles' && (
          <RoleManagement 
            roles={roles}
            currentSimulatedUser={currentUser}
            onRefresh={fetchData}
          />
        )}

        {/* Audit Logs Block */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <div>
              <h2 className="text-md font-bold text-slate-900 flex items-center gap-2">
                <Database className="w-4 h-4 text-rose-500" />
                📋 Log Audit Keamanan Server (Live API logs)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Mencatat semua aktivitas HTTP request yang masuk, menampilkan hasil otorisasi dari middleware secara instan.
              </p>
            </div>
            <button
              onClick={handleClearLogs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 hover:border-rose-200 text-xs font-bold rounded-lg transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Bersihkan Log
            </button>
          </div>

          <div className="p-5">
            <div className="overflow-x-auto max-h-72">
              <table className="w-full text-left border-collapse min-w-[650px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 text-xs font-bold uppercase tracking-wider">
                    <th className="px-4 py-2 w-[110px]">Waktu</th>
                    <th className="px-4 py-2 w-[110px]">Method</th>
                    <th className="px-4 py-2">Endpoint</th>
                    <th className="px-4 py-2">Simulated User / Peran</th>
                    <th className="px-4 py-2 w-[100px] text-center">Status</th>
                    <th className="px-4 py-2">Pesan Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-600 font-mono">
                  {apiLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-slate-400 italic">
                        Belum ada aktivitas API log masuk. Jalankan beberapa request dari playground di atas!
                      </td>
                    </tr>
                  ) : (
                    apiLogs.map((log) => (
                      <tr key={log.id} className={`hover:bg-slate-50/50 transition ${!log.allowed ? 'bg-rose-500/5' : ''}`}>
                        <td className="px-4 py-3 text-slate-400">{log.timestamp}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded font-bold text-[10px] uppercase text-white ${
                            log.method === 'GET' ? 'bg-teal-500' : 'bg-indigo-500'
                          }`}>
                            {log.method}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-900 font-semibold">{log.url}</td>
                        <td className="px-4 py-3">{log.user}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded font-bold text-[11px] ${
                            log.status >= 200 && log.status < 300
                              ? 'bg-emerald-100 text-emerald-800'
                              : log.status === 401 
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                          }`}>
                            {log.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            {log.allowed ? (
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            ) : (
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            )}
                            <span className={log.allowed ? 'text-slate-600' : 'text-rose-700 font-medium'}>
                              {log.message}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </main>

      {/* Footer */}
      <footer className="mt-auto bg-slate-900 border-t border-slate-800 text-slate-400 py-6 px-4 text-center text-xs">
        <p className="font-semibold text-slate-300">
          Uji Coba Sistem Keamanan API Terproteksi Node.js + Express + React
        </p>
        <p className="mt-1">
          Dibuat secara instan sesuai request Anda. Server ditenagai oleh Express API, Database In-Memory, & Client Dashboard ditenagai React 19.
        </p>
      </footer>
    </div>
  );
}
