import { Link } from 'react-router-dom';

const services = [
  {
    title: 'Uncontested Divorce',
    desc: 'Complete California divorce document preparation, from the first filing through the agreed final judgment stage — whether or not you have children.',
    price: 'From $1,799',
    tags: ['Document preparation', 'Filing assistance', 'Status tracking'],
    icon: 'ri-heart-line',
    href: '/divorces',
  },
  {
    title: 'Child Custody & Visitation',
    desc: 'Custody, visitation and support paperwork prepared at your direction, with the same complete service in every package.',
    price: 'From $1,799',
    tags: ['Parenting schedule', 'Support forms', 'Filing assistance'],
    icon: 'ri-parent-line',
    href: '/child-custody',
  },
  {
    title: 'Domestic Violence Restraining Orders',
    desc: 'Restraining order documents prepared carefully and quickly, so you can focus on what matters next.',
    price: 'From $1,997',
    tags: ['Priority options', 'Human review', 'Filing guidance'],
    icon: 'ri-shield-check-line',
    href: '/restraining-order',
  },
];

const ServicesCardsSection = () => {
  return (
    <section className="w-full bg-white py-14 sm:py-16 px-4 sm:px-6 lg:px-10">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-9 sm:mb-11">
          <p className="text-xs font-bold tracking-[0.2em] text-[#009ab8] uppercase mb-3">
            California Family Law
          </p>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 leading-tight">
            Three services, one way of working
          </h2>
          <p className="text-sm text-gray-600 leading-relaxed max-w-2xl mx-auto mt-3">
            You choose the documents. We prepare and file them at your direction, with human quality
            control and filing assistance included in every package.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {/* Divorce — featured */}
          <div className="lg:col-span-2 bg-gray-900 rounded-2xl p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-[#00cfff]/10 -translate-y-16 translate-x-16 pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-32 h-32 rounded-full bg-[#00cfff]/10 translate-y-10 -translate-x-10 pointer-events-none"></div>

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 bg-[#00cfff] text-gray-900 text-[11px] font-black px-3.5 py-1.5 rounded-full mb-5">
                <i className="ri-star-fill text-[10px]"></i>
                Most requested
              </div>

              <h3 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                {services[0].title}
              </h3>
              <p className="text-sm text-white/70 leading-relaxed max-w-lg mt-3">
                {services[0].desc}
              </p>

              <div className="flex flex-wrap gap-2 mt-5">
                {services[0].tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[11px] font-semibold text-white/70 bg-white/10 px-3 py-1.5 rounded-full whitespace-nowrap"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <p className="text-sm font-black text-[#00cfff] mt-5">{services[0].price}</p>
            </div>

            <Link
              to={services[0].href}
              className="relative z-10 inline-flex items-center justify-center gap-2 bg-[#00cfff] text-gray-900 font-black text-sm px-7 py-4 rounded-lg whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-colors w-full sm:w-fit mt-7"
            >
              Explore uncontested divorce
              <i className="ri-arrow-right-line"></i>
            </Link>
          </div>

          {/* Custody */}
          <div className="bg-[#f7fdff] border border-[#00cfff]/25 rounded-2xl p-7 flex flex-col">
            <div className="w-11 h-11 flex items-center justify-center rounded-full bg-[#00cfff]/20 mb-5">
              <i className="ri-parent-line text-xl text-[#009ab8]"></i>
            </div>
            <h3 className="text-xl font-black text-gray-900 leading-tight">{services[1].title}</h3>
            <p className="text-sm text-gray-600 leading-relaxed mt-2.5 flex-1">{services[1].desc}</p>

            <div className="flex flex-col gap-1.5 mt-4">
              {services[1].tags.map((tag) => (
                <span key={tag} className="flex items-center gap-2 text-[11px] text-gray-500">
                  <i className="ri-check-line text-[#00b8e6]"></i>
                  {tag}
                </span>
              ))}
            </div>
            <p className="text-sm font-black text-gray-900 mt-4">{services[1].price}</p>

            <Link
              to={services[1].href}
              className="mt-5 inline-flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-900 font-black text-sm px-6 py-3.5 rounded-lg whitespace-nowrap cursor-pointer hover:border-[#00cfff] transition-colors w-full"
            >
              Explore custody services
              <i className="ri-arrow-right-line"></i>
            </Link>
          </div>
        </div>

        {/* Restraining order — wide strip */}
        <div className="mt-5 bg-[#f7fdff] border border-[#00cfff]/25 rounded-2xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center gap-6">
          <div className="flex items-start gap-4 flex-1">
            <div className="w-11 h-11 flex items-center justify-center rounded-full bg-[#00cfff]/20 flex-shrink-0">
              <i className="ri-shield-check-line text-xl text-[#009ab8]"></i>
            </div>
            <div>
              <h3 className="text-lg font-black text-gray-900 leading-tight">{services[2].title}</h3>
              <p className="text-sm text-gray-600 leading-relaxed mt-1.5 max-w-2xl">
                {services[2].desc}
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3">
                {services[2].tags.map((tag) => (
                  <span key={tag} className="flex items-center gap-1.5 text-[11px] text-gray-500">
                    <i className="ri-check-line text-[#00b8e6]"></i>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 flex-shrink-0">
            <p className="text-sm font-black text-gray-900">{services[2].price}</p>
            <Link
              to={services[2].href}
              className="inline-flex items-center justify-center gap-2 bg-gray-900 text-white font-black text-sm px-6 py-3.5 rounded-lg whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors"
            >
              Explore restraining orders
              <i className="ri-arrow-right-line"></i>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ServicesCardsSection;
