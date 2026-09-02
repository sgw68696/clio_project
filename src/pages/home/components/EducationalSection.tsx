const EducationalSection = () => {
  const facts = [
    {
      icon: 'ri-government-line',
      title: 'Standard California Court Forms',
      body: 'California divorce uses standardized forms created and published by the California Courts. These forms are publicly available and required by law — no custom legal drafting needed for most uncontested divorces.',
    },
    {
      icon: 'ri-file-list-3-line',
      title: 'The Same Forms, Done Right',
      body: 'The difference isn\'t which forms you use — it\'s whether they\'re filled out correctly, completely, and filed in the right order. Errors or missing information can delay your case by months.',
    },
    {
      icon: 'ri-scales-3-line',
      title: 'You Don\'t Always Need an Attorney',
      body: 'If both parties agree on the major issues — property, children, support — California law allows you to represent yourself. A document preparation service like ours helps you do that properly.',
    },
    {
      icon: 'ri-map-pin-2-line',
      title: 'Filed in Your County',
      body: 'Divorce petitions are filed with your local Superior Court. We prepare your documents to meet the specific requirements of your county, so nothing gets rejected at the clerk\'s window.',
    },
  ];

  return (
    <section className="w-full bg-gray-50 py-20 px-6 lg:px-10">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-14">
          <p className="text-sm font-semibold tracking-widest text-[#00cfff] uppercase mb-4">How It Actually Works</p>
          <h2 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight mb-4">
            California Divorce Is More Straightforward<br className="hidden md:block" /> Than You Think
          </h2>
          <p className="text-base text-gray-500 max-w-2xl mx-auto leading-relaxed">
            The California Courts publish all the forms required for divorce. Our job is to help you complete them accurately — based on your specific situation — so your case moves forward without delays.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {facts.map((fact) => (
            <div key={fact.title} className="bg-white rounded-2xl p-7 border border-gray-100 flex gap-5 items-start">
              <div className="w-11 h-11 flex items-center justify-center rounded-xl bg-[#00cfff]/10 flex-shrink-0">
                <i className={`${fact.icon} text-xl text-[#00cfff]`}></i>
              </div>
              <div>
                <h3 className="text-base font-black text-gray-900 mb-2">{fact.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{fact.body}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <p className="text-xs text-gray-400 leading-relaxed max-w-2xl mx-auto">
            All forms referenced are based on publicly available California Courts information. We are a document preparation service, not a law firm.
          </p>
        </div>
      </div>
    </section>
  );
};

export default EducationalSection;
