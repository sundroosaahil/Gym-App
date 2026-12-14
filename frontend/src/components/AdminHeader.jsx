import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Users, BarChart3, FileText, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getClientDeviceModel } from '../utils/deviceModel';
import LogoutMenu from './LogoutMenu';

const NAV_ITEMS = [
  { to: '/admin', label: 'Members', icon: Users },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/logs', label: 'Activity Log', icon: FileText }
];

function AdminHeader({ title, subtitle, onRefresh, isRefreshing = false, lastSyncedAt = null }) {
  const { pathname } = useLocation();
  const { logout, logoutAll } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      const deviceModel = await getClientDeviceModel();
      await logout(deviceModel);
    } catch {
      setIsLoggingOut(false);
    }
  }

  async function handleLogoutAll() {
    setIsLoggingOut(true);
    try {
      const deviceModel = await getClientDeviceModel();
      await logoutAll(deviceModel);
    } catch {
      setIsLoggingOut(false);
    }
  }

  const syncedLabel = lastSyncedAt
    ? lastSyncedAt.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase()
    : null;

  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-x-3 gap-y-3 border-b border-white/10 pb-5">
      <div className="min-w-0 flex-1 order-1">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#F2C230] shrink-0" aria-hidden="true" />
          <h1 className="text-xl md:text-3xl font-black uppercase tracking-tight truncate text-[#F5F5F0]">
            {title}
          </h1>
        </div>
        {(subtitle || syncedLabel) && (
          <p className="mt-1 text-xs text-[#777] flex flex-wrap items-center gap-x-2 gap-y-0.5">
            {subtitle && <span>{subtitle}</span>}
            {subtitle && syncedLabel && <span aria-hidden="true">·</span>}
            {syncedLabel && <span>Synced {syncedLabel}</span>}
          </p>
        )}
      </div>

      <div className="order-2 sm:order-3 flex items-center gap-1.5 shrink-0">
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Refresh data"
            aria-label="Refresh data"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#151515] text-[#999] hover:border-[#F2C230]/50 hover:text-[#F2C230] transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#F2C230]' : ''}`} />
          </button>
        )}

        <LogoutMenu
          onLogout={handleLogout}
          onLogoutAll={handleLogoutAll}
          isLoggingOut={isLoggingOut}
        />
      </div>

      <nav
        aria-label="Admin sections"
        className="order-3 w-full sm:order-2 sm:w-auto grid grid-cols-3 sm:flex items-center gap-1 rounded-xl border border-white/10 bg-[#151515] p-1"
      >
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
          const active = pathname === to;
          const mobileLabel = to === '/admin/logs' ? 'Logs' : label;
          return (
            <Link
              key={to}
              to={to}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 sm:py-1.5 text-xs font-bold uppercase tracking-wide transition-colors ${
                active
                  ? 'bg-[#F2C230] text-black'
                  : 'text-[#999] hover:text-[#F5F5F0] hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">{mobileLabel}</span>
              <span className="hidden sm:inline">{label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

export default AdminHeader;
