import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, CheckCircle, ArrowLeft } from 'lucide-react';

/* ── Mock data ───────────────────────────────────────────────────── */
const defaultFormData = {
  name: 'Maria Torres',
  phone: '',
  preferredDate: '',
  preferredTime: '',
  reason: '',
};

/* ── Component ───────────────────────────────────────────────────── */
const ClientCallback = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState(defaultFormData);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-8 text-center max-w-md">
          <span className="w-16 h-16 rounded-2xl bg-emerald-100 flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-emerald-600" />
          </span>
          <h1 className="text-lg font-black text-gray-900 mb-2">Callback Requested</h1>
          <p className="text-sm text-gray-500 mb-6">
            Your callback has been requested. Our team will reach out within 1 business day.
          </p>
          <button
            onClick={() => navigate('/client/dashboard')}
            className="inline-flex items-center gap-2 bg-[#00cfff] text-black text-sm font-black px-5 py-3 rounded-lg hover:bg-[#00b8e6] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-lg">
      <div>
        <h1 className="text-lg font-black text-gray-900">Request a Callback</h1>
        <p className="text-xs text-gray-500">Fill in the form below and our team will call you back.</p>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
          <Phone className="w-4 h-4 text-[#00cfff]" />
          <h2 className="text-sm font-black text-gray-900">Callback Details</h2>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-5 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-gray-500">Your Name</span>
            <input
              type="text"
              value={form.name}
              readOnly
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-500 cursor-not-allowed"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-gray-500">Phone Number</span>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="(555) 000-0000"
              required
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-gray-500">Preferred Date</span>
              <input
                type="date"
                value={form.preferredDate}
                onChange={(e) => setForm((p) => ({ ...p, preferredDate: e.target.value }))}
                required
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-[#00cfff] transition-colors"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-gray-500">Preferred Time</span>
              <select
                value={form.preferredTime}
                onChange={(e) => setForm((p) => ({ ...p, preferredTime: e.target.value }))}
                required
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-[#00cfff] transition-colors"
              >
                <option value="">Select...</option>
                <option value="morning">Morning (9am–12pm)</option>
                <option value="afternoon">Afternoon (12pm–4pm)</option>
                <option value="evening">Evening (4pm–6pm)</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-gray-500">Reason for Call</span>
            <textarea
              value={form.reason}
              onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
              placeholder="Briefly describe what you'd like to discuss..."
              rows={3}
              required
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors resize-none"
            />
          </label>

          <button
            type="submit"
            className="bg-[#00cfff] text-black text-sm font-black px-4 py-3 rounded-lg cursor-pointer hover:bg-[#00b8e6] transition-colors mt-1"
          >
            Request Callback
          </button>
        </form>
      </div>
    </div>
  );
};

export default ClientCallback;
