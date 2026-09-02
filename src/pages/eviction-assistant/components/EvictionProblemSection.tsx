const problems = [
  {
    icon: 'ri-money-dollar-circle-line',
    title: 'Lost rental income each month',
    desc: 'Every day without action is money out of your pocket. Delays compound fast.',
  },
  {
    icon: 'ri-time-line',
    title: 'Delays in taking legal action',
    desc: 'Missing deadlines or filing incorrectly can reset the entire process.',
  },
  {
    icon: 'ri-file-warning-line',
    title: 'Confusing paperwork and requirements',
    desc: 'California eviction forms are specific and unforgiving. One error can get your case dismissed.',
  },
  {
    icon: 'ri-bank-line',
    title: 'Attorneys charging thousands for simple filings',
    desc: 'Most landlords don\'t need a $5,000 attorney — they need the right documents, fast.',
  },
];

const EvictionProblemSection = () => {
  return (
    <section className="w-full bg-white py-20 px-6 lg:px-10">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-14">
          <p className="text-xs font-black tracking-widest text-[#00cfff] uppercase mb-3">The Cost of Waiting</p>
          <h2 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight">
            Every Day You Wait Costs You Money
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {problems.map((p) => (
            <div
              key={p.title}
              className="flex items-start gap-4 bg-[#f9fafb] rounded-xl p-6 border border-gray-100"
            >
              <div className="w-11 h-11 flex items-center justify-center rounded-lg bg-[#00cfff]/15 flex-shrink-0">
                <i className={`${p.icon} text-xl text-[#00cfff]`}></i>
              </div>
              <div>
                <p className="text-sm font-black text-gray-900 mb-1">{p.title}</p>
                <p className="text-sm text-gray-500 leading-relaxed">{p.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default EvictionProblemSection;
