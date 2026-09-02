const EvictionComplianceSection = () => {
  return (
    <section className="w-full bg-[#00cfff]/8 border-t border-[#00cfff]/20 py-10 px-6 lg:px-10">
      <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center gap-5 text-center md:text-left">
        <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#00cfff]/20 flex-shrink-0">
          <i className="ri-shield-check-line text-2xl text-[#00cfff]"></i>
        </div>
        <div>
          <p className="text-sm font-black text-gray-800 mb-1">Important Disclosure</p>
          <p className="text-sm text-gray-600 leading-relaxed">
            We prepare documents based on your selections and the information you provide. We do not provide legal advice, represent clients in court, or act as attorneys. The Legal Document Genie is a registered Legal Document Assistant (LDA #2018007072), licensed and bonded in the State of California. For legal advice, please consult a licensed attorney.
          </p>
        </div>
      </div>
    </section>
  );
};

export default EvictionComplianceSection;
