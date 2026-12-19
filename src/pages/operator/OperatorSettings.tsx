import { useNavigate } from 'react-router-dom';
import { Bell, Cpu, LogOut, Palette } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { THEME_PRESETS, useAppContext } from '../../context/AppContext';
import type { NotificationPreferences } from '../../types/alpr';

export default function OperatorSettings() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { settings, updateSettings, apiHealth } = useAppContext();

  const handleNotifToggle = (key: keyof NotificationPreferences) => {
    updateSettings((prev) => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [key]: !prev.notifications[key],
      },
    }));
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const notifItems: { key: keyof NotificationPreferences; label: string; desc: string }[] = [
    {
      key: 'failedRecognition',
      label: 'Failed Recognition Alerts',
      desc: 'Notify when OCR cannot extract a license plate',
    },
    {
      key: 'lowConfidence',
      label: 'Low-Confidence Warnings',
      desc: 'Flag plates recognized below the configured confidence threshold',
    },
    {
      key: 'backendDisconnect',
      label: 'Connection Alerts',
      desc: 'Display alerts when the recognition server is unreachable',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="surface-card space-y-3 p-5">
          <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
            <Bell className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Notification Preferences
            </h3>
          </div>

          {notifItems.map((item) => (
            <label
              key={item.key}
              className="surface-inset flex cursor-pointer items-center justify-between gap-4 p-3.5"
            >
              <div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">{item.label}</p>
                <p className="text-[11px] text-[var(--text-secondary)]">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings.notifications[item.key])}
                onChange={() => handleNotifToggle(item.key)}
                className="h-4 w-4"
              />
            </label>
          ))}
        </div>

        <div className="space-y-6">
          <div className="surface-card space-y-4 p-5">
            <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
              <Palette className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">Theme Preference</h3>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {THEME_PRESETS.map((preset) => {
                const active = settings.theme === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateSettings((prev) => ({ ...prev, theme: preset.id }))}
                    className="rounded-xl border p-3 text-left transition"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--accent-soft)',
                            borderColor: 'var(--accent-primary)',
                          }
                        : {
                            backgroundColor: 'var(--bg-inset)',
                            borderColor: 'var(--border-subtle)',
                          }
                    }
                  >
                    <p className="text-xs font-semibold text-[var(--text-primary)]">{preset.label}</p>
                    <div className="mt-2 flex items-center gap-1">
                      {preset.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="h-3 w-3 rounded-md border border-[var(--border-strong)]"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="surface-card space-y-3 p-5">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  System Information &amp; Session
                </h3>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition"
                style={{
                  backgroundColor: 'var(--status-alert-bg)',
                  border: '1px solid var(--status-alert-border)',
                  color: 'var(--status-alert-text)',
                }}
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>

            <div className="space-y-2 text-xs">
              {[
                ['Application', 'ALPR Vision'],
                ['Role Access', 'Operator'],
                ['Backend Status', apiHealth.state === 'online' ? 'Connected' : 'Standby'],
                ['Supported Media', 'JPG, JPEG, PNG, MP4, WEBM, MOV'],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="surface-inset flex items-center justify-between gap-2 px-3.5 py-2.5"
                >
                  <span className="text-[var(--text-secondary)]">{label}</span>
                  <span className="font-mono font-medium text-[var(--text-primary)]">{val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
