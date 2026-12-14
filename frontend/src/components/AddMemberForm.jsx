import { useState } from 'react';
import { Plus, Loader2, Check, Banknote, QrCode } from 'lucide-react';
import api from '../api/axiosConfig';
import { durationOptions } from '../constants/durationOptions';
import { toFullPhone } from '../utils/formatPhone';
import { toDateInputValue, fromDateInputValue } from '../utils/dateInput';
import { useToast } from '../context/ToastContext';
import PlaceAutocomplete from './PlaceAutocomplete';
import DateField from './DateField';

const inputClass =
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

function AddMemberForm({ onMemberAdded }) {
  const { showToast } = useToast();
  const todayValue = toDateInputValue(new Date());

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    residence: '',
    phone: '',
    amountPaid: '',
    startDate: todayValue,
    durationChoice: '30',
    customDays: '',
    receiptNo: '',
    paymentMode: ''
  });
  const [error, setError] = useState(null);
  const [submitStatus, setSubmitStatus] = useState('idle'); // 'idle' | 'submitting' | 'success'
  const [duplicateMatches, setDuplicateMatches] = useState([]);

  const isCustomDuration = formData.durationChoice === 'custom';
  const durationDays = isCustomDuration
    ? Number(formData.customDays)
    : Number(formData.durationChoice);

  const start = fromDateInputValue(formData.startDate);
  const end =
    start && durationDays > 0
      ? new Date(start.getFullYear(), start.getMonth(), start.getDate() + durationDays)
      : null;

  function handleChange(e) {
    const { name, value } = e.target;
    if (name === 'phone') {
      const digitsOnly = value.replace(/\D/g, '').slice(0, 10);
      setFormData((prev) => ({ ...prev, phone: digitsOnly }));
      return;
    }
    if (name === 'firstName' || name === 'lastName' || name === 'residence') {
      setDuplicateMatches([]);
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  }

  function togglePaymentMode(value) {
    setFormData((prev) => ({
      ...prev,
      paymentMode: prev.paymentMode === value ? '' : value
    }));
  }

  async function handleDuplicateCheck() {
    const trimmedFirstName = formData.firstName.trim();
    const trimmedLastName = formData.lastName.trim();
    const trimmedResidence = formData.residence.trim();
    if (!trimmedFirstName || !trimmedResidence) {
      setDuplicateMatches([]);
      return;
    }
    try {
      const res = await api.get('/members/check-duplicate', {
        params: { firstName: trimmedFirstName, lastName: trimmedLastName, residence: trimmedResidence }
      });
      setDuplicateMatches(res.data.matches || []);
    } catch {
      setDuplicateMatches([]);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitStatus !== 'idle') return;
    setError(null);
    setSubmitStatus('submitting');

    const cleanedPhone = toFullPhone(formData.phone);

    try {
      await api.post('/members', {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        residence: formData.residence,
        phone: cleanedPhone,
        amountPaid: Number(formData.amountPaid),
        startDate: formData.startDate,
        durationDays,
        ...(formData.receiptNo.trim() && { receiptNo: formData.receiptNo.trim() }),
        ...(formData.paymentMode && { paymentMode: formData.paymentMode })
      });

      setSubmitStatus('success');
      showToast(`${formData.firstName} ${formData.lastName}`.trim() + ' added');
      setTimeout(() => {
        setFormData({
          firstName: '',
          lastName: '',
          residence: '',
          phone: '',
          amountPaid: '',
          startDate: toDateInputValue(new Date()),
          durationChoice: '30',
          customDays: '',
          receiptNo: '',
          paymentMode: ''
        });
        setDuplicateMatches([]);
        setSubmitStatus('idle');
        onMemberAdded();
      }, 700);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add member');
      setSubmitStatus('idle');
    }
  }

  const amountNumber = Number(formData.amountPaid);

  return (
    <div className="bg-[#1A1A1A] border border-white/10 rounded-lg overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-4 border-b border-white/10 sm:px-6">
        <div className="w-10 h-10 rounded-lg bg-[#F2C230]/10 border border-[#F2C230]/30 flex items-center justify-center shrink-0">
          <Plus className="w-5 h-5 text-[#F2C230]" strokeWidth={3} />
        </div>
        <div>
          <h2 className="text-lg font-black uppercase leading-tight">Add Member</h2>
          <p className="text-xs text-[#999]">Register a new gym member and initial payment</p>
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
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                onBlur={handleDuplicateCheck}
                required
                className={inputClass}
              />
            </div>
            <div>
              <Label hint="optional">Last name</Label>
              <input
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                onBlur={handleDuplicateCheck}
                className={inputClass}
              />
            </div>
            <div>
              <Label>Residence</Label>
              <PlaceAutocomplete
                name="residence"
                value={formData.residence}
                onChange={(value) => handleChange({ target: { name: 'residence', value } })}
                onBlur={handleDuplicateCheck}
                className={inputClass}
              />
              {duplicateMatches.length > 0 && (
                <p className="text-yellow-400 text-xs mt-1.5 leading-relaxed">
                  ⚠ Already exists: {duplicateMatches.map((m) => `${m.firstName} ${m.lastName}`.trim() + ` (${m.gymCode})`).join(', ')}
                </p>
              )}
            </div>
            <div>
              <Label>Phone</Label>
              <div className="flex">
                <span className="h-11 flex items-center bg-[#111] border border-r-0 border-[#333] rounded-l-lg px-3 text-sm text-[#999]">
                  +91
                </span>
                <input
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  className={`${inputClass} rounded-l-none`}
                />
              </div>
            </div>
          </div>
        </section>

        <section>
          <SectionTitle>Membership period</SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Start date</Label>
              <DateField
                value={formData.startDate}
                onChange={(value) => handleChange({ target: { name: 'startDate', value } })}
                required
                ariaLabel="Start date"
              />
            </div>
            <div>
              <Label>Duration</Label>
              <div className="grid grid-cols-3 gap-1.5">
                {durationOptions.map((opt) => {
                  const val = String(opt.days);
                  const selected = formData.durationChoice === val;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({ ...prev, durationChoice: val }))
                      }
                      className={`h-11 rounded-lg border text-xs font-bold uppercase transition-colors ${
                        selected
                          ? 'border-[#F2C230] bg-[#F2C230]/15 text-[#F2C230]'
                          : 'border-[#333] bg-[#0D0D0D] text-[#999] hover:border-[#555] hover:text-[#F5F5F0]'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>
              {isCustomDuration && (
                <input
                  name="customDays"
                  type="number"
                  min="1"
                  placeholder="Number of days"
                  value={formData.customDays}
                  onChange={handleChange}
                  required
                  className={`${inputClass} mt-2`}
                />
              )}
            </div>
          </div>
        </section>

        <section>
          <SectionTitle>Payment</SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Amount paid</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-[#F2C230] pointer-events-none">
                  ₹
                </span>
                <input
                  name="amountPaid"
                  type="number"
                  min="0"
                  value={formData.amountPaid}
                  onChange={handleChange}
                  placeholder="0"
                  required
                  className={`${inputClass} pl-7 font-bold`}
                />
              </div>
            </div>

            <div>
              <Label hint="optional">Receipt number</Label>
              <input
                name="receiptNo"
                value={formData.receiptNo}
                onChange={handleChange}
                placeholder="—"
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <Label hint="optional">Payment mode</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => togglePaymentMode('cash')}
                  className={`h-11 flex items-center justify-center gap-2 rounded-xl border text-sm font-bold uppercase transition-colors ${
                    formData.paymentMode === 'cash'
                      ? 'border-[#F2C230] bg-[#F2C230]/10 text-[#F2C230]'
                      : 'border-[#333] text-[#999] hover:border-[#555]'
                  }`}
                >
                  <Banknote className="w-4 h-4" />
                  Cash
                </button>
                <button
                  type="button"
                  onClick={() => togglePaymentMode('upi')}
                  className={`h-11 flex items-center justify-center gap-2 rounded-xl border text-sm font-bold uppercase transition-colors ${
                    formData.paymentMode === 'upi'
                      ? 'border-[#F2C230] bg-[#F2C230]/10 text-[#F2C230]'
                      : 'border-[#333] text-[#999] hover:border-[#555]'
                  }`}
                >
                  <QrCode className="w-4 h-4" />
                  UPI
                </button>
              </div>
            </div>
          </div>
        </section>

        <button
          type="submit"
          disabled={submitStatus !== 'idle'}
          className={`min-h-12 font-black uppercase rounded-lg transition-colors flex items-center justify-center gap-2 py-2 ${
            submitStatus === 'success'
              ? 'bg-green-500 text-white'
              : 'bg-[#F2C230] text-black hover:bg-[#C6FF3D]'
          } ${submitStatus === 'submitting' ? 'opacity-70 cursor-not-allowed' : ''}`}
        >
          {submitStatus === 'submitting' && (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Adding...
            </>
          )}
          {submitStatus === 'success' && (
            <>
              <Check className="w-4 h-4" />
              Added!
            </>
          )}
          {submitStatus === 'idle' && (
            <span className="flex flex-col items-center leading-tight">
              <span>
                {amountNumber > 0
                  ? `Add Member · ₹${amountNumber.toLocaleString('en-IN')}`
                  : 'Add Member'}
              </span>
              {start && end && (
                <span className="mt-1 text-xs font-medium normal-case opacity-75">
                  Cycle: {start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} → {end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              )}
            </span>
          )}
        </button>
      </form>
    </div>
  );
}

export default AddMemberForm;
