import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { User, Role, Permission, ApiLog } from './src/types';

// In-Memory Database State
let roles: Role[] = [
  {
    id: 'role-admin',
    name: 'Administrator',
    description: 'Full access to all system settings, user accounts, and role permissions.',
    permissions: ['users:read', 'users:write', 'roles:read', 'roles:write', 'reports:read', 'settings:write'],
  },
  {
    id: 'role-manager',
    name: 'Manager',
    description: 'Can manage and view users, roles, and view reports, but cannot change core system settings.',
    permissions: ['users:read', 'users:write', 'roles:read', 'reports:read'],
  },
  {
    id: 'role-user',
    name: 'Standard User',
    description: 'Regular employee access. Can view user directories and reports, but cannot write or modify.',
    permissions: ['users:read', 'reports:read'],
  },
  {
    id: 'role-guest',
    name: 'Guest',
    description: 'Limited read-only access. No administrative permissions.',
    permissions: [],
  },
];

let users: User[] = [
  {
    id: 'user-1',
    username: 'john_admin',
    email: 'john.admin@enterprise.com',
    roleId: 'role-admin',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    isActive: true,
  },
  {
    id: 'user-2',
    username: 'sarah_manager',
    email: 'sarah.manager@enterprise.com',
    roleId: 'role-manager',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    isActive: true,
  },
  {
    id: 'user-3',
    username: 'alex_staff',
    email: 'alex.staff@enterprise.com',
    roleId: 'role-user',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    isActive: true,
  },
  {
    id: 'user-4',
    username: 'emma_guest',
    email: 'emma.guest@visitor.com',
    roleId: 'role-guest',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80',
    isActive: false,
  },
];

let apiLogs: ApiLog[] = [];

// Helper to push a new log
function logApiCall(method: string, url: string, userObj: User | null, roleObj: Role | null, status: number, message: string, allowed: boolean) {
  const userString = userObj ? `${userObj.username} (${roleObj?.name || 'No Role'})` : 'Anonymous Guest';
  const newLog: ApiLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date().toLocaleTimeString('id-ID'),
    method,
    url,
    user: userString,
    status,
    message,
    allowed,
  };
  apiLogs.unshift(newLog);
  // Cap logs at 150 items
  if (apiLogs.length > 150) {
    apiLogs.pop();
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // 1. AUTHENTICATION MIDDLEWARE
  // Extracts simulated token from Authorization header: "Bearer <user-id>"
  app.use((req: any, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const user = users.find((u) => u.id === token);
      if (user) {
        const role = roles.find((r) => r.id === user.roleId) || null;
        req.user = user;
        req.role = role;
        return next();
      }
    }
    // Default: Anonymous Guest
    req.user = null;
    req.role = null;
    next();
  });

  // 2. AUDIT LOGGING MIDDLEWARE FOR API ROUTES
  app.use((req: any, res: Response, next: NextFunction) => {
    // We only log routes under /api, excluding the logs endpoint itself to avoid recursion
    if (req.url.startsWith('/api') && !req.url.startsWith('/api/logs')) {
      const originalJson = res.json;
      const originalSendStatus = res.sendStatus;
      const originalSend = res.send;

      // Intercept responses to log the actual outcome
      res.json = function (body: any) {
        res.json = originalJson;
        const result = originalJson.call(this, body);
        const allowed = res.statusCode >= 200 && res.statusCode < 300;
        const msg = body?.message || body?.error || `Response status ${res.statusCode}`;
        logApiCall(req.method, req.originalUrl || req.url, req.user, req.role, res.statusCode, msg, allowed);
        return result;
      };

      res.sendStatus = function (statusCode: number) {
        res.sendStatus = originalSendStatus;
        const result = originalSendStatus.call(this, statusCode);
        const allowed = statusCode >= 200 && statusCode < 300;
        logApiCall(req.method, req.originalUrl || req.url, req.user, req.role, statusCode, `Status ${statusCode}`, allowed);
        return result;
      };
    }
    next();
  });

  // 3. ROLE & PERMISSION AUTHORIZATION MIDDLEWARE
  const checkPermission = (requiredPermission: Permission) => {
    return (req: any, res: Response, next: NextFunction) => {
      const user = req.user as User | null;
      const role = req.role as Role | null;

      if (!user) {
        res.status(401).json({ error: 'Unauthorized: Akses memerlukan login.' });
        return;
      }

      if (!user.isActive) {
        res.status(403).json({ error: 'Forbidden: Akun Anda sedang dinonaktifkan.' });
        return;
      }

      if (!role || !role.permissions.includes(requiredPermission)) {
        res.status(403).json({
          error: `Forbidden: Peran '${role?.name || 'Unknown'}' tidak memiliki izin '${requiredPermission}'.`,
        });
        return;
      }

      next();
    };
  };

  // 4. NEW: ROLE-BASED ACCESS CONTROL MIDDLEWARE
  // Checks if the user belongs to one of the specified roles
  const checkRole = (allowedRoleIds: string[]) => {
    return (req: any, res: Response, next: NextFunction) => {
      const user = req.user as User | null;
      const role = req.role as Role | null;

      if (!user) {
        res.status(401).json({ error: 'Unauthorized: Akses memerlukan login.' });
        return;
      }

      if (!user.isActive) {
        res.status(403).json({ error: 'Forbidden: Akun Anda sedang dinonaktifkan.' });
        return;
      }

      if (!role || !allowedRoleIds.includes(role.id)) {
        const allowedRoleNames = allowedRoleIds
          .map((id) => roles.find((r) => r.id === id)?.name || id)
          .join(' atau ');
        res.status(403).json({
          error: `Forbidden: Peran '${role?.name || 'Unknown'}' tidak memiliki akses ke rute ini. Rute ini dibatasi hanya untuk: [${allowedRoleNames}].`,
        });
        return;
      }

      next();
    };
  };

  // --- API ENDPOINTS ---

  // Demo Route specifically protected by checkRole (Admin Only)
  app.get('/api/admin-only', checkRole(['role-admin']), (req: any, res: Response) => {
    res.json({
      message: 'Sukses! Selamat datang di Konsol Super Admin yang sangat rahasia.',
      data: {
        serverIp: '192.168.1.100',
        environment: 'Production',
        debugMode: false,
      },
    });
  });

  // Demo Route protected by checkRole (Manager or Admin)
  app.get('/api/manager-or-admin', checkRole(['role-admin', 'role-manager']), (req: any, res: Response) => {
    res.json({
      message: 'Sukses! Selamat datang di Dasbor Manajer dan Administrator.',
      data: {
        totalRevenue: 'Rp 450.000.000',
        activeProjects: 12,
      },
    });
  });

  // Auth Helper: Get active simulation context
  app.get('/api/auth/me', (req: any, res: Response) => {
    res.json({
      user: req.user,
      role: req.role,
    });
  });

  // Audit Logs (accessible to display logs on dashboard)
  app.get('/api/logs', (req: any, res: Response) => {
    res.json(apiLogs);
  });

  app.post('/api/logs/clear', (req: any, res: Response) => {
    apiLogs = [];
    res.json({ message: 'Log audit berhasil dibersihkan.' });
  });

  // ROLES ENDPOINTS
  app.get('/api/roles', checkPermission('roles:read'), (req: any, res: Response) => {
    res.json(roles);
  });

  app.post('/api/roles', checkPermission('roles:write'), (req: any, res: Response) => {
    const { name, description, permissions } = req.body;

    if (!name || !description) {
      res.status(400).json({ error: 'Nama dan deskripsi peran wajib diisi.' });
      return;
    }

    const newRole: Role = {
      id: `role-${Date.now()}`,
      name,
      description,
      permissions: permissions || [],
    };

    roles.push(newRole);
    res.status(201).json({ message: `Peran '${name}' berhasil dibuat.`, role: newRole });
  });

  app.put('/api/roles/:id', checkPermission('roles:write'), (req: any, res: Response) => {
    const { id } = req.params;
    const { name, description, permissions } = req.body;

    const roleIndex = roles.findIndex((r) => r.id === id);
    if (roleIndex === -1) {
      res.status(404).json({ error: 'Peran tidak ditemukan.' });
      return;
    }

    // Protect guest/admin/user initial roles from being deleted, but allow modifying details
    roles[roleIndex] = {
      ...roles[roleIndex],
      name: name || roles[roleIndex].name,
      description: description || roles[roleIndex].description,
      permissions: permissions || roles[roleIndex].permissions,
    };

    res.json({ message: `Peran '${roles[roleIndex].name}' berhasil diperbarui.`, role: roles[roleIndex] });
  });

  app.delete('/api/roles/:id', checkPermission('roles:write'), (req: any, res: Response) => {
    const { id } = req.params;

    if (['role-admin', 'role-manager', 'role-user', 'role-guest'].includes(id)) {
      res.status(400).json({ error: 'Peran bawaan sistem tidak boleh dihapus.' });
      return;
    }

    const roleIndex = roles.findIndex((r) => r.id === id);
    if (roleIndex === -1) {
      res.status(404).json({ error: 'Peran tidak ditemukan.' });
      return;
    }

    const deletedRole = roles[roleIndex];
    roles.splice(roleIndex, 1);

    // Reassign users with the deleted role to 'role-guest'
    users = users.map((u) => {
      if (u.roleId === id) {
        return { ...u, roleId: 'role-guest' };
      }
      return u;
    });

    res.json({ message: `Peran '${deletedRole.name}' berhasil dihapus.` });
  });

  // USERS ENDPOINTS
  app.get('/api/users', checkPermission('users:read'), (req: any, res: Response) => {
    res.json(users);
  });

  app.post('/api/users', checkPermission('users:write'), (req: any, res: Response) => {
    const { username, email, roleId, avatar, isActive } = req.body;

    if (!username || !email || !roleId) {
      res.status(400).json({ error: 'Username, email, dan peran wajib diisi.' });
      return;
    }

    const emailExists = users.some((u) => u.email.toLowerCase() === email.toLowerCase());
    if (emailExists) {
      res.status(400).json({ error: 'Email sudah terdaftar.' });
      return;
    }

    const newUser: User = {
      id: `user-${Date.now()}`,
      username,
      email,
      roleId,
      avatar: avatar || `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random() * 1000000)}?w=150&auto=format&fit=crop&q=80`,
      isActive: isActive !== undefined ? isActive : true,
    };

    users.push(newUser);
    res.status(201).json({ message: `Pengguna '${username}' berhasil ditambahkan.`, user: newUser });
  });

  app.put('/api/users/:id', checkPermission('users:write'), (req: any, res: Response) => {
    const { id } = req.params;
    const { username, email, roleId, avatar, isActive } = req.body;

    const userIndex = users.findIndex((u) => u.id === id);
    if (userIndex === -1) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }

    // Check email unique
    if (email && email !== users[userIndex].email) {
      const emailExists = users.some((u) => u.email.toLowerCase() === email.toLowerCase());
      if (emailExists) {
        res.status(400).json({ error: 'Email sudah terdaftar.' });
        return;
      }
    }

    // Update fields
    users[userIndex] = {
      ...users[userIndex],
      username: username || users[userIndex].username,
      email: email || users[userIndex].email,
      roleId: roleId || users[userIndex].roleId,
      avatar: avatar || users[userIndex].avatar,
      isActive: isActive !== undefined ? isActive : users[userIndex].isActive,
    };

    res.json({ message: `Pengguna '${users[userIndex].username}' berhasil diperbarui.`, user: users[userIndex] });
  });

  app.delete('/api/users/:id', checkPermission('users:write'), (req: any, res: Response) => {
    const { id } = req.params;

    const userIndex = users.findIndex((u) => u.id === id);
    if (userIndex === -1) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }

    const deletedUser = users[userIndex];
    users.splice(userIndex, 1);

    res.json({ message: `Pengguna '${deletedUser.username}' berhasil dihapus.` });
  });

  // REPORTS ENDPOINTS (Requires reports:read)
  app.get('/api/reports/dashboard', checkPermission('reports:read'), (req: any, res: Response) => {
    res.json({
      message: 'Akses laporan dashboard diizinkan.',
      stats: {
        totalUsers: users.length,
        activeUsers: users.filter((u) => u.isActive).length,
        totalRoles: roles.length,
        systemHealth: '100% OK',
        databaseStatus: 'Terhubung (In-Memory)',
        serverUptime: `${Math.floor(process.uptime())} detik`,
      },
    });
  });

  // SYSTEM SETTINGS ENDPOINTS (Requires settings:write)
  app.post('/api/settings', checkPermission('settings:write'), (req: any, res: Response) => {
    const { siteName, maintenanceMode, tokenExpiry } = req.body;
    res.json({
      message: 'Pengaturan sistem berhasil disimpan.',
      settings: {
        siteName: siteName || 'Enterprise RBAC Portal',
        maintenanceMode: !!maintenanceMode,
        tokenExpiry: tokenExpiry || '24 Jam',
        updatedAt: new Date().toLocaleTimeString('id-ID'),
      },
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
});
