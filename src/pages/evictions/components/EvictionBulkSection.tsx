import { useState } from 'react';

const BULK_OPTIONS = [
  {
    id: 'bulk-3',
    cases: 3,
    total: '$2,400',
    perCase: '$800 per case',
    savings: 'Save $297 vs. individual pricing',
  },
  {
    id: 'bulk-5',
    cases: 5,
    total: '$3,750',
    perCase: '$750 per case',
    savings: 'Save $745 vs. individual pricing',
  },
];

interface BulkFormState {
  full_name: string;
  email: string;
  phone: string;
  units_managed: string;
  evictions_needed: string;
  timeline: string;
}

const EvictionBulkSection = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState<BulkFormState>({
    full_name: '',
    email: '',
    phone: '',
    units_managed: '',
    evictions_needed: '',
    timeline: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);

    const data = new URLSearchParams();
    Object.entries(form).forEach(([k, v]) => data.append(k, v));

    try {
      const res = await fetch('https://readdy.ai/api/form/d7a8rg5fdd9edovmgvo0', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: data.toString(),
      });
      if (res.ok) {
        setSubmitted(true);
      } else {
        setFormError('Something went wrong. Please try again.');
      }
    } catch {
      setFormError('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const closeModal = () => {
    setModalOpen(false);
    setSubmitted(false);
    setFormError(null);
    setForm({ full_name: '', email: '', phone: '', units_managed: '', evictions_needed: '', timeline: '' });
  };

  return (
    <>
      {/* ── BULK SECTION ── */}
      <div className="w-full px-6 lg:px-10 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">For Property Managers</span>
            <h2 className="text-3xl lg:text-4xl font-black text-black mt-2 mb-3">
              Managing Multiple Units? Save Time on Every Case
            </h2>
            <p className="text-black/60 text-sm max-w-2xl mx-auto leading-relaxed">
              Property managers handling multiple evictions can access discounted pricing and priority turnaround.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {BULK_OPTIONS.map((option) => (
              <div
                key={option.id}
                className="bg-white rounded-2xl border-2 border-black/10 p-8 flex flex-col gap-4 relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-[#00cfff]/5 -translate-y-10 translate-x-10 pointer-events-none" />
                <div className="flex items-start justify-between relative z-10">
                  <div>
                    <p className="text-xs font-black tracking-widest text-black/40 uppercase mb-1">
                      {option.cases} Cases
                    </p>
                    <p className="text-4xl font-black text-black leading-none">{option.total}</p>
                    <p className="text-sm text-gray-500 mt-1 font-semibold">{option.perCase}</p>
                  </div>
                  <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-black/5 flex-shrink-0">
                    <i className="ri-building-2-line text-xl text-black"></i>
                  </div>
                </div>
                <div className="h-px bg-gray-100 relative z-10" />
                <div className="flex flex-col gap-2 relative z-10">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <i className="ri-check-line text-black font-black"></i>
                    Priority handling included
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <i className="ri-check-line text-black font-black"></i>
                    24–48 hour turnaround per case
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <i className="ri-check-line text-black font-black"></i>
                    All California court-required forms
                  </div>
                  <div className="flex items-center gap-2 text-sm font-bold text-green-700 mt-1">
                    <i className="ri-arrow-down-line text-green-600"></i>
                    {option.savings}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* CTA block */}
          <div className="bg-black rounded-2xl p-8 lg:p-10 flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="flex flex-col gap-3 text-center lg:text-left">
              <p className="text-white font-black text-xl leading-tight">
                Ready to streamline your eviction process?
              </p>
              <p className="text-white/60 text-sm leading-relaxed max-w-md">
                Get in touch and we'll set up your bulk access with priority handling on every case. Fast turnaround so you can move forward without delays.
              </p>
              <div className="flex flex-wrap gap-4 justify-center lg:justify-start mt-1">
                <div className="flex items-center gap-1.5 text-xs text-white/50">
                  <i className="ri-shield-check-line text-[#00cfff]"></i>
                  LDA #2018007072
                </div>
                <div className="flex items-center gap-1.5 text-xs text-white/50">
                  <i className="ri-time-line text-[#00cfff]"></i>
                  Priority Turnaround
                </div>
                <div className="flex items-center gap-1.5 text-xs text-white/50">
                  <i className="ri-map-pin-line text-[#00cfff]"></i>
                  All of California
                </div>
              </div>
            </div>
            <div className="flex flex-col items-center gap-3 flex-shrink-0">
              <button
                onClick={() => setModalOpen(true)}
                className="bg-[#00cfff] text-black font-black text-sm px-10 py-4 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] hover:scale-[1.02] transition-all"
                style={{ borderRadius: '0' }}
              >
                Request Bulk Access
              </button>
              <p className="text-xs text-white/30">We'll respond within 24 hours</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── MODAL ── */}
      {modalOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/50" onClick={closeModal} />
          <div className="relative bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto z-10">
            <div className="flex items-center justify-between px-7 py-5 border-b border-gray-100">
              <div>
                <p className="text-xs font-black tracking-widest text-[#00cfff] uppercase mb-0.5">For Property Managers</p>
                <h3 className="text-lg font-black text-gray-900">Request Bulk Access</h3>
              </div>
              <button
                onClick={closeModal}
                className="w-8 h-8 flex items-center justify-center cursor-pointer text-gray-400 hover:text-gray-900 transition-colors rounded-full hover:bg-gray-100"
              >
                <i className="ri-close-line text-xl"></i>
              </button>
            </div>

            {submitted ? (
              <div className="px-7 py-12 flex flex-col items-center text-center gap-4">
                <div className="w-16 h-16 flex items-center justify-center rounded-full bg-emerald-100">
                  <i className="ri-check-line text-3xl text-emerald-600"></i>
                </div>
                <h4 className="text-xl font-black text-gray-900">Request Received!</h4>
                <p className="text-sm text-gray-500 leading-relaxed max-w-sm">
                  Thanks — we'll review your request and follow up shortly. Expect to hear from us within 24 hours.
                </p>
                <button
                  onClick={closeModal}
                  className="mt-2 bg-gray-900 text-white font-black text-sm px-8 py-3 rounded-lg whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors"
                >
                  Close
                </button>
              </div>
            ) : (
              <form
                data-readdy-form
                id="bulk-eviction-request-evictions-page"
                onSubmit={handleSubmit}
                className="px-7 py-6 flex flex-col gap-5"
              >
                <p className="text-sm text-gray-500 leading-relaxed">
                  Fill out the form below and we'll set up your bulk access with priority handling on every case.
                </p>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                    Full Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    name="full_name"
                    required
                    value={form.full_name}
                    onChange={handleChange}
                    placeholder="Jane Smith"
                    className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-black transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                    Email <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="email"
                    name="email"
                    required
                    value={form.email}
                    onChange={handleChange}
                    placeholder="jane@propertymanagement.com"
                    className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-black transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                    Phone Number <span className="text-gray-400 font-normal normal-case">(recommended)</span>
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="(555) 000-0000"
                    className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-black transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                    Number of Units Managed
                  </label>
                  <select
                    name="units_managed"
                    value={form.units_managed}
                    onChange={handleChange}
                    className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 focus:outline-none focus:border-black transition-colors cursor-pointer bg-white"
                  >
                    <option value="">Select range</option>
                    <option value="1-10">1–10 units</option>
                    <option value="11-25">11–25 units</option>
                    <option value="26-50">26–50 units</option>
                    <option value="51-100">51–100 units</option>
                    <option value="100+">100+ units</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                    Number of Evictions Needed <span className="text-red-400">*</span>
                  </label>
                  <select
                    name="evictions_needed"
                    required
                    value={form.evictions_needed}
                    onChange={handleChange}
                    className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 focus:outline-none focus:border-black transition-colors cursor-pointer bg-white"
                  >
                    <option value="">Select number</option>
                    <option value="3">3 cases — $2,400 ($800/case)</option>
                    <option value="5">5 cases — $3,750 ($750/case)</option>
                    <option value="6-10">6–10 cases</option>
                    <option value="10+">10+ cases</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                    Timeline <span className="text-red-400">*</span>
                  </label>
                  <select
                    name="timeline"
                    required
                    value={form.timeline}
                    onChange={handleChange}
                    className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 focus:outline-none focus:border-black transition-colors cursor-pointer bg-white"
                  >
                    <option value="">Select timeline</option>
                    <option value="asap">ASAP — I need to move immediately</option>
                    <option value="within_1_week">Within 1 week</option>
                    <option value="within_30_days">Within 30 days</option>
                  </select>
                </div>

                {formError && (
                  <p className="text-xs text-red-500 text-center">{formError}</p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-black text-white font-black text-sm py-4 whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-1"
                  style={{ borderRadius: '0' }}
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Submitting...
                    </>
                  ) : (
                    'Request Access'
                  )}
                </button>

                <p className="text-xs text-gray-400 text-center leading-relaxed">
                  We'll review your request and follow up within 24 hours. No commitment required.
                </p>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default EvictionBulkSection;
