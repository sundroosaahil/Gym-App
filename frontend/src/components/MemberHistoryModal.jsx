import { useState } from 'react';
import {
  Copy,
  Check,
  Receipt,
  IndianRupee,
  Pencil,
  RotateCcw,
  Banknote,
  QrCode
} from 'lucide-react';
import Modal from './Modal';
import StatusBadge from './StatusBadge';
import { formatDate } from '../utils/formatDate';
import { getDisplayName } from '../utils/getDisplayName';
import { getRenewalLabel } from '../utils/renewalLabel';
import { useToast } from '../context/ToastContext';

function MemberHistoryModal({ member, onClose, onOpenMarkPaid, onOpenEdit, onReactivate }) {
  const { showToast } = useToast();
  const [copiedField, setCopiedField] = useState(null);

  const displayName = getDisplayName(member);
  const renewal = getRenewalLabel(member);
  const receipts = [...(member.receipts || [])].reverse();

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

        <div className="p-5">
          {/* Payment & Receipt History Thread */}
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-black uppercase tracking-widest text-[#999] flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[#F2C230]" />
              Payment & Receipt History
            </h3>
            <span className="text-xs text-[#666]">
              {receipts.length} {receipts.length === 1 ? 'record' : 'records'}
            </span>
          </div>

          {receipts.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#111] p-6 text-center text-sm text-[#666]">
              No receipt records logged for this member yet.
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto pr-1">
              <div className="relative pl-6 space-y-4">
                <span
                  aria-hidden="true"
                  className="absolute left-[7px] top-2 bottom-2 w-px bg-white/10"
                />
                {receipts.map((receipt, idx) => {
                  const isLatest = idx === 0;
                  return (
                    <div
                      key={`${receipt.date || idx}-${receipt.receiptNo || 'none'}-${idx}`}
                      className="relative"
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute -left-6 top-1.5 h-3.5 w-3.5 rounded-full border-2 ${
                          isLatest
                            ? 'border-[#F2C230] bg-[#F2C230]/25'
                            : 'border-[#444] bg-[#151515]'
                        }`}
                      />
                      <div className="rounded-xl border border-white/10 bg-[#111] px-4 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xs font-bold uppercase tracking-wide text-[#999]">
                              {receipt.date ? formatDate(receipt.date) : 'Date unknown'}
                            </span>
                            {isLatest && (
                              <span className="rounded-full bg-[#C6FF3D]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#C6FF3D]">
                                Latest
                              </span>
                            )}
                          </div>
                          <span className="text-base font-black text-[#F2C230] shrink-0">
                            ₹{Number(receipt.amount || 0).toLocaleString('en-IN')}
                          </span>
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#888]">
                          {receipt.receiptNo ? (
                            <span className="font-mono text-[#ccc]">
                              Receipt #{receipt.receiptNo}
                            </span>
                          ) : (
                            <span className="text-[#666]">No receipt number</span>
                          )}
                          {receipt.paymentMode === 'cash' && (
                            <span className="inline-flex items-center gap-1 rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#F2C230]">
                              <Banknote className="w-3 h-3" /> Cash
                            </span>
                          )}
                          {receipt.paymentMode === 'upi' && (
                            <span className="inline-flex items-center gap-1 rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#F2C230]">
                              <QrCode className="w-3 h-3" /> UPI
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

export default MemberHistoryModal;
