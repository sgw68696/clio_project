const testimonials = [
  {
    initials: 'M.T.',
    city: 'San Francisco, CA',
    quote: 'Attorney quoted me $2,800 to form my LLC. Paid $649 here and got the exact same Articles of Organization and Operating Agreement — done in 48 hours. Should have done this years ago.',
    highlight: 'Saved $2,300 vs. attorney',
    icon: 'ri-money-dollar-circle-line',
  },
  {
    initials: 'D.R.',
    city: 'Los Angeles, CA',
    quote: 'I was operating as a sole prop for 2 years with zero protection. The Business Formation — Genie Take This Off My Hands package had my LLC formed and filed in 48 hours. The process was so simple — I just answered a few questions and they handled everything.',
    highlight: 'Done in 48 hours',
    icon: 'ri-time-line',
  },
  {
    initials: 'K.L.',
    city: 'San Diego, CA',
    quote: 'I had no idea whether I needed an LLC or S-Corp. The quiz told me exactly what I needed and why. Multi-member LLC with S-Corp election — Business Formation — Genie VIP covered everything. Incredibly thorough.',
    highlight: 'Quiz made the decision easy',
    icon: 'ri-lightbulb-line',
  },
];

const BFTestimonialsSection = () => (
  <section className="w-full bg-[#f8f8f6] px-6 lg:px-16 py-20">
    <div className="max-w-5xl mx-auto">
      <div className="flex flex-col gap-3 mb-10 text-center">
        <span className="text-xs font-black tracking-[0.2em] uppercase text-black/40">Real Clients</span>
        <h2 className="text-3xl lg:text-4xl font-black text-black">
          They Were Exactly Where You Are Now
        </h2>
        <p className="text-sm text-gray-500 max-w-xl mx-auto">Confused, overwhelmed, and not sure where to start. Here's what happened when they took the quiz.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {testimonials.map((t) => (
          <div key={t.initials} className="bg-white rounded-2xl p-7 flex flex-col gap-5 border border-gray-100">
            {/* Stars */}
            <div className="flex gap-0.5">
              {[...Array(5)].map((_, i) => (
                <i key={i} className="ri-star-fill text-yellow-400 text-sm"></i>
              ))}
            </div>

            {/* Quote */}
            <p className="text-sm text-gray-600 leading-relaxed italic flex-1">"{t.quote}"</p>

            {/* Highlight badge */}
            <div className="flex items-center gap-2 bg-black/5 rounded-full px-3 py-2 w-fit">
              <i className={`${t.icon} text-black text-xs`}></i>
              <span className="text-xs font-black text-black">{t.highlight}</span>
            </div>

            {/* Author */}
            <div className="flex items-center gap-3 pt-3 border-t border-gray-100">
              <div className="w-9 h-9 flex items-center justify-center rounded-full bg-black text-white text-xs font-black flex-shrink-0">
                {t.initials}
              </div>
              <span className="text-xs text-gray-400 font-semibold">{t.city}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default BFTestimonialsSection;
