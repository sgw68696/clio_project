const testimonials = [
  {
    name: 'Maria T.',
    location: 'Los Angeles, CA',
    stars: 5,
    quote:
      'I was terrified of the whole process. I couldn\'t afford an attorney and had no idea where to start. The Legal Document Genie walked me through everything step by step. I saved over $12,000 compared to what my friend paid her lawyer — and my divorce was finalized in four months.',
    avatar: 'https://readdy.ai/api/search-image?query=warm%20portrait%20of%20a%20latina%20woman%20in%20her%2040s%20smiling%20softly%20natural%20light%20clean%20white%20background%20professional%20headshot%20calm%20expression%20approachable&width=80&height=80&seq=t1&orientation=squarish',
  },
  {
    name: 'James R.',
    location: 'San Diego, CA',
    stars: 5,
    quote:
      'My ex and I agreed on everything but neither of us knew how to actually file. I was quoted $8,000 by an attorney just to handle the paperwork. The Genie team prepared everything correctly the first time. The clerk accepted our documents without a single rejection. Couldn\'t be happier.',
    avatar: 'https://readdy.ai/api/search-image?query=portrait%20of%20a%20black%20man%20in%20his%20late%2030s%20smiling%20gently%20natural%20light%20clean%20white%20background%20professional%20headshot%20calm%20trustworthy%20expression&width=80&height=80&seq=t2&orientation=squarish',
  },
  {
    name: 'Sandra K.',
    location: 'Sacramento, CA',
    stars: 5,
    quote:
      'I was so stressed I couldn\'t sleep. The forms were confusing, the court website was overwhelming, and I felt completely alone. From the first call, the team made me feel like I had someone in my corner. They were patient, kind, and incredibly thorough. I finally feel like I can breathe again.',
    avatar: 'https://readdy.ai/api/search-image?query=portrait%20of%20an%20asian%20woman%20in%20her%2050s%20smiling%20warmly%20natural%20light%20clean%20white%20background%20professional%20headshot%20calm%20reassuring%20expression&width=80&height=80&seq=t3&orientation=squarish',
  },
];

const TestimonialsSection = () => {
  return (
    <section className="w-full bg-white py-14 sm:py-20 px-4 sm:px-6 lg:px-10">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10 sm:mb-14">
          <p className="text-sm font-semibold tracking-widest text-[#00cfff] uppercase mb-4">Real Stories</p>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-gray-900 leading-tight mb-4">
            People Just Like You Found a Better Way
          </h2>
          <p className="text-sm sm:text-base text-gray-500 max-w-xl mx-auto leading-relaxed">
            These are real clients who chose a calmer, more affordable path through their divorce.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-7">
          {testimonials.map((t) => (
            <div key={t.name} className="bg-gray-50 rounded-2xl p-5 sm:p-7 border border-gray-100 flex flex-col gap-4 sm:gap-5">
              {/* Stars */}
              <div className="flex items-center gap-1">
                {Array.from({ length: t.stars }).map((_, i) => (
                  <i key={i} className="ri-star-fill text-amber-400 text-sm"></i>
                ))}
              </div>

              {/* Quote */}
              <p className="text-sm text-gray-600 leading-relaxed flex-1 italic">
                &ldquo;{t.quote}&rdquo;
              </p>

              {/* Author */}
              <div className="flex items-center gap-3 pt-2 border-t border-gray-100">
                <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 bg-gray-200">
                  <img
                    src={t.avatar}
                    alt={t.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div>
                  <p className="text-sm font-black text-gray-900">{t.name}</p>
                  <p className="text-xs text-gray-400">{t.location}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
