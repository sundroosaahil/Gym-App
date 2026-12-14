import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Users, BarChart3, FileText, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getClientDeviceModel } from '../utils/deviceModel';
import LogoutMenu from './LogoutMenu';

const NAV_ITEMS = [
  { to: '/admin', label: 'Members', mobileLabel: 'Members', icon: Users },
  { to: '/admin/analytics', label: 'Analytics', mobileLabel: 'Analytics', icon: BarChart3 },
  { to: '/admin/logs', label: 'Activity Log', mobileLabel: 'Logs', icon: FileText }
];

function AdminHeader({
  title,
  subtitle,
  subtitleClassName = 'text-xs text-[#777]',
  onRefresh,
  isRefreshing = false,
  lastSyncedAt = null
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { logout, logoutAll } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const navRef = useRef(null);
  const dragStateRef = useRef({ active: false, moved: false, startX: 0, progress: 0 });
  const [dragProgress, setDragProgress] = useState(null);

  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.to === pathname)
  );
  const pillIndex = dragProgress !== null ? dragProgress : activeIndex;

  function computeProgress(clientX) {
    const rect = navRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return activeIndex;
    const raw = ((clientX - rect.left) / rect.width) * NAV_ITEMS.length - 0.5;
    return Math.max(0, Math.min(NAV_ITEMS.length - 1, raw));
  }

  function handlePointerDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragStateRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      progress: activeIndex
    };
  }

  function handlePointerMove(e) {
    const state = dragStateRef.current;
    if (!state.active) return;
    if (!state.moved && Math.abs(e.clientX - state.startX) > 6) {
      state.moved = true;
      try {
        navRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    }
    if (state.moved) {
      const next = computeProgress(e.clientX);
      state.progress = next;
      setDragProgress(next);
    }
  }

  function finishDrag(e, shouldNavigate) {
    const state = dragStateRef.current;
    if (!state.active) return;
    const wasMoved = state.moved;
    const finalProgress = wasMoved ? computeProgress(e.clientX) : activeIndex;
    dragStateRef.current = { active: false, moved: false, startX: 0, progress: activeIndex };
    setDragProgress(null);

    if (wasMoved && shouldNavigate) {
      const targetIdx = Math.round(finalProgress);
      const target = NAV_ITEMS[targetIdx];
      if (target && target.to !== pathname) {
        navigate(target.to);
      }
    }
  }

  function handleNavClick(e) {
    if (dragStateRef.current.moved) {
      e.preventDefault();
    }
  }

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
    <header className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-3 pb-1">
      <div className="min-w-0 flex-1 order-1">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#F2C230] shrink-0" aria-hidden="true" />
          <h1 className="text-xl md:text-3xl font-black uppercase tracking-tight truncate text-[#F5F5F0]">
            {title}
          </h1>
        </div>
        {(subtitle || syncedLabel) && (
          <p className={`mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 ${subtitleClassName}`}>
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
        ref={navRef}
        aria-label="Admin sections"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishDrag(e, true)}
        onPointerCancel={(e) => finishDrag(e, false)}
        className="relative order-3 w-full sm:order-2 sm:w-auto grid grid-cols-3 rounded-xl border border-white/10 bg-[#151515] p-0.5 touch-none select-none cursor-grab active:cursor-grabbing"
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 rounded-lg bg-[#F2C230]/15 border border-[#F2C230]/35 ${
            dragProgress !== null ? 'transition-none' : 'transition-transform duration-200 ease-out'
          }`}
          style={{
            width: 'calc((100% - 4px) / 3)',
            transform: `translateX(${pillIndex * 100}%)`
          }}
        />
        {NAV_ITEMS.map(({ to, label, mobileLabel, icon: Icon }) => {
          const active = pathname === to;
          return (
            <Link
              key={to}
              to={to}
              draggable={false}
              onClick={handleNavClick}
              className={`relative z-10 flex items-center justify-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 sm:py-1 text-xs font-semibold uppercase tracking-wide transition-colors ${
                active
                  ? 'text-[#F2C230]'
                  : 'text-[#888] hover:text-[#E5E5E0]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">{mobileLabel}</span>
              <span className="hidden sm:inline whitespace-nowrap">{label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

export default AdminHeader;
