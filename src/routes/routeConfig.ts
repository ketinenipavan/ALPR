import {
  BarChart3,
  Car,
  History,
  LayoutDashboard,
  ScanLine,
  Settings,
  type LucideIcon,
} from 'lucide-react';
import type { UserRole } from '../types/alpr';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

export interface RouteMeta {
  title: string;
  breadcrumbs: string[];
}

export const ROLE_DEFAULT_ROUTES: Record<UserRole, string> = {
  operator: '/operator/dashboard',
  management: '/management/dashboard',
};

export const OPERATOR_NAV_ITEMS: NavItem[] = [
  { to: '/operator/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/operator/detection', label: 'License Plate Detection', icon: ScanLine },
  { to: '/operator/history', label: 'Detection History', icon: History },
  { to: '/operator/vehicles', label: 'Vehicle Records', icon: Car },
  { to: '/operator/settings', label: 'Settings', icon: Settings },
];

export const MANAGEMENT_NAV_ITEMS: NavItem[] = [
  { to: '/management/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/management/detection', label: 'License Plate Detection', icon: ScanLine },
  { to: '/management/history', label: 'Detection History', icon: History },
  { to: '/management/analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { to: '/management/vehicles', label: 'Vehicle Records', icon: Car },
  { to: '/management/settings', label: 'Settings', icon: Settings },
];

export const ROUTE_METADATA: Record<string, RouteMeta> = {
  '/operator/dashboard': {
    title: 'Operator Dashboard',
    breadcrumbs: ['Operator', 'Dashboard'],
  },
  '/operator/detection': {
    title: 'License Plate Detection & Media',
    breadcrumbs: ['Operator', 'License Plate Detection'],
  },
  '/operator/history': {
    title: 'Detection History',
    breadcrumbs: ['Operator', 'Detection History'],
  },
  '/operator/vehicles': {
    title: 'Vehicle Records',
    breadcrumbs: ['Operator', 'Vehicle Records'],
  },
  '/operator/settings': {
    title: 'Operator Settings',
    breadcrumbs: ['Operator', 'Settings'],
  },
  '/management/dashboard': {
    title: 'Management Dashboard',
    breadcrumbs: ['Management', 'Dashboard'],
  },
  '/management/detection': {
    title: 'License Plate Detection & Media',
    breadcrumbs: ['Management', 'License Plate Detection'],
  },
  '/management/history': {
    title: 'Detection History',
    breadcrumbs: ['Management', 'Detection History'],
  },
  '/management/analytics': {
    title: 'Analytics & Reports',
    breadcrumbs: ['Management', 'Analytics & Reports'],
  },
  '/management/vehicles': {
    title: 'Vehicle Records',
    breadcrumbs: ['Management', 'Vehicle Records'],
  },
  '/management/settings': {
    title: 'Management Settings',
    breadcrumbs: ['Management', 'Settings'],
  },
};
