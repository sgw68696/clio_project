import { useState } from 'react';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';

const services = [
  { value: 'Divorce', label: 'Divorce', icon: 'ri-scales-3-line', desc: 'Uncontested or contested' },
  { value: 'Eviction', label: 'Eviction', icon: 'ri-home-4-line', desc: 'Landlord or tenant' },
  { value: 'Small Claims', label: 'Small Claims', icon: 'ri-money-dollar-circle-line', desc: 'Up to $12,500' },
  { value: 'Mediation', label: 'Mediation', icon: 'ri-shake-hands-line', desc: 'Civil disputes' },
  { value: 'Business Formation', label: 'Business Formation', icon: 'ri-building-2-line', desc: 'LLC, Corp, DBA' },
  { value: 'Not Sure', label: 'Not Sure Yet', icon: 'ri-question-line', desc: 'We\'ll help you figure it out' },
];

const urgencyOptions = [
  { value: 'ASAP', label: 'ASAP — I needed this yesterday' },
  { value: 'This Week', label: 'This week' },
  { value: 'This Month', label: 'Within the month' },
  { value: 'Just Exploring', label: 'Just exploring options' },
];

const trustPoints = [
  { icon: 'ri-time-line', label: 'We respond within a few hours', sub: 'Not days. Hours.' },
  { icon: 'ri-shield-check-line', label: 'Licensed LDA #2018007072', sub: 'Los Angeles County registered' },
  { icon: 'ri-translate-2', label: 'Bilingual support', sub: 'English & Español' },
  { icon: 'ri-lock-line', label: 'Your info stays private', sub: 'We never sell or share your data' },
];

const ContactPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    service: '',
    urgency: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [charCount, setCharCount] = useState(0);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    if (name === 'message') {
      if (value.length > 500) return;
      setCharCount(value.length);
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleServiceSelect = (value: string) => {
    setFormData((prev) => ({ ...prev, service: value }));
  };

  const handleUrgencySelect = (value: string) => {
    setFormData((prev) => ({ ...prev, urgency: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (formData.message.length > 500) return;
    setSubmitting(true);
    try {
      const body = new URLSearchParams();
      Object.entries(formData).forEach(([key, val]) => body.append(key, val));
      await fetch('https://readdy.ai/api/form/d77ik8sggtbbtt19rkm0', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });
      setSubmitted(true);
    } catch {
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      {/* Hero — full black */}
      <div className="w-full bg-black pt-[88px]" data-navbar-white>
        <div className="max-w-5xl mx-auto px-6 lg:px-10 py-20 flex flex-col items-center text-center gap-6">
          <div className="inline-block bg-[#00cfff] text-black text-xs font-black tracking-widest uppercase px-4 py-2">
            We Respond Fast. Like, Actually Fast.
          </div>
          <h1 className="text-5xl lg:text-7xl font-black text-white leading-none tracking-tight">
            TELL US WHAT<br />
            <span className="text-[#00cfff]">YOU NEED.</span>
          </h1>
          <p className="text-gray-400 text-lg max-w-2xl leading-relaxed">
            No phone tag. No "we'll get back to you in 3–5 business days." Fill out the form below and we'll respond within hours — in English or Español.
          </p>
        </div>

        {/* Trust bar */}
        <div className="w-full border-t border-white/10">
          <div className="max-w-5xl mx-auto px-6 lg:px-10 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
            {trustPoints.map((t) => (
              <div key={t.label} className="flex items-center gap-3">
                <div className="w-9 h-9 flex items-center justify-center bg-[#00cfff] flex-shrink-0">
                  <i className={`${t.icon} text-black text-base`}></i>
                </div>
                <div>
                  <p className="text-white text-xs font-black leading-tight">{t.label}</p>
                  <p className="text-gray-500 text-xs mt-0.5">{t.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-6 lg:px-10 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">

          {/* Left — contact info */}
          <div className="lg:col-span-2 flex flex-col gap-8">

            {/* Direct contact */}
            <div className="flex flex-col gap-4">
              <div className="border-b-4 border-black pb-3">
                <h2 className="text-xl font-black text-black uppercase tracking-tight">Reach Us Directly</h2>
                <p className="text-gray-500 text-sm mt-1">Prefer to skip the form? We get it.</p>
              </div>

              <a
                href="mailto:info@thelegaldocumentgenie.com"
                className="flex items-start gap-4 p-5 border-2 border-black hover:bg-black group transition-colors cursor-pointer"
              >
                <div className="w-10 h-10 flex items-center justify-center bg-black group-hover:bg-[#00cfff] flex-shrink-0 transition-colors">
                  <i className="ri-mail-line text-[#00cfff] group-hover:text-black text-lg transition-colors"></i>
                </div>
                <div>
                  <p className="text-xs font-black text-gray-500 group-hover:text-gray-400 uppercase tracking-wider transition-colors">Email</p>
                  <p className="text-sm font-black text-black group-hover:text-white mt-0.5 transition-colors">info@thelegaldocumentgenie.com</p>
                  <p className="text-xs text-gray-400 mt-0.5">Response within a few hours</p>
                </div>
              </a>

              <div className="flex items-start gap-4 p-5 border-2 border-black/10">
                <div className="w-10 h-10 flex items-center justify-center bg-black flex-shrink-0">
                  <i className="ri-map-pin-line text-[#00cfff] text-lg"></i>
                </div>
                <div>
                  <p className="text-xs font-black text-gray-500 uppercase tracking-wider">Service Area</p>
                  <p className="text-sm font-black text-black mt-0.5">All of California</p>
                  <p className="text-xs text-gray-400 mt-0.5">100% remote — no office visit needed</p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-5 border-2 border-black/10">
                <div className="w-10 h-10 flex items-center justify-center bg-black flex-shrink-0">
                  <i className="ri-time-line text-[#00cfff] text-lg"></i>
                </div>
                <div>
                  <p className="text-xs font-black text-gray-500 uppercase tracking-wider">Availability</p>
                  <p className="text-sm font-black text-black mt-0.5">24/7 Online Store</p>
                  <p className="text-xs text-gray-400 mt-0.5">Order any time — no appointment needed</p>
                </div>
              </div>
            </div>

            {/* Social */}
            <div className="flex flex-col gap-4">
              <div className="border-b-4 border-black pb-3">
                <h2 className="text-xl font-black text-black uppercase tracking-tight">Follow Us</h2>
              </div>
              <div className="flex items-center gap-3">
                <a href="https://www.instagram.com/legaldocgenie" target="_blank" rel="noopener noreferrer"
                  className="w-11 h-11 flex items-center justify-center border-2 border-black hover:bg-black group transition-colors cursor-pointer">
                  <i className="ri-instagram-line text-black group-hover:text-[#00cfff] text-lg transition-colors"></i>
                </a>
                <a href="https://www.tiktok.com/@legaldocgenie" target="_blank" rel="noopener noreferrer"
                  className="w-11 h-11 flex items-center justify-center border-2 border-black hover:bg-black group transition-colors cursor-pointer">
                  <i className="ri-tiktok-line text-black group-hover:text-[#00cfff] text-lg transition-colors"></i>
                </a>
                <a href="https://www.facebook.com/legaldocgenie" target="_blank" rel="noopener noreferrer"
                  className="w-11 h-11 flex items-center justify-center border-2 border-black hover:bg-black group transition-colors cursor-pointer">
                  <i className="ri-facebook-line text-black group-hover:text-[#00cfff] text-lg transition-colors"></i>
                </a>
              </div>
            </div>

            {/* Skip the form CTA */}
            <div className="bg-black p-6 flex flex-col gap-4">
              <p className="text-[#00cfff] text-xs font-black tracking-widest uppercase">Ready Right Now?</p>
              <p className="text-white font-black text-lg leading-tight">
                Skip the form.<br />Go straight to the store.
              </p>
              <p className="text-gray-400 text-sm leading-relaxed">
                Browse our flat-fee packages and order online in minutes. No appointment. No waiting.
              </p>
              <a
                href="https://puzzfn-jt.myshopify.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#00cfff] text-black font-black px-6 py-3 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors text-sm uppercase tracking-wider text-center"
              >
                Visit Our Store &rarr;
              </a>
            </div>
          </div>

          {/* Right — intake form */}
          <div className="lg:col-span-3">
            {submitted ? (
              <div className="border-2 border-black p-12 flex flex-col items-center text-center gap-6">
                <div className="w-16 h-16 flex items-center justify-center bg-[#00cfff]">
                  <i className="ri-check-line text-3xl text-black"></i>
                </div>
                <div>
                  <p className="text-[#00cfff] text-xs font-black tracking-widest uppercase mb-2">Message Received</p>
                  <h3 className="text-3xl font-black text-black">We Got It.</h3>
                </div>
                <p className="text-gray-500 text-base max-w-sm leading-relaxed">
                  We'll be in touch within a few hours. In the meantime, feel free to browse our services and pricing.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 mt-2">
                  <a
                    href="https://puzzfn-jt.myshopify.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-black text-white font-black px-8 py-3 whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors text-sm uppercase tracking-wider"
                  >
                    Browse Our Store
                  </a>
                  <a
                    href="/services"
                    className="bg-[#00cfff] text-black font-black px-8 py-3 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors text-sm uppercase tracking-wider"
                  >
                    View All Services
                  </a>
                </div>
              </div>
            ) : (
              <form data-readdy-form onSubmit={handleSubmit} className="flex flex-col gap-0 border-2 border-black">

                {/* Form header */}
                <div className="bg-black px-8 py-6">
                  <p className="text-[#00cfff] text-xs font-black tracking-widest uppercase mb-1">Intake Form</p>
                  <h2 className="text-2xl font-black text-white">Let's Get You Started.</h2>
                  <p className="text-gray-400 text-sm mt-1">Takes 2 minutes. We'll handle the rest.</p>
                </div>

                <div className="p-8 flex flex-col gap-8">

                  {/* Step 1 — Name & Contact */}
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3 pb-3 border-b-2 border-black">
                      <div className="w-7 h-7 flex items-center justify-center bg-black flex-shrink-0">
                        <span className="text-[#00cfff] text-xs font-black">01</span>
                      </div>
                      <h3 className="text-sm font-black text-black uppercase tracking-wider">Who Are You?</h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="name" className="text-xs font-black text-black uppercase tracking-wider">
                          Full Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          id="name"
                          type="text"
                          name="name"
                          value={formData.name}
                          onChange={handleChange}
                          required
                          placeholder="Jane Smith"
                          className="border-2 border-black/20 focus:border-black px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none transition-colors font-medium"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="phone" className="text-xs font-black text-black uppercase tracking-wider">
                          Phone Number
                        </label>
                        <input
                          id="phone"
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleChange}
                          placeholder="(555) 000-0000"
                          className="border-2 border-black/20 focus:border-black px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none transition-colors font-medium"
                        />
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="email" className="text-xs font-black text-black uppercase tracking-wider">
                        Email Address <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="email"
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        placeholder="jane@example.com"
                        className="border-2 border-black/20 focus:border-black px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none transition-colors font-medium"
                      />
                    </div>
                  </div>

                  {/* Step 2 — Service */}
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3 pb-3 border-b-2 border-black">
                      <div className="w-7 h-7 flex items-center justify-center bg-black flex-shrink-0">
                        <span className="text-[#00cfff] text-xs font-black">02</span>
                      </div>
                      <h3 className="text-sm font-black text-black uppercase tracking-wider">What Do You Need?</h3>
                    </div>
                    <input type="hidden" name="service" value={formData.service} />
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {services.map((s) => (
                        <button
                          key={s.value}
                          type="button"
                          onClick={() => handleServiceSelect(s.value)}
                          className={`flex flex-col items-start gap-2 p-4 border-2 cursor-pointer transition-all text-left ${
                            formData.service === s.value
                              ? 'border-black bg-black text-white'
                              : 'border-black/20 hover:border-black bg-white text-black'
                          }`}
                        >
                          <div className={`w-8 h-8 flex items-center justify-center flex-shrink-0 ${
                            formData.service === s.value ? 'bg-[#00cfff]' : 'bg-black/10'
                          }`}>
                            <i className={`${s.icon} text-sm ${formData.service === s.value ? 'text-black' : 'text-black'}`}></i>
                          </div>
                          <div>
                            <p className="text-xs font-black leading-tight">{s.label}</p>
                            <p className={`text-xs mt-0.5 ${formData.service === s.value ? 'text-gray-300' : 'text-gray-400'}`}>{s.desc}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Step 3 — Urgency */}
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3 pb-3 border-b-2 border-black">
                      <div className="w-7 h-7 flex items-center justify-center bg-black flex-shrink-0">
                        <span className="text-[#00cfff] text-xs font-black">03</span>
                      </div>
                      <h3 className="text-sm font-black text-black uppercase tracking-wider">How Urgent Is This?</h3>
                    </div>
                    <input type="hidden" name="urgency" value={formData.urgency} />
                    <div className="flex flex-col gap-2">
                      {urgencyOptions.map((u) => (
                        <button
                          key={u.value}
                          type="button"
                          onClick={() => handleUrgencySelect(u.value)}
                          className={`flex items-center gap-3 px-5 py-3 border-2 cursor-pointer transition-all text-left ${
                            formData.urgency === u.value
                              ? 'border-black bg-black text-white'
                              : 'border-black/20 hover:border-black bg-white text-black'
                          }`}
                        >
                          <div className={`w-4 h-4 flex items-center justify-center border-2 flex-shrink-0 ${
                            formData.urgency === u.value ? 'border-[#00cfff] bg-[#00cfff]' : 'border-black/30'
                          }`}>
                            {formData.urgency === u.value && (
                              <i className="ri-check-line text-black text-xs"></i>
                            )}
                          </div>
                          <span className="text-sm font-bold">{u.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Step 4 — Message */}
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3 pb-3 border-b-2 border-black">
                      <div className="w-7 h-7 flex items-center justify-center bg-black flex-shrink-0">
                        <span className="text-[#00cfff] text-xs font-black">04</span>
                      </div>
                      <h3 className="text-sm font-black text-black uppercase tracking-wider">Tell Us More</h3>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <label htmlFor="message" className="text-xs font-black text-black uppercase tracking-wider">
                          Your Situation <span className="text-red-500">*</span>
                        </label>
                        <span className={`text-xs font-bold ${charCount > 450 ? 'text-red-500' : 'text-gray-400'}`}>
                          {charCount}/500
                        </span>
                      </div>
                      <textarea
                        id="message"
                        name="message"
                        value={formData.message}
                        onChange={handleChange}
                        required
                        rows={5}
                        maxLength={500}
                        placeholder="Give us the short version — what's going on and what do you need? The more specific, the faster we can help."
                        className="border-2 border-black/20 focus:border-black px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none transition-colors resize-none font-medium"
                      />
                    </div>
                  </div>

                  {/* Submit */}
                  <div className="flex flex-col gap-4 pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full bg-black text-white font-black py-5 whitespace-nowrap cursor-pointer hover:bg-gray-900 transition-colors text-sm uppercase tracking-widest disabled:opacity-60 flex items-center justify-center gap-3"
                    >
                      {submitting ? (
                        <><i className="ri-loader-4-line animate-spin text-lg"></i> Sending...</>
                      ) : (
                        <>Send My Intake Form <i className="ri-arrow-right-line text-[#00cfff] text-lg"></i></>
                      )}
                    </button>
                    <p className="text-xs text-gray-400 text-center leading-relaxed">
                      By submitting, you agree to our{' '}
                      <a href="/privacy-policy" className="underline hover:text-black cursor-pointer font-bold">Privacy Policy</a>.
                      {' '}We never sell or share your information. Ever.
                    </p>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      {/* Bottom CTA — Hormozi close */}
      <div className="w-full bg-black px-6 lg:px-10 py-16">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-8">
          <div className="flex flex-col gap-3">
            <p className="text-[#00cfff] text-xs font-black tracking-widest uppercase">Don't Wait</p>
            <h2 className="text-3xl lg:text-4xl font-black text-white leading-tight">
              The Paperwork Doesn't<br />Go Away On Its Own.
            </h2>
            <p className="text-gray-400 text-base max-w-lg leading-relaxed">
              Every day you wait is another day the problem sits unresolved. We can have your documents ready in 48 hours. The only question is when you want to start.
            </p>
          </div>
          <div className="flex flex-col gap-3 flex-shrink-0">
            <a
              href="https://puzzfn-jt.myshopify.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#00cfff] text-black font-black px-10 py-4 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors text-sm uppercase tracking-wider text-center"
            >
              Get Started — Flat Fee
            </a>
            <a
              href="/services"
              className="bg-transparent text-white font-black px-10 py-4 whitespace-nowrap cursor-pointer hover:bg-white/10 transition-colors text-sm uppercase tracking-wider border-2 border-white/30 text-center"
            >
              View All Services
            </a>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default ContactPage;
