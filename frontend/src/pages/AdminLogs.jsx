import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Activity,
  Search,
  LogIn,
  LogOut,
  UserPlus,
  Pencil,
  Trash2,
  IndianRupee,
  UserX,
  RotateCcw,
  X,
  AlertTriangle
} from 'lucide-react';
import api from '../api/axiosConfig';
import AdminHeader from '../components/AdminHeader';
import AdminSwipeWrapper from '../components/AdminSwipeWrapper';
import SkeletonLogCard from '../components/SkeletonLogCard';
import EmptyState from '../components/EmptyState';
import { formatDate } from '../utils/formatDate';
import { adminCache } from '../utils/adminCache';

const ACTION_META = {
  'Logged In': { icon: LogIn, color: '#7DD3FC' },
  'Logged Out': { icon: LogOut, color: '#999999' },
  'Logged Out (All Devices)': { icon: LogOut, color: '#999999' },
  'Added Member': { icon: UserPlus, color: '#C6FF3D' },
  'Edited Member': { icon: Pencil, color: '#F2C230' },
  'Deleted Member': { icon: Trash2, color: '#EF4444' },
  'Marked Paid': { icon: IndianRupee, color: '#C6FF3D' },
  'Marked Not Renewing': { icon: UserX, color: '#F97316' },
  'Reactivated': { icon: RotateCcw, color: '#38BDF8' }
};
const DEFAULT_ACTION_META = { icon: Activity, color: '#999999' };

const QUICK_ACTION_CHIPS = [
  'all',
  'Marked Paid',
  'Added Member',
  'Edited Member',
  'Deleted Member',
  'Marked Not Renewing'
];

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function getDayLabel(date) {
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (isSameDay(date, now)) return 'Today';
  if (isSameDay(date, yesterday)) return 'Yesterday';
  return formatDate(date);
}

function formatLogTimestamp(date) {
  const now = new Date();
  if (!isSameDay(date, now)) {
    return date
      .toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })
      .toLowerCase();
  }
  const diffSeconds = Math.floor((now - date) / 1000);
  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  return `${diffHours}h ago`;
}

function formatLogDateTime(date) {
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

function AdminLogs() {
  const [logs, setLogs] = useState(() => adminCache.logs || []);
  const [loading, setLoading] = useState(() => !adminCache.logs);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [actionFilter, setActionFilter] = useState('all');
  const [adminFilter, setAdminFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchLogs = useCallback(() => {
    api
      .get('/logs')
      .then((response) => {
        adminCache.logs = response.data;
        setLogs(response.data);
        setError(null);
      })
      .catch(() => {
        if (!adminCache.logs) {
          setError('Failed to load logs');
        }
      })
      .finally(() => {
        setLoading(false);
        setIsRefreshing(false);
      });
  }, []);

  const handleManualRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const actionOptions = useMemo(
    () => ['all', ...new Set(logs.map((log) => log.action))],
    [logs]
  );

  const adminOptions = useMemo(() => {
    const map = new Map();
    logs.forEach((log) => {
      if (!map.has(log.adminEmail)) {
        map.set(log.adminEmail, log.adminName || log.adminEmail);
      }
    });
    return [{ email: 'all', label: 'All Admins' }, ...Array.from(map, ([email, label]) => ({ email, label }))];
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      const matchesAction = actionFilter === 'all' || log.action === actionFilter;
      const matchesAdmin = adminFilter === 'all' || log.adminEmail === adminFilter;
      const matchesSearch =
        query === '' ||
        (log.details || '').toLowerCase().includes(query) ||
        (log.action || '').toLowerCase().includes(query) ||
        (log.adminName || log.adminEmail || '').toLowerCase().includes(query);
      return matchesAction && matchesAdmin && matchesSearch;
    });
  }, [logs, actionFilter, adminFilter, searchQuery]);

  const groupedLogs = useMemo(() => {
    const groups = [];
    let currentKey = null;
    filteredLogs.forEach((log) => {
      const date = new Date(log.createdAt);
      const key = date.toDateString();
      if (key !== currentKey) {
        groups.push({ label: getDayLabel(date), entries: [] });
        currentKey = key;
      }
      groups[groups.length - 1].entries.push(log);
    });
    return groups;
  }, [filteredLogs]);

  const hasActiveFilters = actionFilter !== 'all' || adminFilter !== 'all' || searchQuery.trim() !== '';

  function clearFilters() {
    setActionFilter('all');
    setAdminFilter('all');
    setSearchQuery('');
  }

  const selectClass =
    'h-11 bg-[#151515] border border-white/10 rounded-xl px-3 text-sm text-[#F5F5F0] focus:outline-none focus:border-[#F2C230] transition-colors';

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-[#F5F5F0] overflow-x-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <AdminHeader
          title="Activity Log"
          subtitle="Logs auto delete after 60 days (latest 200 shown)"
          subtitleClassName="text-[9px] leading-tight text-[#666]"
          onRefresh={handleManualRefresh}
          isRefreshing={isRefreshing}
        />

        <AdminSwipeWrapper>
        {!loading && error ? (
          <div className="rounded-2xl border border-white/10 bg-[#151515] p-6">
            <EmptyState
              icon={AlertTriangle}
              title="Could not load logs"
              message={error}
              actionLabel="Retry"
              onAction={handleManualRefresh}
            />
          </div>
        ) : (
          <>
            {!loading && logs.length > 0 && (
              <div className="mb-6 space-y-3">
                <div className="sticky top-0 z-30 bg-[#0D0D0D]/95 backdrop-blur-sm pt-2 pb-2 -mx-4 px-4 sm:-mx-6 sm:px-6 md:static md:mx-0 md:px-0 md:pt-0 md:pb-0 flex flex-col gap-2.5 md:flex-row md:items-center">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 text-[#666] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search details, action, admin..."
                      className="h-11 w-full bg-[#151515] border border-white/10 rounded-xl pl-10 pr-10 text-sm text-[#F5F5F0] placeholder-[#666] focus:outline-none focus:border-[#F2C230] transition-colors"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear log search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-full text-[#666] hover:text-[#F5F5F0] hover:bg-white/5 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 md:flex md:items-center md:shrink-0">
                    <select
                      aria-label="Filter by action"
                      value={actionFilter}
                      onChange={(e) => setActionFilter(e.target.value)}
                      className={`${selectClass} w-full md:w-44`}
                    >
                      {actionOptions.map((action) => (
                        <option key={action} value={action}>
                          {action === 'all' ? 'All Actions' : action}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Filter by admin"
                      value={adminFilter}
                      onChange={(e) => setAdminFilter(e.target.value)}
                      className={`${selectClass} w-full md:w-44`}
                    >
                      {adminOptions.map((opt) => (
                        <option key={opt.email} value={opt.email}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {(QUICK_ACTION_CHIPS.length > 0 || hasActiveFilters) && (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="hidden sm:flex flex-wrap items-center gap-1.5">
                      {QUICK_ACTION_CHIPS.map((chip) => {
                        const selected = actionFilter === chip;
                        return (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => setActionFilter(chip)}
                            className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                              selected
                                ? 'border-[#F2C230] bg-[#F2C230]/15 text-[#F2C230]'
                                : 'border-white/10 bg-[#151515] text-[#999] hover:border-white/25 hover:text-[#F5F5F0]'
                            }`}
                          >
                            {chip === 'all' ? 'All Actions' : chip}
                          </button>
                        );
                      })}
                    </div>

                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="text-xs font-bold text-[#F2C230] hover:underline ml-auto"
                      >
                        Reset filters
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <SkeletonLogCard key={i} />
                ))}
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#151515] p-6">
                <EmptyState
                  icon={Activity}
                  title="No matching activity"
                  message={
                    logs.length === 0
                      ? 'No admin activity recorded yet.'
                      : 'No activity matches these filters.'
                  }
                  actionLabel={hasActiveFilters ? 'Clear filters' : undefined}
                  onAction={hasActiveFilters ? clearFilters : undefined}
                />
              </div>
            ) : (
              <div className="space-y-5">
                {groupedLogs.map((group) => (
                  <div key={group.label + group.entries[0]._id}>
                    <p className="text-xs font-bold text-[#666] uppercase tracking-wide mb-2">
                      {group.label}
                    </p>
                    <div className="space-y-2">
                      {group.entries.map((log) => {
                        const meta = ACTION_META[log.action] || DEFAULT_ACTION_META;
                        const Icon = meta.icon;
                        const date = new Date(log.createdAt);
                        return (
                          <div
                            key={log._id}
                            className="bg-[#151515] border border-white/10 rounded-xl p-4"
                          >
                            <div className="flex items-start gap-3">
                              <span
                                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                                style={{ backgroundColor: `${meta.color}22` }}
                              >
                                <Icon className="w-4 h-4" style={{ color: meta.color }} />
                              </span>
                              <div className="flex-1 min-w-0 flex justify-between items-start gap-3">
                                <div className="min-w-0">
                                  <p className="font-bold text-[#F2C230] text-sm uppercase tracking-wide">
                                    {log.action}
                                  </p>
                                  <p className="text-sm text-[#F5F5F0] mt-1 break-words">
                                    {log.details}
                                  </p>
                                  <p className="text-xs text-[#666] mt-1">
                                    by {log.adminName || log.adminEmail}
                                  </p>
                                </div>
                                <p
                                  className="text-xs text-[#999] whitespace-nowrap"
                                  title={formatLogDateTime(date)}
                                >
                                  {formatLogTimestamp(date)}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
        </AdminSwipeWrapper>
      </div>
    </div>
  );
}

export default AdminLogs;
