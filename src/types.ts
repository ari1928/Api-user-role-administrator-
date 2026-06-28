export type Permission =
  | 'users:read'
  | 'users:write'
  | 'roles:read'
  | 'roles:write'
  | 'reports:read'
  | 'settings:write';

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: Permission[];
}

export interface User {
  id: string;
  username: string;
  email: string;
  roleId: string;
  avatar: string;
  isActive: boolean;
}

export interface ApiLog {
  id: string;
  timestamp: string;
  method: string;
  url: string;
  user: string;
  status: number;
  message: string;
  allowed: boolean;
}

export const AVAILABLE_PERMISSIONS: { value: Permission; label: string; description: string }[] = [
  {
    value: 'users:read',
    label: 'Read Users',
    description: 'Allows viewing lists and profiles of users',
  },
  {
    value: 'users:write',
    label: 'Write Users',
    description: 'Allows creating, modifying, or deleting users',
  },
  {
    value: 'roles:read',
    label: 'Read Roles',
    description: 'Allows viewing available roles and their permission mappings',
  },
  {
    value: 'roles:write',
    label: 'Write Roles',
    description: 'Allows creating, modifying, or deleting roles and editing their permissions',
  },
  {
    value: 'reports:read',
    label: 'Read Reports',
    description: 'Allows viewing analytics, logs, and system reports',
  },
  {
    value: 'settings:write',
    label: 'Write Settings',
    description: 'Allows modifying system-wide settings',
  },
];
