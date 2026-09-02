import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';
import { Link } from 'react-router-dom';

const services = [
  {
    slug: 'evictions',
    icon: 'ri-home-2-line',
    title: 'Evictions',
    description: 'Landlord and tenant eviction document preparation. Notices, unlawful detainer filings, and more — prepared correctly for California courts.',
    tags: ['Landlord', 'Tenant', 'Notice to Quit', 'Unlawful Detainer'],
    href: '/evictions',
  },
  {
    slug: 'mediations',
    icon: 'ri-scales-3-line',
    title: 'Mediations',
    description: 'Mediation agreement preparation and dispute resolution document assistance for individuals and businesses seeking an alternative to court.',
    tags: ['Dispute Resolution', 'Settlement Agreement', 'Arbitration'],
    href: '/mediations',
  },
  {
    slug: 'small-claims',
    icon: 'ri-bank-line',
    title: 'Small Claims',
    description: 'Small claims court document preparation for plaintiffs and defendants. We help you file your claim or respond to one — correctly the first time.',
    tags: ['Plaintiff', 'Defendant', 'SC-100', 'Demand Letter'],
    href: '/small-claims',
  },
  {
    slug: 'business-formation',
    icon: 'ri-building-2-line',
    title: 'Business Formation',
    description: 'LLC, corporation, and partnership formation documents. We prepare your Articles of Organization, Operating Agreements, and more.',
    tags: ['LLC', 'Corporation', 'Partnership', 'Articles of Organization'],
    href: '/business-formation',
  },
  {
    slug: 'restraining-order',
    icon: 'ri-shield-check-line',
    title: 'Restraining Orders',
    description: 'Get your restraining order documents prepared quickly and correctly — without the cost of an attorney. Fast turnaround for urgent situations involving harassment, threats, or abuse.',
    tags: ['Protection', 'Domestic Violence', 'Harassment', 'Urgent'],
    href: '/restraining-order',
    urgent: true,
  },
  {
    slug: 'coming-soon',
    icon: 'ri-time-line',
    title: 'Coming Soon',
    description: 'We\'re expanding our services. New document preparation categories are on the way — stay tuned.',
    tags: ['New Services', 'Expanding'],
    href: '/coming-soon',
  },
];

const OtherLegalServicesPage = () => {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1" style={{ paddingTop: '80px' }}>
        {/* Hero */}
        <section className="w-full bg-[#f9fafb] border-b border-gray-100 py-16 px-6 lg:px-10">
          <div className="max-w-4xl mx-auto text-center">
            <p className="text-xs font-bold tracking-widest text-[#00cfff] uppercase mb-4">All Services</p>
            <h1 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight mb-4">
              Other Legal Document Services
            </h1>
            <p className="text-base text-gray-500 max-w-xl mx-auto leading-relaxed">
              Beyond divorce, we prepare legal documents for a wide range of California court matters. Browse our other services below.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5">
              <i className="ri-information-line text-amber-500 text-sm"></i>
              <p className="text-xs text-amber-700 font-medium">
                We do not provide legal advice. All services are document preparation only.
              </p>
            </div>
          </div>
        </section>

        {/* Services Grid */}
        <section className="w-full py-16 px-6 lg:px-10">
          <div className="max-w-5xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {services.map((service) => {
                const isUrgent = 'urgent' in service && service.urgent;
                return (
                  <Link
                    key={service.slug}
                    to={service.href}
                    className={`group rounded-2xl p-7 flex flex-col gap-4 transition-all cursor-pointer border ${
                      isUrgent
                        ? 'bg-red-50 border-red-200 hover:border-red-400 hover:bg-red-100'
                        : 'bg-white border-gray-100 hover:border-[#00cfff]/40 hover:bg-[#f0fdff]'
                    }`}
                  >
                    <div className={`w-12 h-12 flex items-center justify-center rounded-xl transition-colors ${
                      isUrgent
                        ? 'bg-red-100 group-hover:bg-red-200'
                        : 'bg-[#00cfff]/10 group-hover:bg-[#00cfff]/20'
                    }`}>
                      <i className={`${service.icon} text-2xl ${isUrgent ? 'text-red-500' : 'text-[#00cfff]'}`}></i>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <h2 className="text-base font-black text-gray-900">{service.title}</h2>
                        {isUrgent && (
                          <span className="text-[10px] font-black bg-red-500 text-white px-2 py-0.5 rounded-full whitespace-nowrap uppercase tracking-wide">
                            Urgent
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 leading-relaxed">{service.description}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-auto pt-2">
                      {service.tags.map((tag) => (
                        <span
                          key={tag}
                          className={`text-xs px-2.5 py-1 rounded-full whitespace-nowrap ${
                            isUrgent ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <div className={`flex items-center gap-1 text-xs font-black mt-1 ${isUrgent ? 'text-red-500' : 'text-[#00cfff]'}`}>
                      {isUrgent ? 'Start Protection' : 'Learn more'} <i className="ri-arrow-right-line text-xs"></i>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* CTA back to divorce */}
        <section className="w-full bg-gray-900 py-14 px-6 lg:px-10">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-2xl md:text-3xl font-black text-white mb-4">
              Looking for Divorce Help?
            </h2>
            <p className="text-sm text-white/60 mb-8 leading-relaxed">
              Our primary focus is helping California residents navigate divorce affordably and correctly. Start with our guided assistant.
            </p>
            <Link
              to="/divorce-assistant"
              className="inline-block bg-[#00cfff] text-gray-900 font-black text-sm px-8 py-3.5 rounded-md whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-colors"
            >
              Start Your Divorce Assistant
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default OtherLegalServicesPage;
