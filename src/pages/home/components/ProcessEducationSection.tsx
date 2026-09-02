const steps = [
  {
    num: 1,
    badge: { label: 'Forms to Prepare', color: 'bg-[#00cfff]/10 text-[#00cfff]' },
    title: 'File the Petition — This Is Day One of Your 6 Months',
    body: 'The divorce process in California begins when one spouse (the Petitioner) files a Petition for Dissolution of Marriage (FL-100) along with a Summons (FL-110). This is the day your 6-month waiting period begins. The longer you wait to file, the longer you stay legally married.',
  },
  {
    num: 2,
    badge: { label: 'Time Sensitive', color: 'bg-red-100 text-red-600' },
    title: 'Serve Your Spouse — This Has a Deadline',
    body: 'After filing, California law requires that your spouse be formally served with the divorce papers by a third party (not you). Your spouse then has 30 days to respond. We prepare your Proof of Service forms and can coordinate process serving on your behalf.',
  },
  {
    num: 3,
    badge: { label: 'Required by Law', color: 'bg-[#FFB830]/10 text-[#FFB830]' },
    title: 'Financial Disclosures — Both Spouses Must Complete These',
    body: 'California law requires both spouses to exchange a full financial picture — income, expenses, assets, and debts. These aren\'t optional. Skipping or delaying them slows down your entire case. We prepare all financial disclosure documents as part of our Complete and Premium packages.',
  },
  {
    num: 4,
    badge: { label: 'If You Have an Agreement', color: 'bg-gray-100 text-gray-600' },
    title: 'Marital Settlement Agreement — The Most Important Document You\'ll Sign',
    body: 'If you and your spouse agree on how to divide property, debt, support, and custody, those agreements must be documented in a Marital Settlement Agreement (MSA). This document becomes a court order once the judge signs off.',
  },
  {
    num: 5,
    badge: { label: 'If Children Are Involved', color: 'bg-gray-100 text-gray-600' },
    title: 'Custody, Visitation & Child Support — These Need Their Own Documents',
    body: 'Divorces involving minor children require additional documentation covering legal custody, physical custody, a parenting plan, and child support calculations. Our Premium package is designed specifically for divorces involving children.',
  },
  {
    num: 6,
    badge: { label: 'Final Step', color: 'bg-green-100 text-green-700' },
    title: 'Judgment — The Finish Line',
    body: 'After the 6-month waiting period has passed and all documents are in order, you submit Judgment paperwork to the court for the judge\'s signature. Once signed, your divorce is final. We prepare all judgment documents and can file them with the court on your behalf.',
  },
];

const additionalServices = [
  'Annulment', 'Legal Separation', 'Name Change', 'Paternity',
  'QDRO (Retirement Division)', 'Order to Show Cause',
  'Domestic Partnership Dissolution', 'Maiden Name Restoration',
  'Power of Attorney', 'Pre/Postnuptial Agreement',
  'Restraining Order / DV', 'Guardianship',
  'Step-Parent Adoption', 'Business Formations',
];

const ProcessEducationSection = () => {
  return (
    <section className="w-full bg-white py-24 px-6 lg:px-10">
      <div className="max-w-4xl mx-auto flex flex-col gap-14">
        {/* Header */}
        <div className="flex flex-col gap-3">
          <span className="text-xs font-black tracking-[0.2em] uppercase text-[#00cfff]">The Process</span>
          <h2 className="text-4xl lg:text-5xl font-black text-[#111] leading-tight">
            Here&apos;s Exactly What a California{' '}
            <span className="text-[#00cfff]">Divorce Looks Like</span> — Step by Step
          </h2>
          <p className="text-gray-500 text-base leading-relaxed">
            Most people feel overwhelmed because they don&apos;t know what&apos;s coming. Once you understand the process, it becomes manageable.
          </p>
        </div>

        {/* Steps */}
        <div className="flex flex-col gap-0">
          {steps.map((step, i) => (
            <div key={step.num} className={`grid grid-cols-[56px_1fr] gap-5 py-8 ${i < steps.length - 1 ? 'border-b-2 border-gray-100' : ''}`}>
              <div className="flex flex-col items-center gap-2">
                <div className="w-11 h-11 rounded-full bg-[#00cfff] text-[#003d52] font-black text-sm flex items-center justify-center flex-shrink-0">
                  {step.num}
                </div>
                {i < steps.length - 1 && <div className="flex-1 w-px bg-gray-200 min-h-[20px]"></div>}
              </div>
              <div className="pb-2">
                <span className={`inline-block text-xs font-black tracking-wide uppercase px-3 py-1 rounded-full mb-3 ${step.badge.color}`}>
                  {step.badge.label}
                </span>
                <h3 className="text-base font-black text-[#111] mb-2">{step.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{step.body}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Additional services */}
        <div className="bg-[#003d52] rounded-2xl p-8">
          <span className="text-xs font-black tracking-[0.2em] uppercase text-[#FFB830] block mb-3">Also Available</span>
          <h2 className="text-2xl font-black text-white mb-3">More Than Just Divorce Documents</h2>
          <p className="text-gray-400 text-sm leading-relaxed mb-7">
            California family law involves more than a single filing. We prepare all of the following:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-0">
            {additionalServices.map((svc) => (
              <div key={svc} className="flex items-center gap-2.5 py-2.5 border-b border-white/10 text-sm text-gray-300">
                <i className="ri-file-text-line text-[#00cfff] text-base flex-shrink-0"></i>
                {svc}
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-6">
            Need something not listed?{' '}
            <a href="/contact-us" className="text-[#00cfff] hover:underline cursor-pointer">Contact us</a>{' '}
            — we handle most California legal documents.
          </p>
        </div>
      </div>
    </section>
  );
};

export default ProcessEducationSection;
