import { useState, memo } from 'react';
import {
  Pencil,
  Trash2,
  MessageCircle,
  Loader2,
  Check,
  UserX,
  MapPin,
  Banknote,
  QrCode,
  Receipt,
  Hash,
  CalendarClock
} from 'lucide-react';
import api from '../api/axiosConfig';
import StatusBadge from './StatusBadge';
import ConfirmDialog from './ConfirmDialog';
import { useInView } from '../hooks/useInView';
import { formatDate } from '../utils/formatDate';
import { buildWhatsAppReminderLink } from '../utils/sendWhatsAppReminder';
import { getRenewalLabel } from '../utils/renewalLabel';
import { useToast } from '../context/ToastContext';
import { getDisplayName } from '../utils/getDisplayName';
import { getMissingDetails } from '../utils/getMissingDetails';
import MarkPaidModal from './MarkPaidModal';
import EditMemberModal from './EditMemberModal';
import MemberHistoryModal from './MemberHistoryModal';

function MemberCard({ member, isOpen, onToggle, onUpdated }) {
  const [ref, inView] = useInView();
  const { showToast } = useToast();
  const [showMarkPaid, setShowMarkPaid] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [notRenewingStatus, setNotRenewingStatus] = useState('idle'); // 'idle' | 'submitting' | 'success'
  const [remindMessage, setRemindMessage] = useState(null);

  const receiptsCount = member.receipts ? member.receipts.length : 0;
  const latestReceiptNo =
    receiptsCount > 0 ? member.receipts[receiptsCount - 1].receiptNo : null;

  const { color: missingColor, message: missingMessage } = getMissingDetails(member);
  const missingDotClass = missingColor === 'red' ? 'bg-red-400' : 'bg-blue-400';
  const missingTextClass = missingColor === 'red' ? 'text-red-400' : 'text-blue-400';

  const hasPhone = Boolean(member.phone);

  function handleRemindClick() {
    if (member.status === 'active') {
      showRemindMessage('This member is active no reminder needed.');
      return;
    }
    if (!hasPhone) {
      showRemindMessage('No phone number added for this member.');
      return;
    }
    window.open(buildWhatsAppReminderLink(member), '_blank', 'noopener,noreferrer');
  }

  function showRemindMessage(msg) {
    setRemindMessage(msg);
    setTimeout(() => setRemindMessage(null), 2500);
  }

  async function handleNotRenewing() {
    if (notRenewingStatus !== 'idle') return;
    setNotRenewingStatus('submitting');
    try {
      await api.put(`/members/${member._id}/not-renewing`);
      setNotRenewingStatus('success');
      setTimeout(() => {
        setNotRenewingStatus('idle');
        onUpdated();
      }, 700);
    } catch (err) {
      setNotRenewingStatus('idle');
      showToast(err.response?.data?.error || 'Failed to update renewal status', 'error');
    }
  }

  async function handleReactivate() {
    try {
      await api.put(`/members/${member._id}/reactivate`);
      showToast(`${getDisplayName(member)} reactivated`);
      onUpdated();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to reactivate member', 'error');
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

  return (
    <div
      ref={ref}
      className={`bg-[#151515] border rounded-xl p-4 ${inView ? 'member-card-pop-in' : ''} ${
        member.status === 'pending' ? 'border-orange-500/50' : 'border-white/10'
      }`}
    >
      {/* Collapsed view — always visible, tap to expand */}
      <div onClick={() => onToggle(member._id, getDisplayName(member))} className="cursor-pointer">
        <div className="flex justify-between items-start gap-3 mb-2.5">
          <p className="font-semibold text-[#F5F5F0] flex items-center gap-1.5 min-w-0">
            <span className="truncate">{getDisplayName(member)}</span>
            {missingMessage && (
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${missingDotClass}`}
                title={missingMessage}
                aria-label={missingMessage}
              />
            )}
          </p>
          <StatusBadge status={member.status} />
        </div>

        <div className="space-y-1.5">
          <p className="flex items-center gap-2 text-xs text-[#999] font-mono">
            <Hash className="w-3.5 h-3.5 shrink-0 text-[#666]" />
            <span>{member.gymCode}</span>
          </p>
          <p className="flex items-center gap-2 text-sm text-[#999]">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-[#666]" />
            <span className="truncate">{member.residence || 'No residence'}</span>
          </p>
          <p className={`flex items-center gap-2 text-sm font-bold ${getRenewalLabel(member).colorClass}`}>
            <CalendarClock className="w-3.5 h-3.5 shrink-0 opacity-80" />
            <span>{getRenewalLabel(member).text}</span>
          </p>
        </div>
      </div>

      {/* Expanded view — extra details + actions, only rendered when opened */}
      {isOpen && (
        <div onClick={(e) => e.stopPropagation()}>
          <div className="text-sm text-[#999] space-y-1.5 mt-3 mb-4 pt-3 border-t border-white/10">
            {missingMessage && (
              <p className={`text-xs ${missingTextClass}`}>{missingMessage}</p>
            )}
            <p>Start Date: {formatDate(member.startDate)}</p>
            <p>End Date: {formatDate(member.endDate)}</p>
            <p className="flex items-center gap-1.5">
              Amount Paid: ₹{Number(member.amountPaid || 0).toLocaleString('en-IN')}
              {member.paymentMode === 'cash' && (
                <Banknote className="w-3.5 h-3.5 text-[#F2C230]" aria-label="Paid by cash" />
              )}
              {member.paymentMode === 'upi' && (
                <QrCode className="w-3.5 h-3.5 text-[#F2C230]" aria-label="Paid by UPI" />
              )}
            </p>
            <div className="flex items-center justify-between gap-2">
              <span>Receipt No: {latestReceiptNo || '—'}</span>
              <button
                type="button"
                onClick={() => setShowHistory(true)}
                className="inline-flex items-center gap-1 text-xs font-bold uppercase text-[#F2C230] hover:text-[#C6FF3D] transition-colors"
              >
                <Receipt className="w-3.5 h-3.5" />
                History ({receiptsCount})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mb-2">
            {member.renewalIntent === 'not_renewing' ? (
              <button
                onClick={handleReactivate}
                className="col-span-2 bg-[#2A2A2A] text-[#F5F5F0] text-sm font-bold uppercase py-3 rounded hover:bg-[#333] active:scale-95 transition-all"
              >
                Reactivate
              </button>
            ) : (
              <>
                <button
                  onClick={handleRemindClick}
                  className={`col-span-2 flex items-center justify-center gap-2 text-sm font-bold uppercase py-3 rounded border transition-colors ${
                    member.status === 'active'
                      ? 'border-[#333] text-[#555] hover:bg-[#2A2A2A]/50'
                      : !hasPhone
                        ? 'border-red-500/40 text-red-400 hover:bg-red-500/10'
                        : 'border-[#25D366]/40 text-[#25D366] hover:bg-[#25D366]/10'
                  }`}
                >
                  <MessageCircle className="w-4 h-4" />
                  Remind
                </button>
                <button
                  onClick={() => setShowMarkPaid(true)}
                  className="bg-[#F2C230] text-black text-sm font-bold uppercase py-3 rounded hover:bg-[#C6FF3D] transition-colors"
                >
                  Mark Paid
                </button>
                <button
                  onClick={handleNotRenewing}
                  disabled={notRenewingStatus !== 'idle'}
                  className={`text-sm font-bold uppercase py-3 rounded flex items-center justify-center gap-2 transition-all active:scale-95 ${
                    notRenewingStatus === 'success'
                      ? 'bg-gray-500/30 border border-gray-400 text-gray-200'
                      : 'bg-transparent border border-gray-500/40 text-gray-400 hover:bg-gray-500/10'
                  } ${notRenewingStatus === 'submitting' ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                  {notRenewingStatus === 'submitting' && (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Marking...
                    </>
                  )}
                  {notRenewingStatus === 'success' && (
                    <>
                      <Check className="w-4 h-4" />
                      Done
                    </>
                  )}
                  {notRenewingStatus === 'idle' && (
                    <>
                      <UserX className="w-4 h-4" />
                      Not Renewing
                    </>
                  )}
                </button>
                <button
                  onClick={() => setShowEdit(true)}
                  className="bg-[#2A2A2A] text-[#F5F5F0] flex items-center justify-center gap-2 text-sm font-bold uppercase py-3 rounded hover:bg-[#333] transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                  Edit
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="bg-transparent border border-red-500/40 text-red-400 flex items-center justify-center gap-2 text-sm font-bold uppercase py-3 rounded hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </>
            )}
          </div>

          {remindMessage && (
            <p className="text-xs text-[#999] mb-2">{remindMessage}</p>
          )}
        </div>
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
    </div>
  );
}

export default memo(MemberCard);
