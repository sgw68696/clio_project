import { useState } from 'react';

interface BulkRequestModalProps {
  onClose: () => void;
}

const BulkRequestModal = ({ onClose }: BulkRequestModalProps) => {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const form = e.currentTarget;
    const data = new URLSearchParams();
    const formData = new FormData(form);
    formData.forEach((value, key) => {
      data.append(key, value.toString());
    });

    try {
      const res = await fetch('https://readdy.ai/api/form/d7a8rg5fdd9edovmgvo0', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: data.toString(),
      });
      if (res.ok) {
        setSubmitted(true);
      } else {
        setError('Something went wrong. Please try again.');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center px-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto z-10">
        {/* Header */}
        <div className="flex items-center justify-between px-7 py-5 border-b border-gray-100">
          <div>
            <p className="text-xs font-black tracking-widest text-[#00cfff] uppercase mb-0.5">For Property Managers</p>
            <h3 className="text-lg font-black text-gray-900">Request Bulk Access</h3>
          </div>
          <button
            onClick={onClose}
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
              onClick={onClose}
              className="mt-2 bg-gray-900 text-white font-black text-sm px-8 py-3 rounded-lg whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors"
            >
              Close
            </button>
          </div>
        ) : (
          <form
            data-readdy-form
            id="bulk-eviction-request-form"
            onSubmit={handleSubmit}
            className="px-7 py-6 flex flex-col gap-5"
          >
            <p className="text-sm text-gray-500 leading-relaxed">
              Fill out the form below and we'll set up your bulk access with priority handling on every case.
            </p>

            {/* Full Name */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                Full Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                name="full_name"
                required
                placeholder="Jane Smith"
                className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
              />
            </div>

            {/* Email */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                Email <span className="text-red-400">*</span>
              </label>
              <input
                type="email"
                name="email"
                required
                placeholder="jane@propertymanagement.com"
                className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
              />
            </div>

            {/* Phone */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                Phone Number <span className="text-gray-400 font-normal normal-case">(recommended)</span>
              </label>
              <input
                type="tel"
                name="phone"
                placeholder="(555) 000-0000"
                className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
              />
            </div>

            {/* Number of Units */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                Number of Units Managed
              </label>
              <select
                name="units_managed"
                className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 focus:outline-none focus:border-[#00cfff] transition-colors cursor-pointer bg-white"
              >
                <option value="">Select range</option>
                <option value="1-10">1–10 units</option>
                <option value="11-25">11–25 units</option>
                <option value="26-50">26–50 units</option>
                <option value="51-100">51–100 units</option>
                <option value="100+">100+ units</option>
              </select>
            </div>

            {/* Number of Evictions */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                Number of Evictions Needed <span className="text-red-400">*</span>
              </label>
              <select
                name="evictions_needed"
                required
                className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 focus:outline-none focus:border-[#00cfff] transition-colors cursor-pointer bg-white"
              >
                <option value="">Select number</option>
                <option value="3">3 cases — $2,400 ($800/case)</option>
                <option value="5">5 cases — $3,750 ($750/case)</option>
                <option value="6-10">6–10 cases</option>
                <option value="10+">10+ cases</option>
              </select>
            </div>

            {/* Timeline */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                Timeline <span className="text-red-400">*</span>
              </label>
              <select
                name="timeline"
                required
                className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 focus:outline-none focus:border-[#00cfff] transition-colors cursor-pointer bg-white"
              >
                <option value="">Select timeline</option>
                <option value="asap">ASAP — I need to move immediately</option>
                <option value="within_1_week">Within 1 week</option>
                <option value="within_30_days">Within 30 days</option>
              </select>
            </div>

            {error && (
              <p className="text-xs text-red-500 text-center">{error}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#00cfff] text-gray-900 font-black text-sm py-4 rounded-lg whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-1"
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-gray-900 border-t-transparent rounded-full animate-spin"></div>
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
  );
};

export default BulkRequestModal;
