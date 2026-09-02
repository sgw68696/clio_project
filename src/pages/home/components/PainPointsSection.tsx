const painPoints = [
  {
    icon: 'ri-file-list-3-line',
    num: '01',
    title: '50+ Pages of Confusing Court Forms',
    body: 'California divorce requires multiple mandatory forms, each with specific formatting requirements set by your local Superior Court. One missing signature, one incorrect date, one wrong box checked — any of it gets your filing rejected and sends you back to square one, weeks behind where you started.',
  },
  {
    icon: 'ri-time-line',
    num: '02',
    title: '40+ Hours of Research Just to Know Where to Begin',
    body: "The average self-represented person spends over 40 hours trying to understand which forms apply to their situation, how to fill them out correctly, and where to file them. That's an entire work week — spent stressed, confused, and still not sure you've got it right.",
  },
  {
    icon: 'ri-money-dollar-circle-line',
    num: '03',
    title: 'Attorneys Charge $3,000–$15,000+ Just to Open a Case',
    body: "Most people going through an uncontested divorce don't need a courtroom attorney. They need the right paperwork prepared correctly and filed on time. That's the exact gap we were built to fill — at a fraction of the cost, with no hourly billing.",
  },
  {
    icon: 'ri-close-circle-line',
    num: '04',
    title: 'Rejected Filings Mean More Delays — More Time in Limbo',
    body: "California courts reject improperly prepared documents every single day. Each rejection adds weeks to your timeline — more stress, more waiting, more time living in exactly the situation you're trying to get out of.",
  },
];

const stats = [
  { num: '2,847+', label: 'Documents Prepared', sub: 'Since 2018' },
  { num: '98%', label: 'First-Filing Acceptance', sub: 'Prepared right, the first time' },
  { num: '$2,500+', label: 'Average Client Savings', sub: 'vs. hiring an attorney' },
  { num: '48hrs', label: 'Standard Turnaround', sub: 'From intake to delivery' },
];

const PainPointsSection = () => {
  return (
    <>
      {/* Pain Points */}
      <section className="w-full bg-white py-24 px-6 lg:px-10">
        <div className="max-w-5xl mx-auto">
          <div className="mb-14 flex flex-col gap-3">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-[#00cfff]">The Reality</span>
            <h2 className="text-4xl lg:text-5xl font-black text-[#111] leading-tight">
              Here&apos;s What You&apos;re Up Against{' '}
              <span className="text-[#00cfff]">Trying to Do This Alone</span>
            </h2>
            <p className="text-gray-500 text-base leading-relaxed max-w-2xl">
              Most people Googling &ldquo;divorce paperwork California&rdquo; spend hours reading contradictory information, downloading the wrong forms, and still not knowing where to start.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {painPoints.map((point) => (
              <div key={point.title} className="bg-[#f0fbff] rounded-2xl p-7 border-2 border-[#c8f0fc] flex flex-col gap-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="w-12 h-12 flex-shrink-0 bg-red-50 rounded-xl flex items-center justify-center">
                    <i className={`${point.icon} text-red-500 text-2xl`}></i>
                  </div>
                  <span className="text-5xl font-black text-gray-100 leading-none select-none">{point.num}</span>
                </div>
                <h3 className="text-base font-black text-[#111] leading-snug">{point.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{point.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="w-full bg-[#00cfff] py-16 px-6 lg:px-10">
        <div className="max-w-5xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col items-center gap-1">
              <div className="text-4xl lg:text-5xl font-black text-[#003d52] leading-none">{s.num}</div>
              <div className="text-sm font-bold text-[#111] mt-2">{s.label}</div>
              <div className="text-xs text-[#003d52]/70">{s.sub}</div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
};

export default PainPointsSection;
