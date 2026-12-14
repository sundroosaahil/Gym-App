import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  TrendingDown,
  Users,
  AlertTriangle,
  Trophy,
  Info,
  ChevronDown,
  ChevronUp,
  IndianRupee,
  UserPlus,
  ArrowRight,
  ChevronRight
} from 'lucide-react';
import api from '../api/axiosConfig';
import AdminHeader from '../components/AdminHeader';
import BarChart from '../components/analytics/BarChart';
import DonutChart from '../components/analytics/DonutChart';
import SkeletonCard from '../components/SkeletonCard';
import EmptyState from '../components/EmptyState';
import { getDisplayName } from '../utils/getDisplayName';

const MEDAL_STYLES = [
  { bg: '#F2C230', text: '#000', ring: 'ring-2 ring-[#F2C230]' }, // gold
  { bg: '#C4C4C4', text: '#000', ring: 'ring-2 ring-[#C4C4C4]' }, // silver
  { bg: '#B87333', text: '#000', ring: 'ring-2 ring-[#B87333]' }  // bronze
];

function AnalyticsPage() {
  const [revenue, setRevenue] = useState(null);
  const [newJoins, setNewJoins] = useState(null);
  const [atRisk, setAtRisk] = useState(null);
  const [leaderboard, setLeaderboard] = useState(null);
  const [memberStatus, setMemberStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [error, setError] = useState(null);
  const [showAllLeaderboard, setShowAllLeaderboard] = useState(false);

  const loadAll = useCallback(() => {
    Promise.all([
      api.get('/analytics/revenue'),
      api.get('/analytics/new-joins'),
      api.get('/analytics/revenue-at-risk'),
      api.get('/analytics/leaderboard'),
      api.get('/analytics/member-status')
    ])
      .then(([revRes, joinsRes, riskRes, boardRes, statusRes]) => {
        setRevenue(revRes.data);
        setNewJoins(joinsRes.data);
        setAtRisk(riskRes.data);
        setLeaderboard(boardRes.data);
        setMemberStatus(statusRes.data);
        setError(null);
        setLastSyncedAt(new Date());
      })
      .catch(() => {
        setError('Could not load analytics. Try refreshing.');
      })
      .finally(() => {
        setLoading(false);
        setIsRefreshing(false);
      });
  }, []);

  const handleManualRefresh = useCallback(() => {
    setIsRefreshing(true);
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const totalMembers = memberStatus
    ? memberStatus.active + memberStatus.pending + memberStatus.inactive + memberStatus.not_renewing
    : 0;
  const activeRate = totalMembers > 0 ? Math.round((memberStatus.active / totalMembers) * 100) : 0;
  const joinsThisMonth = newJoins && newJoins.length > 0 ? newJoins[newJoins.length - 1].count : 0;
  const joinsLastMonth = newJoins && newJoins.length > 1 ? newJoins[newJoins.length - 2].count : 0;

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-[#F5F5F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <AdminHeader
          title="Analytics"
          subtitle="Revenue, retention, and member health"
          onRefresh={handleManualRefresh}
          isRefreshing={isRefreshing}
          lastSyncedAt={lastSyncedAt}
        />

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => <SkeletonCard key={i} />)}
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-white/10 bg-[#151515] p-6">
            <EmptyState
              icon={AlertTriangle}
              title="Something went wrong"
              message={error}
              actionLabel="Retry"
              onAction={handleManualRefresh}
            />
          </div>
        )}

        {!loading && !error && (
          <div className="space-y-4">
            {/* Manual-entry disclaimer — visible on every load, not dismissible. */}
            <div className="flex items-start gap-2.5 bg-[#151515] border border-white/10 rounded-xl p-3 text-xs text-[#999]">
              <Info className="w-4 h-4 text-[#F2C230] shrink-0 mt-0.5" />
              <span>
                Figures are based on manually entered payment data and may contain occasional errors.
                Treat as directional, not exact accounting.
              </span>
            </div>

            {/* KPI Summary Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="rounded-2xl border border-white/10 bg-[#151515] p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#999]">
                    This Month
                  </span>
                  <IndianRupee className="w-4 h-4 text-[#C6FF3D]" />
                </div>
                <p className="text-2xl sm:text-3xl font-black text-[#F5F5F0]">
                  ₹{Number(revenue.thisMonth || 0).toLocaleString('en-IN')}
                </p>
                <div className="mt-1.5 flex items-center gap-2 text-xs text-[#777] flex-wrap">
                  <span>vs ₹{Number(revenue.lastMonth || 0).toLocaleString('en-IN')} last mo</span>
                  {revenue.percentChange !== null && (
                    <span
                      className={`inline-flex items-center gap-0.5 font-bold ${
                        revenue.percentChange >= 0 ? 'text-[#C6FF3D]' : 'text-red-400'
                      }`}
                    >
                      {revenue.percentChange >= 0 ? (
                        <TrendingUp className="w-3.5 h-3.5" />
                      ) : (
                        <TrendingDown className="w-3.5 h-3.5" />
                      )}
                      {revenue.percentChange >= 0 ? '+' : ''}
                      {revenue.percentChange}%
                    </span>
                  )}
                </div>
              </div>

              <Link
                to="/admin?filter=active"
                className="group rounded-2xl border border-white/10 bg-[#151515] p-4 sm:p-5 hover:border-[#C6FF3D]/40 hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#999]">
                    Active Members
                  </span>
                  <Users className="w-4 h-4 text-[#C6FF3D]" />
                </div>
                <p className="text-2xl sm:text-3xl font-black text-[#C6FF3D]">
                  {memberStatus.active}
                </p>
                <p className="mt-1.5 text-xs text-[#777] flex items-center justify-between">
                  <span>{activeRate}% of {totalMembers} total</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#555] group-hover:text-[#C6FF3D] transition-colors" />
                </p>
              </Link>

              <div className="rounded-2xl border border-white/10 bg-[#151515] p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#999]">
                    New Joins
                  </span>
                  <UserPlus className="w-4 h-4 text-[#F2C230]" />
                </div>
                <p className="text-2xl sm:text-3xl font-black text-[#F5F5F0]">{joinsThisMonth}</p>
                <p className="mt-1.5 text-xs text-[#777]">
                  This month · {joinsLastMonth} last month
                </p>
              </div>

              <Link
                to="/admin?filter=pending"
                className="group rounded-2xl border border-white/10 bg-[#151515] p-4 sm:p-5 hover:border-[#F2C230]/40 hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#999]">
                    At Risk (Grace)
                  </span>
                  <AlertTriangle className="w-4 h-4 text-[#F2C230]" />
                </div>
                <p className="text-2xl sm:text-3xl font-black text-[#F2C230]">
                  ₹{Number(atRisk.totalAtRisk || 0).toLocaleString('en-IN')}
                </p>
                <p className="mt-1.5 text-xs text-[#777] flex items-center justify-between">
                  <span>{atRisk.count} pending renewal{atRisk.count === 1 ? '' : 's'}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#555] group-hover:text-[#F2C230] transition-colors" />
                </p>
              </Link>
            </div>

            {/* Member status + New joins */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-[#151515] border border-white/10 rounded-2xl p-4 sm:p-5">
                <h3 className="font-bold text-white uppercase tracking-wide text-sm mb-1">
                  Member Status
                </h3>
                <p className="text-xs text-[#666] mb-4">
                  Tap a slice or legend item to filter in Dashboard
                </p>
                <DonutChart
                  data={[
                    { label: 'Active', value: memberStatus.active, color: '#C6FF3D', filterKey: 'active' },
                    { label: 'Pending', value: memberStatus.pending, color: '#F2C230', filterKey: 'pending' },
                    { label: 'Inactive', value: memberStatus.inactive, color: '#EF4444', filterKey: 'inactive' },
                    { label: 'Not Renewing', value: memberStatus.not_renewing, color: '#555', filterKey: 'not_renewing' }
                  ]}
                />
              </div>

              <div className="bg-[#151515] border border-white/10 rounded-2xl p-4 sm:p-5">
                <h3 className="font-bold text-white uppercase tracking-wide text-sm mb-1 flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#F2C230]" />
                  New Joins — Last 12 Months
                </h3>
                <p className="text-xs text-[#666] mb-4">
                  Members who started a membership each month
                </p>
                <BarChart
                  data={newJoins.map((m) => ({ label: m.label, value: m.count }))}
                  color="#F2C230"
                  highlightColor="#C6FF3D"
                  highlightLast
                  formatTooltip={(v) => `${v} member${v === 1 ? '' : 's'}`}
                />
              </div>
            </div>

            {/* Revenue 12m + Revenue at risk */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-[#151515] border border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-bold text-white uppercase tracking-wide text-sm">
                    Revenue — Last 12 Months
                  </h3>
                  {revenue.percentChange !== null && (
                    <span
                      className={`flex items-center gap-1 text-sm font-bold ${
                        revenue.percentChange >= 0 ? 'text-[#C6FF3D]' : 'text-red-400'
                      }`}
                    >
                      {revenue.percentChange >= 0 ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <TrendingDown className="w-4 h-4" />
                      )}
                      {revenue.percentChange}%
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#666] mb-4">
                  This month vs last, highlighted in lime (hover/tap a bar for exact total)
                </p>
                <div className="mt-auto">
                  <BarChart
                    data={revenue.months.map((m) => ({ label: m.label, value: m.total }))}
                    formatValue={(v) => `₹${(v / 1000).toFixed(v >= 1000 ? 1 : 0)}${v >= 1000 ? 'k' : ''}`}
                    formatTooltip={(v) => `₹${Number(v).toLocaleString('en-IN')}`}
                    highlightLast
                  />
                </div>
              </div>

              <div className="bg-[#151515] border border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className="font-bold text-white uppercase tracking-wide text-sm flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#F2C230]" />
                    Revenue at Risk
                  </h3>
                  {atRisk.count > 0 && (
                    <Link
                      to="/admin?filter=pending"
                      className="inline-flex items-center gap-1 text-xs font-bold uppercase text-[#F2C230] hover:text-[#C6FF3D] transition-colors shrink-0"
                    >
                      Review pending
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
                <p className="text-xs text-[#666] mb-4">
                  {atRisk.count} member{atRisk.count !== 1 ? 's' : ''} in the 7-day grace period after expiry, still marked as renewing
                </p>
                {atRisk.count === 0 ? (
                  <div className="flex-1 flex items-center justify-center">
                    <EmptyState icon={AlertTriangle} title="Nothing at risk right now" />
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div>
                        <p className="text-2xl font-black text-[#F2C230]">
                          ₹{atRisk.totalAtRisk.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] text-[#666] uppercase tracking-wide">Total at risk</p>
                      </div>
                      <div>
                        <p className="text-2xl font-black text-white">
                          ₹{atRisk.averageAtRisk.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] text-[#666] uppercase tracking-wide">Average per member</p>
                      </div>
                    </div>
                    <div className="mt-auto">
                      <p className="text-[10px] text-[#666] uppercase tracking-wide mb-2">
                        Days into grace period
                      </p>
                      <BarChart
                        data={atRisk.breakdown.map((b) => ({ label: `D${b.day}`, value: b.count }))}
                        color="#F2C230"
                        highlightColor="#EF4444"
                        highlightLast
                        formatTooltip={(v) => `${v} member${v === 1 ? '' : 's'}`}
                      />
                      <p className="text-[10px] text-[#666] mt-2">
                        Day 7 members flip to &quot;inactive&quot; tomorrow if they don&apos;t renew
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Leaderboard */}
            <div className="bg-[#151515] border border-white/10 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-1">
                <h3 className="font-bold text-white uppercase tracking-wide text-sm flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#F2C230]" />
                  Top 10 by Payments Logged
                </h3>
                <span className="text-[11px] text-[#666] hidden sm:inline">
                  Click any member to inspect receipts
                </span>
              </div>
              <p className="text-xs text-[#666] mb-4">
                Based on receipts recorded since the receipt feature was added — older payment history isn&apos;t included.
              </p>
              {leaderboard.length === 0 ? (
                <EmptyState icon={Trophy} title="No receipts logged yet" />
              ) : (
                <>
                  <div className="space-y-2">
                    {(showAllLeaderboard ? leaderboard : leaderboard.slice(0, 3)).map((m, i) => {
                      const medal = MEDAL_STYLES[i];
                      return (
                        <Link
                          key={m._id}
                          to={`/admin?member=${encodeURIComponent(m._id)}`}
                          className={`group flex items-center justify-between bg-[#111] border border-white/10 rounded-xl px-3.5 py-2.5 hover:-translate-y-0.5 hover:border-[#F2C230]/40 transition-all ${
                            medal ? medal.ring : ''
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="w-7 h-7 flex items-center justify-center rounded-full text-xs font-black shrink-0"
                              style={
                                medal
                                  ? { backgroundColor: medal.bg, color: medal.text }
                                  : { backgroundColor: '#2A2A2A', color: '#999' }
                              }
                            >
                              {i + 1}
                            </span>
                            <span className="text-white font-bold text-sm truncate group-hover:text-[#F2C230] transition-colors">
                              {getDisplayName(m)}
                            </span>
                            <span className="text-[#666] text-xs font-mono hidden sm:inline">
                              #{m.gymCode}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5 shrink-0">
                            <div className="text-right">
                              <p className="text-[#C6FF3D] font-bold text-sm">
                                ₹{m.totalPaid.toLocaleString('en-IN')}
                              </p>
                              <p className="text-[#666] text-[10px]">
                                {m.paymentCount} payment{m.paymentCount !== 1 ? 's' : ''}
                              </p>
                            </div>
                            <ChevronRight className="w-4 h-4 text-[#555] group-hover:text-[#F2C230] transition-colors" />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                  {leaderboard.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setShowAllLeaderboard((v) => !v)}
                      className="flex items-center gap-1 text-xs text-[#F2C230] hover:text-[#C6FF3D] transition-colors mt-3 font-bold uppercase tracking-wide"
                    >
                      {showAllLeaderboard ? (
                        <>Show less <ChevronUp className="w-3.5 h-3.5" /></>
                      ) : (
                        <>Show all {leaderboard.length} <ChevronDown className="w-3.5 h-3.5" /></>
                      )}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AnalyticsPage;
