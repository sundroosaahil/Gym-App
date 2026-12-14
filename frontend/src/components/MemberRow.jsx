import { useState, useRef, useEffect, memo } from 'react';
import { createPortal } from 'react-dom';
import {
  Pencil,
  Trash2,
  MessageCircle,
  Loader2,
  IndianRupee,
  UserX,
  MapPin,
  Banknote,
  QrCode,
  MoreVertical,
  Receipt,
  RotateCcw
} from 'lucide-react';
import api from '../api/axiosConfig';
import StatusBadge from './StatusBadge';
import ConfirmDialog from './ConfirmDialog';
import MarkPaidModal from './MarkPaidModal';
import EditMemberModal from './EditMemberModal';
import MemberHistoryModal from './MemberHistoryModal';
import { formatDate } from '../utils/formatDate';
import { buildWhatsAppReminderLink } from '../utils/sendWhatsAppReminder';
import { getRenewalLabel } from '../utils/renewalLabel';
import { useToast } from '../context/ToastContext';
import { getDisplayName } from '../utils/getDisplayName';
import { getMissingDetails } from '../utils/getMissingDetails';

function MemberRow({ member, onUpdated }) {
  const { showToast } = useToast();
  const [showMarkPaid, setShowMarkPaid] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [notRenewingStatus, setNotRenewingStatus] = useState('idle');
  const [reactivating, setReactivating] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });
  const menuBtnRef = useRef(null);
  const menuPopoverRef = useRef(null);

  const receiptsCount = member.receipts ? member.receipts.length : 0;
  const latestReceiptNo =
    receiptsCount > 0 ? member.receipts[receiptsCount - 1].receiptNo : null;

  const { color: missingColor, message: missingMessage } = getMissingDetails(member);
  const missingDotClass = missingColor === 'red' ? 'bg-red-400' : 'bg-blue-400';
  const hasPhone = Boolean(member.phone);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOnOutside(e) {
      if (
        menuBtnRef.current?.contains(e.target) ||
        menuPopoverRef.current?.contains(e.target)
      ) {
        return;
      }
      setMenuOpen(false);
    }
    function closeOnKeyOrScroll(e) {
      if (e.type === 'keydown' && e.key !== 'Escape') return;
      setMenuOpen(false);
    }
    document.addEventListener('mousedown', closeOnOutside);
    window.addEventListener('keydown', closeOnKeyOrScroll);
    window.addEventListener('scroll', closeOnKeyOrScroll, true);
    return () => {
      document.removeEventListener('mousedown', closeOnOutside);
      window.removeEventListener('keydown', closeOnKeyOrScroll);
      window.removeEventListener('scroll', closeOnKeyOrScroll, true);
    };
  }, [menuOpen]);

  function handleToggleMenu(e) {
    e.stopPropagation();
    if (menuOpen) {
      setMenuOpen(false);
      return;
    }
    const rect = menuBtnRef.current?.getBoundingClientRect();
    if (rect) {
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUpward = spaceBelow < 160;
      setMenuPos({
        top: openUpward ? rect.top - 8 : rect.bottom + 6,
        right: window.innerWidth - rect.right,
        openUpward
      });
    }
    setMenuOpen(true);
  }

  function handleRemindClick(e) {
    e.stopPropagation();
    if (member.status === 'active') {
      showToast('This member is active — no reminder needed', 'error');
      return;
    }
    if (!hasPhone) {
      showToast('No phone number added for this member', 'error');
      return;
    }
    window.open(buildWhatsAppReminderLink(member), '_blank', 'noopener,noreferrer');
  }

  async function handleNotRenewing() {
    if (notRenewingStatus !== 'idle') return;
    setMenuOpen(false);
    setNotRenewingStatus('submitting');
    try {
      await api.put(`/members/${member._id}/not-renewing`);
      setNotRenewingStatus('idle');
      showToast(`${getDisplayName(member)} marked not renewing`);
      onUpdated();
    } catch (err) {
      setNotRenewingStatus('idle');
      showToast(err.response?.data?.error || 'Failed to update renewal status', 'error');
    }
  }

  async function handleReactivate() {
    if (reactivating) return;
    setReactivating(true);
    try {
      await api.put(`/members/${member._id}/reactivate`);
      showToast(`${getDisplayName(member)} reactivated`);
      onUpdated();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to reactivate member', 'error');
    } finally {
      setReactivating(false);
    }
  }

  async function handleDelete() {
    try {
      await api.delete(`/members/${member._id}`);
      setShowDeleteConfirm(false);
      showToast(`${getDisplayName(member)} deleted`);
      onUpdated();
    } catch (err) {
      setShowDeleteConfirm(false);
      showToast(err.response?.data?.error || 'Failed to delete member', 'error');
    }
  }

  const renewal = getRenewalLabel(member);

  return (
    <>
      <tr
        onClick={() => setShowHistory(true)}
        className={`group cursor-pointer border-b border-white/[0.06] last:border-b-0 transition-colors hover:bg-white/[0.03] ${
          member.status === 'pending' ? 'bg-orange-500/[0.04]' : ''
        }`}
      >
        <td className="px-4 py-3.5 font-mono text-xs text-[#888] whitespace-nowrap">
          #{member.gymCode}
        </td>
        <td className="px-4 py-3.5 font-semibold text-[#F5F5F0]">
          <span className="flex items-center gap-2">
            <span className="group-hover:text-[#F2C230] transition-colors">
              {getDisplayName(member)}
            </span>
            {missingMessage && (
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${missingDotClass}`}
                title={missingMessage}
                aria-label={missingMessage}
              />
            )}
          </span>
        </td>
        <td className="px-4 py-3.5 text-sm text-[#999]">
          <span className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-[#555]" />
            <span className="truncate max-w-[160px]">{member.residence || '—'}</span>
          </span>
        </td>
        <td className="px-4 py-3.5 whitespace-nowrap">
          <StatusBadge status={member.status} />
        </td>
        <td className="px-4 py-3.5 text-sm text-[#999] whitespace-nowrap">
          {formatDate(member.startDate)}
        </td>
        <td className="px-4 py-3.5 text-sm text-[#999] whitespace-nowrap">
          {formatDate(member.endDate)}
        </td>
        <td className={`px-4 py-3.5 text-sm font-bold whitespace-nowrap ${renewal.colorClass}`}>
          {renewal.text}
        </td>
        <td className="px-4 py-3.5 whitespace-nowrap">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-[#ddd]">
            <span>₹{Number(member.amountPaid || 0).toLocaleString('en-IN')}</span>
            {member.paymentMode === 'cash' && (
              <Banknote className="w-3.5 h-3.5 text-[#F2C230]" aria-label="Paid by cash" />
            )}
            {member.paymentMode === 'upi' && (
              <QrCode className="w-3.5 h-3.5 text-[#F2C230]" aria-label="Paid by UPI" />
            )}
          </div>
          <div className="text-[11px] text-[#666] flex items-center gap-1.5">
            <span>Rcpt: {latestReceiptNo || '—'}</span>
            {receiptsCount > 1 && (
              <span className="rounded bg-white/5 px-1.5 py-px text-[10px] text-[#999]">
                {receiptsCount}x
              </span>
            )}
          </div>
        </td>
        <td
          className="px-4 py-3.5 whitespace-nowrap"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-end gap-1.5">
            {member.renewalIntent === 'not_renewing' ? (
              <button
                type="button"
                onClick={handleReactivate}
                disabled={reactivating}
                className="inline-flex items-center gap-1 rounded-lg bg-[#2A2A2A] px-2.5 py-1.5 text-xs font-bold uppercase text-[#F5F5F0] hover:bg-[#333] transition-colors disabled:opacity-60"
              >
                {reactivating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                Reactivate
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setShowMarkPaid(true)}
                  title="Mark Paid"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F2C230] px-2.5 py-1.5 text-xs font-black uppercase text-black hover:bg-[#C6FF3D] transition-colors"
                >
                  <IndianRupee className="w-3.5 h-3.5" strokeWidth={2.5} />
                  Paid
                </button>
                <button
                  type="button"
                  onClick={handleRemindClick}
                  title={
                    member.status === 'active'
                      ? 'Active member (no reminder needed)'
                      : !hasPhone
                        ? 'No phone number added'
                        : 'Send WhatsApp reminder'
                  }
                  aria-label="Send WhatsApp reminder"
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                    member.status === 'active'
                      ? 'border-white/10 text-[#555] hover:bg-white/5'
                      : !hasPhone
                        ? 'border-red-500/30 text-red-400 hover:bg-red-500/10'
                        : 'border-[#25D366]/40 text-[#25D366] hover:bg-[#25D366]/10'
                  }`}
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setShowEdit(true)}
              title="Edit member"
              aria-label="Edit member"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-[#999] hover:border-[#F2C230]/50 hover:text-[#F5F5F0] hover:bg-white/5 transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>

            <button
              ref={menuBtnRef}
              type="button"
              onClick={handleToggleMenu}
              title="More actions"
              aria-label="More actions"
              aria-expanded={menuOpen}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-[#999] hover:border-white/25 hover:text-[#F5F5F0] hover:bg-white/5 transition-colors"
            >
              {notRenewingStatus === 'submitting' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F2C230]" />
              ) : (
                <MoreVertical className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </td>
      </tr>

      {menuOpen &&
        createPortal(
          <div
            ref={menuPopoverRef}
            style={{
              position: 'fixed',
              top: menuPos.top,
              right: menuPos.right,
              transform: menuPos.openUpward ? 'translateY(-100%)' : 'none'
            }}
            className="z-50 w-48 rounded-xl border border-white/10 bg-[#1A1A1A] shadow-2xl shadow-black/60 overflow-hidden py-1"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setShowHistory(true);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-[#F5F5F0] hover:bg-white/5 text-left transition-colors"
            >
              <Receipt className="w-3.5 h-3.5 text-[#F2C230]" />
              Details & Receipts ({receiptsCount})
            </button>
            {member.renewalIntent !== 'not_renewing' && (
              <button
                type="button"
                onClick={handleNotRenewing}
                disabled={notRenewingStatus !== 'idle'}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-[#ccc] hover:bg-white/5 text-left transition-colors border-t border-white/[0.06]"
              >
                <UserX className="w-3.5 h-3.5 text-[#999]" />
                Mark Not Renewing
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setShowDeleteConfirm(true);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-red-400 hover:bg-red-500/10 text-left transition-colors border-t border-white/[0.06]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Member
            </button>
          </div>,
          document.body
        )}

      {showHistory && (
        <MemberHistoryModal
          member={member}
          onClose={() => setShowHistory(false)}
          onOpenMarkPaid={() => setShowMarkPaid(true)}
          onOpenEdit={() => setShowEdit(true)}
          onReactivate={handleReactivate}
        />
      )}

      {showMarkPaid && (
        <MarkPaidModal
          member={member}
          onClose={() => setShowMarkPaid(false)}
          onUpdated={onUpdated}
        />
      )}

      {showEdit && (
        <EditMemberModal
          member={member}
          onClose={() => setShowEdit(false)}
          onUpdated={onUpdated}
        />
      )}

      {showDeleteConfirm && (
        <ConfirmDialog
          title="Delete Member?"
          message={`This will permanently delete ${getDisplayName(member)} (${member.gymCode}). This cannot be undone.`}
          confirmLabel="Delete"
          danger
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}
    </>
  );
}

export default memo(MemberRow);
