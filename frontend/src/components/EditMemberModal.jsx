import { useState } from 'react';
import { Pencil, Banknote, QrCode, Loader2, Check } from 'lucide-react';
import api from '../api/axiosConfig';
import Modal from './Modal';
import ConfirmDialog from './ConfirmDialog';
import PlaceAutocomplete from './PlaceAutocomplete';
import { toFullPhone, toLocalPhone } from '../utils/formatPhone';
import { getDisplayName } from '../utils/getDisplayName';
import { useToast } from '../context/ToastContext';

const fieldClass =
  'h-11 w-full rounded-lg border border-[#333] bg-[#0D0D0D] px-3 text-sm text-[#F5F5F0] placeholder-[#666] focus:outline-none focus:border-[#F2C230] transition-colors';

function Label({ children, hint }) {
  return (
    <label className="flex items-baseline justify-between text-[11px] font-bold uppercase tracking-wider text-[#999] mb-1.5">
      <span>{children}</span>
      {hint && <span className="normal-case tracking-normal font-normal text-[#666]">{hint}</span>}
    </label>
  );
}

function SectionTitle({ children }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <span className="w-1 h-4 rounded-full bg-[#F2C230]" />
      <h3 className="text-xs font-black uppercase tracking-widest text-[#F5F5F0]">{children}</h3>
    </div>
  );
}

function EditMemberModal({ member, onClose, onUpdated }) {
  const { showToast } = useToast();

  const latestReceiptNo =
    member.receipts && member.receipts.length > 0
      ? member.receipts[member.receipts.length - 1].receiptNo
      : null;

  const [initialSnapshot] = useState(() => ({
    firstName: member.firstName || '',
    lastName: member.lastName || '',
    residence: member.residence || '',
    phone: toLocalPhone(member.phone),
    amountPaid: member.amountPaid ?? '',
    receiptNo: latestReceiptNo || '',
    paymentMode: member.paymentMode || ''
  }));

  const [editData, setEditData] = useState(initialSnapshot);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState('idle'); // 'idle' | 'submitting' | 'success'
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const isDirty =
    editData.firstName !== initialSnapshot.firstName ||
    editData.lastName !== initialSnapshot.lastName ||
    editData.residence !== initialSnapshot.residence ||
    editData.phone !== initialSnapshot.phone ||
    String(editData.amountPaid) !== String(initialSnapshot.amountPaid) ||
    editData.receiptNo !== initialSnapshot.receiptNo ||
    editData.paymentMode !== initialSnapshot.paymentMode;

  function handleRequestClose() {
    if (status !== 'idle') return;
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (status !== 'idle') return;
    setError(null);
    setStatus('submitting');
    try {
      await api.put(`/members/${member._id}`, {
        firstName: editData.firstName,
        lastName: editData.lastName,
        residence: editData.residence,
        phone: toFullPhone(editData.phone),
        amountPaid: Number(editData.amountPaid),
        paymentMode: editData.paymentMode,
        ...(editData.receiptNo.trim() && { receiptNo: editData.receiptNo.trim() })
      });
      setStatus('success');
      const updatedName = `${editData.firstName} ${editData.lastName}`.trim() || getDisplayName(member);
      showToast(`${updatedName} updated`);
      setTimeout(() => {
        onClose();
        onUpdated();
      }, 700);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update member');
      setStatus('idle');
    }
  }

  return (
    <>
      <Modal onClose={handleRequestClose}>
        <div className="bg-[#1A1A1A] border border-white/10 rounded-lg overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-4 border-b border-white/10 sm:px-6">
            <div className="w-10 h-10 rounded-lg bg-[#F2C230]/10 border border-[#F2C230]/30 flex items-center justify-center shrink-0">
              <Pencil className="w-5 h-5 text-[#F2C230]" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-black uppercase leading-tight truncate">
                Edit {getDisplayName(member)}
              </h2>
              <p className="text-sm text-[#999] truncate">
                Code #{member.gymCode} · Correction only (does not add a new renewal)
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-4 sm:p-6">
            {error && (
              <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <section>
              <SectionTitle>Member details</SectionTitle>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>First name</Label>
                  <input
                    value={editData.firstName}
                    onChange={(e) => setEditData({ ...editData, firstName: e.target.value })}
                    required
                    className={fieldClass}
                  />
                </div>
                <div>
                  <Label hint="optional">Last name</Label>
                  <input
                    value={editData.lastName}
                    onChange={(e) => setEditData({ ...editData, lastName: e.target.value })}
                    className={fieldClass}
                  />
                </div>
                <div>
                  <Label>Residence</Label>
                  <PlaceAutocomplete
                    value={editData.residence}
                    onChange={(value) => setEditData({ ...editData, residence: value })}
                    className={fieldClass}
                  />
                </div>
                <div>
                  <Label>Phone</Label>
                  <div className="flex">
                    <span className="h-11 flex items-center bg-[#111] border border-r-0 border-[#333] rounded-l-lg px-3 text-sm text-[#999]">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={editData.phone}
                      onChange={(e) =>
                        setEditData({ ...editData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })
                      }
                      placeholder="9876543210"
                      className={`${fieldClass} rounded-l-none`}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section>
              <SectionTitle>Latest payment correction</SectionTitle>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Amount paid</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-[#F2C230] pointer-events-none">
                      ₹
                    </span>
                    <input
                      type="number"
                      min="0"
                      value={editData.amountPaid}
                      onChange={(e) => setEditData({ ...editData, amountPaid: e.target.value })}
                      required
                      className={`${fieldClass} pl-7 font-bold`}
                    />
                  </div>
                </div>
                <div>
                  <Label hint="optional">Receipt No.</Label>
                  <input
                    value={editData.receiptNo}
                    onChange={(e) => setEditData({ ...editData, receiptNo: e.target.value })}
                    placeholder="—"
                    className={fieldClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label hint="optional">Paid via</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: 'cash', label: 'Cash', Icon: Banknote },
                      { value: 'upi', label: 'UPI', Icon: QrCode }
                    ].map(({ value, label, Icon }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() =>
                          setEditData({ ...editData, paymentMode: editData.paymentMode === value ? '' : value })
                        }
                        className={`h-11 flex items-center justify-center gap-2 rounded-xl border text-sm font-bold uppercase transition-colors ${
                          editData.paymentMode === value
                            ? 'border-[#F2C230] bg-[#F2C230]/10 text-[#F2C230]'
                            : 'border-[#333] text-[#999] hover:border-[#555]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <button
              type="submit"
              disabled={status !== 'idle'}
              className={`min-h-11 text-sm font-black uppercase rounded-lg transition-colors flex items-center justify-center gap-2 ${
                status === 'success'
                  ? 'bg-sky-400 text-black'
                  : 'bg-[#F2C230] text-black hover:bg-[#C6FF3D]'
              } ${status === 'submitting' ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              {status === 'submitting' && (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              )}
              {status === 'success' && (
                <>
                  <Check className="w-4 h-4" />
                  Saved!
                </>
              )}
              {status === 'idle' && 'Save Changes'}
            </button>
          </form>
        </div>
      </Modal>

      {confirmDiscard && (
        <ConfirmDialog
          title="Discard Changes?"
          message={`You have unsaved edits for ${getDisplayName(member)}. Closing now will discard them.`}
          confirmLabel="Discard"
          danger
          onConfirm={() => {
            setConfirmDiscard(false);
            onClose();
          }}
          onCancel={() => setConfirmDiscard(false)}
        />
      )}
    </>
  );
}

export default EditMemberModal;
