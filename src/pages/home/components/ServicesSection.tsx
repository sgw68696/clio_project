import { Link } from 'react-router-dom';

const services = [
  {
    title: 'Divorces',
    description: 'Divorce filing is never easy — but we make the paperwork simple. Every California divorce form, prepared correctly, at a fraction of attorney prices.',
    image: 'https://images.squarespace-cdn.com/content/v1/66831174ab4e9136c1c7a369/29407b5a-03f1-4402-b89d-e3179f68470e/Screenshot+2024-07-20+at+6.38.43%E2%80%AFPM.png',
    link: '/divorces',
    priceFrom: 'From $1,299',
    tag: 'Divorce',
    icon: 'ri-heart-line',
  },
  {
    title: 'Evictions',
    description: 'Landlord or tenant — we prepare every California eviction form correctly and fast. Unlawful Detainer, notices, responses, and more.',
    image: 'https://images.squarespace-cdn.com/content/v1/66831174ab4e9136c1c7a369/04cb2e23-4683-4eba-a63c-c70ac56dea24/Untitled+design+%282%29.png',
    link: '/evictions',
    priceFrom: 'From $399',
    tag: 'Eviction',
    icon: 'ri-building-line',
  },
  {
    title: 'Mediations',
    description: 'Resolve disputes without going to court. We prepare every mediation agreement and document — professionally drafted and court-ready.',
    image: 'https://images.squarespace-cdn.com/content/v1/66831174ab4e9136c1c7a369/9255757c-c257-4376-abad-e3c806e8a6ee/Untitled+design+%283%29.png',
    link: '/mediations',
    priceFrom: 'From $499',
    tag: 'Mediation',
    icon: 'ri-scales-line',
  },
  {
    title: 'Small Claims',
    description: "Get what you're owed. We prepare every California small claims form — from the initial SC-100 filing to judgment enforcement documents.",
    image: 'https://readdy.ai/api/search-image?query=confident%20person%20holding%20California%20small%20claims%20court%20SC-100%20documents%20in%20a%20bright%20clean%20minimal%20office%2C%20white%20background%2C%20professional%20attire%2C%20determined%20expression%2C%20high%20quality%20photography&width=600&height=520&seq=home-small-claims-card-1&orientation=portrait',
    link: '/small-claims',
    priceFrom: 'From $199',
    tag: 'Small Claims',
    icon: 'ri-file-text-line',
  },
  {
    title: 'Business Formation',
    description: 'LLC, S-Corp, or Sole Proprietorship — we prepare every California business formation document you need, correctly and at a flat fee.',
    image: 'https://readdy.ai/api/search-image?query=entrepreneur%20signing%20LLC%20business%20formation%20documents%20at%20a%20clean%20modern%20desk%20with%20laptop%2C%20bright%20minimal%20office%2C%20white%20background%2C%20confident%20focused%20expression%2C%20high%20quality%20photography&width=600&height=520&seq=home-biz-formation-card-1&orientation=portrait',
    link: '/business-formation',
    priceFrom: 'From $149',
    tag: 'Business',
    icon: 'ri-building-2-line',
  },
  {
    title: 'Restraining Orders',
    description: 'Get your restraining order documents prepared quickly and correctly — without the cost of an attorney. Fast turnaround for urgent situations.',
    image: 'https://readdy.ai/api/search-image?query=calm%20determined%20woman%20sitting%20at%20a%20clean%20modern%20desk%20reviewing%20protective%20legal%20documents%20with%20quiet%20strength%20and%20resolve%2C%20soft%20natural%20light%2C%20minimal%20professional%20setting%2C%20warm%20neutral%20tones%2C%20hopeful%20empowered%20atmosphere%2C%20high%20quality%20photography&width=600&height=520&seq=home-ro-card-1&orientation=portrait',
    link: '/restraining-order',
    priceFrom: 'From $699',
    tag: 'Protection',
    icon: 'ri-shield-check-line',
  },
];

const ServicesSection = () => {
  return (
    <section className="w-full bg-[#f0fbff] py-24 px-6 lg:px-10">
      <div className="max-w-7xl mx-auto">
        {/* Section header */}
        <div className="mb-14 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="flex flex-col gap-3">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-[#00cfff]">What We Do</span>
            <h2 className="text-4xl lg:text-5xl font-black text-[#111] leading-tight">
              We Handle the Paperwork.<br />
              <span className="text-[#00cfff]">You Handle Your Life.</span>
            </h2>
          </div>
          <Link
            to="/services"
            className="flex items-center gap-2 text-sm font-black text-black/50 hover:text-black transition-colors whitespace-nowrap flex-shrink-0"
          >
            View all services <i className="ri-arrow-right-line"></i>
          </Link>
        </div>

        {/* 5 service cards + 1 coming soon card = 6 total, 3-col grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service) => (
            <Link
              key={service.title}
              to={service.link}
              className="group bg-white rounded-2xl overflow-hidden border-2 border-[#c8f0fc] hover:border-[#00cfff] transition-all duration-300 flex flex-col cursor-pointer"
            >
              <div className="w-full h-52 overflow-hidden bg-[#f7feff] flex items-center justify-center relative">
                <img
                  src={service.image}
                  alt={service.title}
                  className="w-full h-full object-contain object-top group-hover:scale-105 transition-transform duration-500"
                />
                {/* Price badge */}
                <div className="absolute top-3 right-3 bg-black text-white text-[10px] font-black px-2.5 py-1 rounded-full whitespace-nowrap">
                  {service.priceFrom}
                </div>
              </div>
              <div className="p-6 flex flex-col gap-3 flex-1">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 flex items-center justify-center rounded-full bg-black/5">
                    <i className={`${service.icon} text-black text-sm`}></i>
                  </div>
                  <h3 className="text-xl font-black text-[#111]">{service.title}</h3>
                </div>
                <p className="text-sm text-gray-500 leading-relaxed flex-1">{service.description}</p>
                <span className="text-sm font-bold text-[#111] group-hover:text-[#00cfff] transition-colors flex items-center gap-1 whitespace-nowrap mt-auto">
                  See packages <i className="ri-arrow-right-line"></i>
                </span>
              </div>
            </Link>
          ))}

          {/* Coming Soon teaser card */}
          <div className="bg-black rounded-2xl p-8 flex flex-col gap-5 justify-between border-2 border-black">
            <div className="flex flex-col gap-3">
              <span className="text-xs font-black tracking-[0.2em] uppercase text-[#00cfff]">Coming Soon</span>
              <h3 className="text-xl font-black text-white leading-snug">More Services in Development</h3>
              <p className="text-sm text-white/50 leading-relaxed">Name changes, power of attorney, guardianship, and living trusts — launching Q4 2026.</p>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {['Name Changes', 'Power of Attorney', 'Living Trusts', 'Guardianship'].map((tag) => (
                  <span key={tag} className="text-[10px] bg-white/10 text-white/60 font-semibold px-2.5 py-1 rounded-full whitespace-nowrap">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <Link
              to="/coming-soon"
              className="inline-flex items-center gap-2 bg-[#00cfff] text-black text-sm font-black px-6 py-3 rounded-full whitespace-nowrap cursor-pointer hover:bg-white transition-colors w-fit"
            >
              Get Notified <i className="ri-notification-3-line text-sm"></i>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ServicesSection;
