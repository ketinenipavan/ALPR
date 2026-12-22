import { NavLink } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  LogOut,
  Shield,
  UserCheck,
  X,
} from 'lucide-react';
import AlprLogo from '../common/AlprLogo';
import { useAuth } from '../../context/AuthContext';
import { MANAGEMENT_NAV_ITEMS, OPERATOR_NAV_ITEMS } from '../../routes/routeConfig';

interface SidebarProps {
  isOpen: boolean;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onClose: () => void;
  onLogout: () => void;
}

export default function Sidebar({
  isOpen,
  isCollapsed,
  onToggleCollapse,
  onClose,
  onLogout,
}: SidebarProps) {
  const { session } = useAuth();
  const isOperator = session.role === 'operator';
  const navItems = isOperator ? OPERATOR_NAV_ITEMS : MANAGEMENT_NAV_ITEMS;

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          style={{ backgroundColor: 'rgba(20, 22, 19, 0.6)' }}
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col transition-all duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isCollapsed ? 'lg:w-[76px]' : 'w-68'}`}
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          borderRight: '1px solid var(--border-sidebar)',
          color: 'var(--text-sidebar)',
        }}
      >
        <div
          className={`flex items-center justify-between px-4 py-4 ${
            isCollapsed ? 'lg:justify-center lg:px-2' : ''
          }`}
          style={{ borderBottom: '1px solid var(--border-sidebar)' }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <AlprLogo size="sm" variant="icon" />
            <div className={isCollapsed ? 'lg:hidden' : 'min-w-0'}>
              <h1 className="truncate text-sm font-bold tracking-tight text-[var(--text-sidebar)]">
                ALPR <span style={{ color: '#CA8A04' }}>Vision</span>
              </h1>
              <p
                className="flex items-center gap-1 truncate text-[10px] font-semibold tracking-wider uppercase"
                style={{ color: 'var(--text-sidebar-muted)' }}
              >
                {isOperator ? (
                  <UserCheck className="h-3 w-3 shrink-0" />
                ) : (
                  <Shield className="h-3 w-3 shrink-0" />
                )}
                {isOperator ? 'Operator Role' : 'Management Role'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-sidebar-muted)] hover:text-[var(--text-sidebar)] lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            className={`hidden rounded-lg p-1 text-[var(--text-sidebar-muted)] transition hover:bg-[var(--bg-sidebar-hover)] hover:text-[var(--text-sidebar)] lg:inline-flex ${
              isCollapsed ? 'lg:hidden' : ''
            }`}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>

        {isCollapsed && (
          <div className="hidden justify-center pt-2 lg:flex">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="rounded-lg p-1.5 text-[var(--text-sidebar-muted)] transition hover:bg-[var(--bg-sidebar-hover)] hover:text-[var(--text-sidebar)]"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main Navigation">
          <p
            className={`px-2.5 pb-2 text-[10px] font-semibold tracking-wider uppercase ${
              isCollapsed ? 'lg:hidden' : ''
            }`}
            style={{ color: 'var(--text-sidebar-muted)' }}
          >
            {isOperator ? 'Operator Modules' : 'Management Modules'}
          </p>

          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                title={isCollapsed ? item.label : undefined}
                style={({ isActive }) =>
                  isActive
                    ? {
                        backgroundColor: 'var(--bg-sidebar-active)',
                        borderColor: '#EAB308',
                        color: '#18181B',
                      }
                    : {
                        borderColor: 'transparent',
                        color: 'var(--text-sidebar-muted)',
                      }
                }
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl border px-3 py-2.5 text-[13px] transition-colors ${
                    isCollapsed ? 'lg:justify-center lg:px-2' : ''
                  } ${
                    isActive
                      ? 'font-semibold'
                      : 'font-medium hover:bg-[var(--bg-sidebar-hover)] hover:text-[var(--text-sidebar)]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div
          className="space-y-2.5 p-3"
          style={{ borderTop: '1px solid var(--border-sidebar)' }}
        >
          <div
            className={`rounded-xl px-3 py-2 text-[11px] ${isCollapsed ? 'lg:hidden' : ''}`}
            style={{ backgroundColor: 'var(--bg-sidebar-hover)' }}
          >
            <div className="flex items-center justify-between">
              <span style={{ color: 'var(--text-sidebar-muted)' }}>Active Access</span>
              <span
                className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase"
                style={{
                  backgroundColor: isOperator ? '#FEF08A' : '#18181B',
                  color: isOperator ? '#18181B' : '#FFFFFF',
                }}
              >
                {isOperator ? 'OP' : 'MGMT'}
              </span>
            </div>
            <p className="mt-1 truncate font-mono text-[11px] text-[var(--text-sidebar)]">
              {session.user?.id || (isOperator ? 'OP-2048' : 'MGR-1001')}
            </p>
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="Logout"
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors hover:opacity-90 ${
              isCollapsed ? 'lg:justify-center lg:px-2' : ''
            }`}
            style={{
              backgroundColor: 'var(--status-alert-bg)',
              border: '1px solid var(--status-alert-border)',
              color: 'var(--status-alert-text)',
            }}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span className={isCollapsed ? 'lg:hidden' : ''}>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
