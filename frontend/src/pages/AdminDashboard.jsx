import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Users,
  Clock,
  XCircle,
  Search,
  Plus,
  ChevronDown,
  X,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  AlertTriangle
} from "lucide-react";
import api from "../api/axiosConfig";
import AdminHeader from "../components/AdminHeader";
import AddMemberForm from "../components/AddMemberForm";
import MemberRow from "../components/MemberRow";
import MemberCard from "../components/MemberCard";
import MemberHistoryModal from "../components/MemberHistoryModal";
import MarkPaidModal from "../components/MarkPaidModal";
import EditMemberModal from "../components/EditMemberModal";
import SkeletonCard from "../components/SkeletonCard";
import SkeletonRow from "../components/SkeletonRow";
import EmptyState from "../components/EmptyState";
import Modal from "../components/Modal";
import { fuzzyMatchesName, nameMatchRank } from "../utils/fuzzySearch";
import { getDisplayName } from "../utils/getDisplayName";
import { getMissingDetails } from "../utils/getMissingDetails";
import { registerPushNotifications } from "../utils/registerPush";
import { listenForForegroundMessages } from "../firebase";
import { useToast } from "../context/ToastContext";
import { adminCache } from "../utils/adminCache";

const VALID_FILTERS = new Set([
  "all",
  "active",
  "pending",
  "inactive",
  "not_renewing",
  "renewals",
  "missing"
]);

function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const urlFilter = searchParams.get("filter");
  const filter = VALID_FILTERS.has(urlFilter) ? urlFilter : "all";
  const urlMember = searchParams.get("member");

  const [members, setMembers] = useState(() => adminCache.members || []);
  const [loading, setLoading] = useState(() => !adminCache.members); // true only until the first successful load
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(() => adminCache.membersSyncedAt);
  const [error, setError] = useState(null);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(() => Boolean(adminCache.members));
  const [search, setSearch] = useState("");
  const [sortConfig, setSortConfig] = useState(null); // { key, dir: 'asc' | 'desc' } | null
  // While the admin is actively searching (focused or has typed something),
  // the on-screen keyboard eats most of a phone screen — so we tuck the
  // stat cards and Add Member row out of the way and pull results right up
  // under the search bar instead of leaving them stranded below the fold.
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchInputRef = useRef(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [hideInactive, setHideInactive] = useState(true);

  // Only one mobile member card can be expanded at a time.
  const [activeMemberId, setActiveMemberId] = useState(null);

  // Deep-linked member inspection (e.g. from Analytics Leaderboard -> /admin?member=...)
  const [modalMember, setModalMember] = useState(null);
  const [modalAction, setModalAction] = useState(null); // 'markPaid' | 'edit' | null

  const handleToggleMember = useCallback((memberId) => {
    setActiveMemberId((current) => (current === memberId ? null : memberId));
  }, []);

  const fetchMembers = useCallback(() => {
    api
      .get("/members")
      .then((response) => {
        const syncedAt = new Date();
        adminCache.members = response.data;
        adminCache.membersSyncedAt = syncedAt;
        setMembers(response.data);
        setError(null);
        setLastSyncedAt(syncedAt);
        setLoading(false);
        setIsRefreshing(false);
        setHasLoadedOnce(true);
      })
      .catch(() => {
        if (!adminCache.members) {
          setError("Failed to load members");
        }
        setLoading(false);
        setIsRefreshing(false);
        setHasLoadedOnce(true);
      });
  }, []);

  const handleManualRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchMembers();
  }, [fetchMembers]);

  useEffect(() => {
    if (!adminCache.pushRegistered) {
      adminCache.pushRegistered = true;
      registerPushNotifications();
      listenForForegroundMessages();
    }
    // Prefetch sibling admin route chunks so switching tabs is instant.
    const timer = setTimeout(() => {
      import("./AnalyticsPage");
      import("./AdminLogs");
    }, 250);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const deepLinkTarget = useMemo(() => {
    if (!urlMember || members.length === 0) return null;
    return members.find((m) => m._id === urlMember) || null;
  }, [urlMember, members]);

  function handleCloseDeepLink() {
    if (searchParams.has("member")) {
      const next = new URLSearchParams(searchParams);
      next.delete("member");
      setSearchParams(next, { replace: true });
    }
  }

  function handleSelectFilter(nextFilter) {
    setSortConfig(null);
    const next = new URLSearchParams(searchParams);
    if (nextFilter === "all") next.delete("filter");
    else next.set("filter", nextFilter);
    setSearchParams(next, { replace: true });
  }

  const counts = useMemo(
    () => ({
      active: members.filter((m) => m.status === "active").length,
      pending: members.filter((m) => m.status === "pending").length,
      inactiveOnly: members.filter((m) => m.status === "inactive").length,
      notRenewing: members.filter((m) => m.status === "not_renewing").length,
      inactive: members.filter(
        (m) => m.status === "inactive" || m.status === "not_renewing",
      ).length,
    }),
    [members],
  );

  const filters = [
    { key: "all", label: "All" },
    { key: "active", label: "Active" },
    { key: "pending", label: "Pending" },
    { key: "inactive", label: "Inactive" },
    { key: "not_renewing", label: "Not Renewing" },
    { key: "renewals", label: "Renewals" },
    { key: "missing", label: "Missing Info" },
  ];

  const statusFiltered = useMemo(() => {
    if (filter === "all") return members;
    if (filter === "renewals") {
      return [...members]
        .filter(
          (m) =>
            !hideInactive ||
            (m.status !== "inactive" && m.status !== "not_renewing"),
        )
        .sort((a, b) => b.daysPastExpiry - a.daysPastExpiry);
    }
    if (filter === "inactive") {
      return members
        .filter((m) => m.status === "inactive" || m.status === "not_renewing")
        .sort((a, b) => a.daysPastExpiry - b.daysPastExpiry);
    }
    if (filter === "not_renewing") {
      return members
        .filter((m) => m.status === "not_renewing")
        .sort((a, b) => a.daysPastExpiry - b.daysPastExpiry);
    }
    if (filter === "missing") {
      return members.filter((m) => getMissingDetails(m).missing.length > 0);
    }
    return members
      .filter((m) => m.status === filter)
      .sort((a, b) => b.daysPastExpiry - a.daysPastExpiry);
  }, [members, filter, hideInactive]);

  const searchTerm = search.trim().toLowerCase();

  const filteredMembers = useMemo(() => {
    let list = statusFiltered;

    if (searchTerm) {
      list = statusFiltered
        .filter(
          (m) =>
            m.gymCode.toLowerCase().includes(searchTerm) ||
            fuzzyMatchesName(getDisplayName(m), searchTerm),
        )
        // Relevance sort: exact/prefix name matches float to the top instead
        // of staying wherever the status/renewal sort left them.
        .map((m) => {
          const nameRank = nameMatchRank(getDisplayName(m), searchTerm);
          const codeRank = m.gymCode.toLowerCase().includes(searchTerm) ? 3 : 5;
          return { member: m, rank: Math.min(nameRank, codeRank) };
        })
        .sort((a, b) => a.rank - b.rank)
        .map(({ member }) => member);
      return list;
    }

    if (!sortConfig) return list;

    const { key, dir } = sortConfig;
    const factor = dir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (key === "gymCode") {
        return a.gymCode.localeCompare(b.gymCode, undefined, { numeric: true }) * factor;
      }
      if (key === "name") {
        return getDisplayName(a).localeCompare(getDisplayName(b)) * factor;
      }
      if (key === "endDate") {
        return (new Date(a.endDate) - new Date(b.endDate)) * factor;
      }
      if (key === "daysPastExpiry") {
        return ((a.daysPastExpiry || 0) - (b.daysPastExpiry || 0)) * factor;
      }
      if (key === "amountPaid") {
        return (Number(a.amountPaid || 0) - Number(b.amountPaid || 0)) * factor;
      }
      return 0;
    });
  }, [statusFiltered, searchTerm, sortConfig]);

  function handleSort(key) {
    setSortConfig((current) => {
      if (current?.key === key) {
        if (current.dir === "asc") return { key, dir: "desc" };
        return null; // 3rd click clears custom sort back to default
      }
      return { key, dir: "asc" };
    });
  }

  function renderSortIcon(key) {
    if (sortConfig?.key !== key) {
      return <ArrowUpDown className="w-3 h-3 opacity-40 group-hover/th:opacity-90 transition-opacity" />;
    }
    return sortConfig.dir === "asc" ? (
      <ArrowUp className="w-3 h-3 text-[#F2C230]" />
    ) : (
      <ArrowDown className="w-3 h-3 text-[#F2C230]" />
    );
  }

  async function handleReactivateDeepLink(member) {
    try {
      await api.put(`/members/${member._id}/reactivate`);
      showToast(`${getDisplayName(member)} reactivated`);
      fetchMembers();
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to reactivate member", "error");
    }
  }

  // Same condition used to compact the layout while searching — focused
  // counts too, so things shift out of the way right as the keyboard opens
  // rather than waiting for the first keystroke.
  const isSearchActive = isSearchFocused || searchTerm.length > 0;

  function handleSearchFocus() {
    setIsSearchFocused(true);
    setTimeout(() => {
      searchInputRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 300);
  }

  function handleSearchBlur() {
    setIsSearchFocused(false);
  }

  const statCards = [
    {
      label: "Active",
      value: counts.active,
      icon: Users,
      color: "#C6FF3D",
      filterKey: "active",
    },
    {
      label: "Pending",
      value: counts.pending,
      icon: Clock,
      color: "#F2C230",
      filterKey: "pending",
    },
    {
      label: "Inactive",
      value: counts.inactive,
      sublabel: counts.notRenewing > 0 ? `${counts.notRenewing} not renewing` : null,
      icon: XCircle,
      color: "#EF4444",
      filterKey: "inactive",
    },
  ];

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-[#F5F5F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <AdminHeader
          title="Admin Dashboard"
          subtitle={hasLoadedOnce ? `${members.length} total members` : "Front Desk"}
          onRefresh={handleManualRefresh}
          isRefreshing={isRefreshing}
          lastSyncedAt={lastSyncedAt}
        />

        {error && !loading ? (
          <div className="rounded-2xl border border-white/10 bg-[#151515] p-6">
            <EmptyState
              icon={AlertTriangle}
              title="Could not load members"
              message={error}
              actionLabel="Retry"
              onAction={handleManualRefresh}
            />
          </div>
        ) : (
          <>
            <div className="sticky top-0 z-30 bg-[#0D0D0D]/95 backdrop-blur-sm pt-2 pb-4 mb-4 -mx-4 px-4 sm:-mx-6 sm:px-6 md:static md:mx-0 md:px-0 md:pt-0 md:mb-6">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#666]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search by name, code..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onFocus={handleSearchFocus}
                  onBlur={handleSearchBlur}
                  className="w-full bg-[#151515] border-2 border-[#2A2A2A] rounded-xl pl-12 pr-11 py-3.5 text-base placeholder-[#666] focus:outline-none focus:border-[#F2C230] transition-colors"
                />
                {search && (
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setSearch("");
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-full text-[#666] hover:text-[#F5F5F0] hover:bg-[#2A2A2A] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              {searchTerm && (
                <p className="text-xs text-[#999] mt-2 px-1">
                  {filteredMembers.length} member{filteredMembers.length === 1 ? "" : "s"} found
                </p>
              )}
            </div>

            <div className={`grid grid-cols-3 gap-2 md:gap-4 mb-6 ${isSearchActive ? "hidden md:grid" : ""}`}>
              {statCards.map(({ label, value, sublabel, icon: Icon, color, filterKey }) => {
                const isSelected = filter === filterKey;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => handleSelectFilter(isSelected ? "all" : filterKey)}
                    style={{ borderColor: isSelected ? color : "rgba(255,255,255,0.1)" }}
                    className="text-left bg-[#151515] border-2 rounded-xl p-3 md:p-5 flex flex-col md:flex-row items-start md:items-center gap-1.5 md:gap-4 overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#191919]"
                  >
                    <Icon
                      style={{ color }}
                      className="w-5 h-5 md:w-8 md:h-8 shrink-0"
                      strokeWidth={2}
                    />
                    <div className="min-w-0">
                      <p className="text-xl md:text-2xl font-black">{value}</p>
                      <p className="text-[10px] md:text-xs uppercase tracking-wide text-[#999] truncate">
                        {label}
                      </p>
                      {sublabel && (
                        <p className="hidden md:block text-[10px] text-[#666] mt-0.5 truncate">
                          incl. {sublabel}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className={`flex flex-col md:flex-row md:items-center gap-3 mb-4 ${isSearchActive ? "hidden md:flex" : ""}`}>
              <button
                onClick={() => setShowAddForm(true)}
                className="w-full md:flex-1 flex items-center justify-center gap-2 bg-[#F2C230] text-black font-black uppercase px-5 py-3.5 rounded-xl hover:bg-[#C6FF3D] hover:-translate-y-0.5 transition-all tracking-wide shadow-[0_8px_24px_rgba(242,194,48,0.12)]"
              >
                <Plus className="w-5 h-5" strokeWidth={3} />
                Add Member
              </button>

              {/* The dropdown filter (defaults to "All") only shows up on
                  tablet/desktop, next to Add Member — on phones the stat cards
                  above are enough and the big Add Member button gets full width. */}
              <div className="hidden md:flex md:items-center gap-3">
                <div className="relative">
                  <select
                    value={filter}
                    onChange={(e) => handleSelectFilter(e.target.value)}
                    aria-label="Filter members"
                    className="appearance-none bg-[#151515] text-[#F5F5F0] text-sm font-bold uppercase tracking-wide border border-white/10 rounded-xl px-4 py-3.5 pr-9 cursor-pointer hover:border-white/25 transition-colors focus:outline-none focus:border-[#F2C230]"
                  >
                    {filters.map(({ key, label }) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#999] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                {filter === "renewals" && (
                  <label className="flex items-center gap-2 cursor-pointer select-none whitespace-nowrap">
                    <span className="text-xs text-[#999] uppercase tracking-wide">
                      Hide Inactive
                    </span>
                    <button
                      type="button"
                      onClick={() => setHideInactive(!hideInactive)}
                      className={`relative w-11 h-6 rounded-full transition-colors ${
                        hideInactive ? "bg-[#C6FF3D]" : "bg-[#333]"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                          hideInactive ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </label>
                )}
              </div>
            </div>

            {!loading && (
              <div className="hidden md:flex items-center justify-between text-xs text-[#777] mb-2.5 px-1">
                <span>
                  Showing <span className="text-[#F5F5F0] font-semibold">{filteredMembers.length}</span> of{" "}
                  {members.length} members
                  {filter !== "all" && (
                    <button
                      type="button"
                      onClick={() => handleSelectFilter("all")}
                      className="ml-2 text-[#F2C230] hover:underline font-semibold"
                    >
                      Reset filter
                    </button>
                  )}
                </span>
                <span>Click any row for payment &amp; receipt history</span>
              </div>
            )}

            {showAddForm && (
              <Modal onClose={() => setShowAddForm(false)}>
                <AddMemberForm
                  onMemberAdded={() => {
                    fetchMembers();
                    setShowAddForm(false);
                  }}
                />
              </Modal>
            )}

            {/* Desktop table */}
            <div className="hidden md:block bg-[#151515] border border-white/10 rounded-2xl overflow-hidden shadow-2xl shadow-black/25">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#101010] border-b border-white/10 text-[#999] text-[11px] font-bold uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => handleSort("gymCode")}
                          className="group/th inline-flex items-center gap-1.5 uppercase hover:text-[#F5F5F0] transition-colors"
                        >
                          Code {renderSortIcon("gymCode")}
                        </button>
                      </th>
                      <th className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => handleSort("name")}
                          className="group/th inline-flex items-center gap-1.5 uppercase hover:text-[#F5F5F0] transition-colors"
                        >
                          Name {renderSortIcon("name")}
                        </button>
                      </th>
                      <th className="px-4 py-3.5">Residence</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5">Start Date</th>
                      <th className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => handleSort("endDate")}
                          className="group/th inline-flex items-center gap-1.5 uppercase hover:text-[#F5F5F0] transition-colors"
                        >
                          End Date {renderSortIcon("endDate")}
                        </button>
                      </th>
                      <th className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => handleSort("daysPastExpiry")}
                          className="group/th inline-flex items-center gap-1.5 uppercase hover:text-[#F5F5F0] transition-colors"
                        >
                          Renewal / Days Past {renderSortIcon("daysPastExpiry")}
                        </button>
                      </th>
                      <th className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => handleSort("amountPaid")}
                          className="group/th inline-flex items-center gap-1.5 uppercase hover:text-[#F5F5F0] transition-colors"
                        >
                          Amount Paid {renderSortIcon("amountPaid")}
                        </button>
                      </th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading &&
                      Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
                    {!loading && filteredMembers.length === 0 && (
                      <tr>
                        <td colSpan="9">
                          <EmptyState
                            icon={Users}
                            title="No members found"
                            message={
                              search
                                ? "Try a different search."
                                : filter !== "all"
                                  ? "No members match this filter."
                                  : "Add your first member to get started."
                            }
                            actionLabel={
                              search
                                ? "Clear search"
                                : filter !== "all"
                                  ? "Show all"
                                  : "Add Member"
                            }
                            onAction={
                              search
                                ? () => setSearch("")
                                : filter !== "all"
                                  ? () => handleSelectFilter("all")
                                  : () => setShowAddForm(true)
                            }
                          />
                        </td>
                      </tr>
                    )}
                    {!loading &&
                      filteredMembers.length > 0 &&
                      filteredMembers.map((member) => (
                        <MemberRow
                          key={member._id}
                          member={member}
                          onUpdated={fetchMembers}
                        />
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden space-y-3">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
              ) : filteredMembers.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No members found"
                  message={
                    search
                      ? "Try a different search."
                      : "Add your first member to get started."
                  }
                  actionLabel={search ? "Clear search" : "Add Member"}
                  onAction={search ? () => setSearch("") : () => setShowAddForm(true)}
                />
              ) : (
                filteredMembers.map((member) => (
                  <MemberCard
                    key={member._id}
                    member={member}
                    isOpen={activeMemberId === member._id}
                    onToggle={handleToggleMember}
                    onUpdated={fetchMembers}
                  />
                ))
              )}
            </div>
          </>
        )}
      </div>

      {deepLinkTarget && (
        <MemberHistoryModal
          member={deepLinkTarget}
          onClose={handleCloseDeepLink}
          onOpenMarkPaid={() => {
            setModalMember(deepLinkTarget);
            setModalAction("markPaid");
          }}
          onOpenEdit={() => {
            setModalMember(deepLinkTarget);
            setModalAction("edit");
          }}
          onReactivate={handleReactivateDeepLink}
        />
      )}

      {modalMember && modalAction === "markPaid" && (
        <MarkPaidModal
          member={modalMember}
          onClose={() => {
            setModalMember(null);
            setModalAction(null);
          }}
          onUpdated={fetchMembers}
        />
      )}

      {modalMember && modalAction === "edit" && (
        <EditMemberModal
          member={modalMember}
          onClose={() => {
            setModalMember(null);
            setModalAction(null);
          }}
          onUpdated={fetchMembers}
        />
      )}
    </div>
  );
}

export default AdminDashboard;
