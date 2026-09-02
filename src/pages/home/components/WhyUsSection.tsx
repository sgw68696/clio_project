const badges = [
  { icon: 'ri-shield-check-line', label: 'Licensed & Bonded', sub: 'LDA # 2018007072' },
  { icon: 'ri-money-dollar-circle-line', label: 'Flat Fee Pricing', sub: 'No hourly billing surprises' },
  { icon: 'ri-time-line', label: '24/7 Available', sub: 'We work around your schedule' },
];

const WhyUsSection = () => {
  return (
    <section className="w-full bg-[#f0fbff] py-24 px-6 lg:px-10">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-16">
        {/* Image */}
        <div className="flex-1 w-full max-w-md lg:max-w-none order-2 lg:order-1">
          <div className="relative w-full">
            <div className="absolute -top-4 -left-4 w-full h-full rounded-2xl bg-[#00cfff]/20 border-2 border-[#00cfff]/30"></div>
            <div className="relative w-full h-80 lg:h-[420px] rounded-2xl overflow-hidden bg-white border-2 border-[#c8f0fc]">
              <img
                src="https://images.squarespace-cdn.com/content/v1/66831174ab4e9136c1c7a369/79b9e2af-46dd-4476-a25f-f0bc30e6bb90/Artboard+5.png"
                alt="Why Choose The Legal Document Genie"
                className="w-full h-full object-contain object-top"
              />
            </div>
          </div>
        </div>

        {/* Text */}
        <div className="flex-1 flex flex-col gap-7 order-1 lg:order-2">
          <div className="flex flex-col gap-3">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-[#00cfff]">Why Choose Us</span>
            <h2 className="text-4xl lg:text-5xl font-black text-[#111] leading-tight">
              Professional. Affordable.<br />
              <span className="text-[#00cfff]">Built for Real People.</span>
            </h2>
          </div>

          <p className="text-gray-500 text-base leading-relaxed">
            Our trained professionals ensure your case is handled efficiently and affordably, with financing plans available. We customize our services to meet your needs because every case is unique.
          </p>
          <p className="text-gray-500 text-base leading-relaxed">
            Working with The Legal Document Genie gives you more time for the important things in life. We are licensed, bonded, and insured, upholding the highest ethical standards.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {badges.map((b) => (
              <div key={b.label} className="bg-white rounded-xl p-4 border-2 border-[#c8f0fc] flex flex-col gap-2">
                <div className="w-9 h-9 flex items-center justify-center text-[#00cfff]">
                  <i className={`${b.icon} text-2xl`}></i>
                </div>
                <p className="text-sm font-black text-[#111]">{b.label}</p>
                <p className="text-xs text-gray-400">{b.sub}</p>
              </div>
            ))}
          </div>

          <a
            href="https://puzzfn-jt.myshopify.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block bg-[#00cfff] text-[#111] text-sm font-black px-8 py-4 rounded-full whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors w-fit"
          >
            Get Started Now &rarr;
          </a>
        </div>
      </div>
    </section>
  );
};

export default WhyUsSection;
