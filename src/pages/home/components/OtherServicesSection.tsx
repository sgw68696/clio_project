import { Link } from 'react-router-dom';

const OtherServicesSection = () => {
  return (
    <section className="w-full bg-gray-50 border-t border-gray-100 py-14 px-6 lg:px-10">
      <div className="max-w-2xl mx-auto text-center">
        <h2 className="text-xl md:text-2xl font-black text-gray-900 mb-3">
          Need Something Else?
        </h2>
        <p className="text-sm text-gray-500 leading-relaxed mb-8">
          We also help with additional legal document preparation.
        </p>
        <Link
          to="/other-legal-services"
          className="inline-flex items-center gap-2 bg-white border border-gray-200 text-gray-700 font-bold text-sm px-7 py-3.5 rounded-lg whitespace-nowrap cursor-pointer hover:border-gray-300 hover:text-gray-900 transition-colors"
        >
          Browse All Legal Services
          <i className="ri-arrow-right-line text-sm"></i>
        </Link>
      </div>
    </section>
  );
};

export default OtherServicesSection;
