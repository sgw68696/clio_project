interface BFPriceAnchorSectionProps {
  onStartQuiz: () => void;
}

const BFPriceAnchorSection = ({ onStartQuiz }: BFPriceAnchorSectionProps) => (
  <section className="w-full bg-white px-6 lg:px-16 py-20">
    <div className="max-w-4xl mx-auto">
      <div className="flex flex-col gap-3 mb-12 text-center">
        <span className="text-xs font-black tracking-[0.2em] uppercase text-black/40">The Decision</span>
        <h2 className="text-3xl lg:text-4xl font-black text-black">You Have Two Options</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Option 1: Attorney */}
        <div className="rounded-2xl border-2 border-red-100 bg-red-50/50 p-8 flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center rounded-full bg-red-100 flex-shrink-0">
              <i className="ri-close-circle-line text-red-500 text-xl"></i>
            </div>
            <h3 className="text-lg font-black text-black">Option 1</h3>
          </div>
          <div className="text-5xl font-black text-red-400 leading-none">$2,800+</div>
          <p className="text-sm font-bold text-gray-700">Pay an attorney</p>
          <ul className="flex flex-col gap-2">
            {[
              'Hourly billing — costs keep climbing',
              'Weeks of back-and-forth',
              'Overkill for a standard formation',
              'Same documents you\'d get from us',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-gray-500">
                <i className="ri-close-line text-red-400 flex-shrink-0 mt-0.5"></i>
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* Option 2: Us */}
        <div className="rounded-2xl border-2 border-black bg-black p-8 flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center rounded-full bg-[#00cfff]/20 flex-shrink-0">
              <i className="ri-check-double-line text-[#00cfff] text-xl"></i>
            </div>
            <h3 className="text-lg font-black text-white">Option 2</h3>
          </div>
          <div className="text-5xl font-black text-[#00cfff] leading-none">$649</div>
          <p className="text-sm font-bold text-white">Get it done correctly with us</p>
          <ul className="flex flex-col gap-2">
            {[
              'Flat fee — no surprises',
              'Done in 48 hours',
              'Same documents, fraction of the cost',
              'Licensed LDA professionals',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-white/70">
                <i className="ri-check-line text-[#00cfff] flex-shrink-0 mt-0.5"></i>
                {item}
              </li>
            ))}
          </ul>
          <button
            onClick={onStartQuiz}
            className="group flex items-center justify-center gap-2 bg-[#00cfff] text-black font-black text-sm py-4 px-6 whitespace-nowrap cursor-pointer hover:bg-white transition-all duration-300 mt-2"
            style={{ borderRadius: '0' }}
          >
            Start My Business Setup
            <i className="ri-arrow-right-line group-hover:translate-x-1 transition-transform"></i>
          </button>
        </div>
      </div>

      <p className="text-center text-xs text-gray-400 mt-6">
        Same documents. Same outcome. The only difference is how much money you keep.
      </p>
    </div>
  </section>
);

export default BFPriceAnchorSection;
