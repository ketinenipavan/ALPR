import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  Settings,
  Shield,
  User,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppContext } from '../../context/AppContext';
import { useCurrentTime } from '../../hooks/useCurrentTime';

interface NavbarProps {
  pageTitle: string;
  breadcrumbs?: string[];
  onOpenSidebar: () => void;
}

export default function Navbar({ pageTitle, breadcrumbs = [], onOpenSidebar }: NavbarProps) {
  const navigate = useNavigate();
  const now = useCurrentTime();
  const { session, logout } = useAuth();
  const { activeUserProfile, notifications, markAllNotificationsRead } = useAppContext();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const isManagement = session.role === 'management';
  const settingsRoute = isManagement ? '/management/settings' : '/operator/settings';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formattedTime = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const handleLogoutClick = async () => {
    setProfileOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 sm:px-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            className="btn-outline p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4.5 w-4.5" />
          </button>

          <div className="min-w-0">
            {breadcrumbs.length > 0 && (
              <nav
                aria-label="Breadcrumb"
                className="mb-0.5 hidden items-center gap-1 text-[11px] text-[var(--text-secondary)] sm:flex"
              >
                <span>ALPR Vision</span>
                {breadcrumbs.map((crumb, idx) => (
                  <span key={crumb} className="inline-flex items-center gap-1">
                    <ChevronRight className="h-3 w-3 text-[var(--text-muted)]" />
                    <span
                      className={
                        idx === breadcrumbs.length - 1
                          ? 'font-medium text-[var(--text-primary)]'
                          : ''
                      }
                    >
                      {crumb}
                    </span>
                  </span>
                ))}
              </nav>
            )}
            <h2 className="truncate text-base font-semibold tracking-tight text-[var(--text-primary)] sm:text-lg">
              {pageTitle}
            </h2>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <div className="surface-inset hidden px-3 py-1.5 text-right xl:block">
            <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
              {formattedTime}
            </span>
          </div>

          <span
            className="hidden items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold sm:inline-flex"
            style={
              isManagement
                ? {
                    backgroundColor: 'var(--accent-secondary-soft)',
                    border: '1px solid var(--accent-secondary-border)',
                    color: 'var(--status-auth-text)',
                  }
                : {
                    backgroundColor: 'var(--accent-soft)',
                    border: '1px solid var(--accent-border)',
                    color: 'var(--accent-primary)',
                  }
            }
          >
            {isManagement ? <Shield className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
            {activeUserProfile.roleLabel}
          </span>

          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              className="btn-outline relative p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full font-mono text-[10px] font-bold text-white"
                  style={{ backgroundColor: 'var(--status-alert)' }}
                >
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="surface-card absolute right-0 mt-2 w-80 p-3 shadow-lg">
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="inline-flex items-center gap-1 text-[11px] font-medium hover:underline"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                      No notifications
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-xl border p-2.5 text-xs"
                        style={{
                          backgroundColor: n.read ? 'var(--bg-inset)' : 'var(--accent-soft)',
                          borderColor:
                            n.type === 'warning' && !n.read
                              ? 'var(--status-warn-border)'
                              : 'var(--border-subtle)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {n.title}
                          </span>
                          <span className="font-mono text-[10px] text-[var(--text-muted)]">
                            {n.time}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                          {n.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              className="btn-outline flex items-center gap-2 py-1.5 pr-2.5 pl-2 text-left"
              aria-expanded={profileOpen}
              aria-haspopup="menu"
            >
              <div
                className="flex h-6.5 w-6.5 items-center justify-center rounded-lg"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-primary)',
                }}
              >
                <User className="h-3.5 w-3.5" />
              </div>
              <div className="hidden text-left sm:block">
                <p className="max-w-[120px] truncate text-xs font-semibold text-[var(--text-primary)]">
                  {activeUserProfile.name}
                </p>
                <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                  {activeUserProfile.id}
                </p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            </button>

            {profileOpen && (
              <div role="menu" className="surface-card absolute right-0 mt-2 w-56 p-2 shadow-lg">
                <div className="border-b border-[var(--border-subtle)] px-2.5 py-2">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    {activeUserProfile.name}
                  </p>
                  <p className="font-mono text-[11px] text-[var(--text-secondary)]">
                    {activeUserProfile.id} · {activeUserProfile.roleLabel}
                  </p>
                </div>

                <div className="mt-1.5 space-y-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate(settingsRoute);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
                  >
                    <Settings className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                    Settings
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogoutClick}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition hover:bg-[var(--status-alert-bg)]"
                    style={{ color: 'var(--status-alert-text)' }}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
