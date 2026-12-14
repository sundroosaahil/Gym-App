import { useState } from 'react';
import {
  Phone,
  Copy,
  Check,
  MapPin,
  Receipt,
  IndianRupee,
  Pencil,
  RotateCcw,
  Banknote,
  QrCode,
  Calendar,
  AlertCircle
} from 'lucide-react';
import Modal from './Modal';
import StatusBadge from './StatusBadge';
import { formatDate } from '../utils/formatDate';
import { getDisplayName } from '../utils/getDisplayName';
import { getRenewalLabel } from '../utils/renewalLabel';
import { getMissingDetails } from '../utils/getMissingDetails';
import { toLocalPhone } from '../utils/formatPhone';
import { useToast } from '../context/ToastContext';

function MemberHistoryModal({ member, onClose, onOpenMarkPaid, onOpenEdit, onReactivate }) {
  const { showToast } = useToast();
  const [copiedField, setCopiedField] = useState(null);

  const displayName = getDisplayName(member);
  const renewal = getRenewalLabel(member);
  const { color: missingColor, message: missingMessage } = getMissingDetails(member);
  const receipts = [...(member.receipts || [])].reverse();
  const totalLogged = receipts.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const localPhone = toLocalPhone(member.phone);

  async function handleCopy(label, value) {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      showToast(`${label} copied`);
      setTimeout(() => setCopiedField(null), 1500);
    } catch {
      showToast(`Could not copy ${label.toLowerCase()}`, 'error');
    }
  }

  return (
    <Modal onClose={onClose} wide>
      <div className="bg-[#151515] border border-white/10 rounded-lg overflow-hidden">
        {/* Top identity header */}
        <div className="px-5 py-5 border-b border-white/10 bg-[#111] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-black uppercase tracking-tight text-[#F5F5F0] truncate">
                {displayName}
              </h2>
              <button
                type="button"
                onClick={() => handleCopy('Gym code', member.gymCode)}
                title="Copy gym code"
                className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#1A1A1A] px-2 py-0.5 font-mono text-xs text-[#999] hover:border-[#F2C230]/50 hover:text-[#F2C230] transition-colors"
              >
                #{member.gymCode}
                {copiedField === 'Gym code' ? (
                  <Check className="w-3 h-3 text-[#C6FF3D]" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </button>
              <StatusBadge status={member.status} />
            </div>
            <p className={`text-sm font-bold mt-1.5 ${renewal.colorClass}`}>{renewal.text}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {member.renewalIntent === 'not_renewing' ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReactivate(member);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2A2A2A] px-3.5 py-2 text-xs font-bold uppercase text-[#F5F5F0] hover:bg-[#333] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reactivate
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenMarkPaid();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F2C230] px-3.5 py-2 text-xs font-black uppercase text-black hover:bg-[#C6FF3D] transition-colors"
              >
                <IndianRupee className="w-3.5 h-3.5" />
                Mark Paid
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenEdit();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#1A1A1A] px-3 py-2 text-xs font-bold uppercase text-[#ccc] hover:border-[#F2C230]/50 hover:text-white transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {missingMessage && (
            <div
              className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                missingColor === 'red'
                  ? 'border-red-500/30 bg-red-500/10 text-red-300'
                  : 'border-blue-500/30 bg-blue-500/10 text-blue-300'
              }`}
            >
              <span className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {missingMessage}
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEdit();
                }}
                className="font-bold uppercase tracking-wide underline underline-offset-2 shrink-0 hover:opacity-80"
              >
                Fix now
              </button>
            </div>
          )}

          {/* Profile & Current Membership Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-white/10 bg-[#111] p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#666] mb-1">Contact</p>
              {member.phone ? (
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={`tel:+${member.phone}`}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#F5F5F0] hover:text-[#F2C230] transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#F2C230]" />
                    +91 {localPhone}
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopy('Phone', localPhone)}
                    aria-label="Copy phone number"
                    className="text-[#777] hover:text-[#F2C230] transition-colors"
                  >
                    {copiedField === 'Phone' ? <Check className="w-3.5 h-3.5 text-[#C6FF3D]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              ) : (
                <p className="text-sm text-[#666]">No phone added</p>
              )}
              <p className="mt-2 flex items-center gap-1.5 text-xs text-[#999]">
                <MapPin className="w-3.5 h-3.5 shrink-0 text-[#666]" />
                {member.residence || 'No residence listed'}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#111] p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#666] mb-1">Current Cycle</p>
              <p className="flex items-center gap-1.5 text-sm font-semibold text-[#F5F5F0]">
                <Calendar className="w-3.5 h-3.5 text-[#F2C230] shrink-0" />
                {formatDate(member.startDate)}
              </p>
              <p className="mt-1 text-xs text-[#999]">
                Due: <span className="text-[#F5F5F0] font-semibold">{formatDate(member.endDate)}</span>
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#111] p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#666] mb-1">Latest & Lifetime</p>
              <p className="flex items-center gap-1.5 text-sm font-black text-[#C6FF3D]">
                ₹{Number(member.amountPaid || 0).toLocaleString('en-IN')}
                {member.paymentMode === 'cash' && (
                  <span className="inline-flex items-center gap-1 rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#F2C230]">
                    <Banknote className="w-3 h-3" /> Cash
                  </span>
                )}
                {member.paymentMode === 'upi' && (
                  <span className="inline-flex items-center gap-1 rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#F2C230]">
                    <QrCode className="w-3 h-3" /> UPI
                  </span>
                )}
              </p>
              <p className="mt-1 text-xs text-[#999]">
                {receipts.length} logged · ₹{totalLogged.toLocaleString('en-IN')} total
              </p>
            </div>
          </div>

          {/* Receipt & Payment History */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-black uppercase tracking-widest text-[#999] flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#F2C230]" />
                Payment & Receipt History
              </h3>
              <span className="text-xs text-[#666]">
                {receipts.length} {receipts.length === 1 ? 'record' : 'records'}
              </span>
            </div>

            {receipts.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#111] p-5 text-center text-sm text-[#666]">
                No receipt records logged for this member yet.
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-[#111] divide-y divide-white/[0.06] max-h-64 overflow-y-auto">
                {receipts.map((receipt, idx) => (
                  <div
                    key={`${receipt.date || idx}-${receipt.receiptNo || 'none'}-${idx}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-[#F5F5F0]">
                          {receipt.date ? formatDate(receipt.date) : 'Date unknown'}
                        </span>
                        {idx === 0 && (
                          <span className="rounded-full bg-[#C6FF3D]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#C6FF3D]">
                            Latest
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#777] mt-0.5">
                        {receipt.receiptNo ? (
                          <span className="font-mono text-[#bbb]">Receipt #{receipt.receiptNo}</span>
                        ) : (
                          <span className="text-red-400">No receipt number</span>
                        )}
                      </p>
                    </div>
                    <span className="font-black text-[#F2C230] shrink-0">
                      ₹{Number(receipt.amount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default MemberHistoryModal;
