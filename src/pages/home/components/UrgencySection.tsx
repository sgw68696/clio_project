const UrgencySection = () => {
  return (
    <section className="w-full bg-[#00cfff] py-24 px-6 lg:px-10">
      <div className="max-w-4xl mx-auto flex flex-col gap-8">
        <span className="text-xs font-black tracking-[0.2em] uppercase text-[#003d52]">Don&apos;t Wait</span>
        <h2 className="text-4xl lg:text-5xl font-black text-[#111] leading-tight">
          The Stress Doesn&apos;t End When You Decide.{' '}
          <span className="text-[#003d52]">It Ends When You File.</span>
        </h2>
        <p className="text-[#003d52]/80 text-base leading-relaxed">
          Most people think the hardest part of divorce is making the decision. It isn&apos;t. The hardest part is the weeks — sometimes months — after you&apos;ve decided, when nothing has actually changed yet.
        </p>
        <p className="text-[#003d52]/80 text-base leading-relaxed">
          Here&apos;s the truth nobody says out loud:{' '}
          <strong className="text-[#111]">that stress doesn&apos;t go away on its own. It ends when the paperwork is filed.</strong>
        </p>
        <div className="border-l-4 border-[#003d52] pl-6 py-2">
          <p className="text-[#111] text-base leading-relaxed font-black">
            Not time. Not patience. Not one more conversation.{' '}
            <span className="text-[#003d52]">The paperwork is what ends it.</span>
          </p>
        </div>
        <p className="text-[#003d52]/80 text-base leading-relaxed">
          That&apos;s exactly what we&apos;re here for.{' '}
          <strong className="text-[#111]">You bring the decision. We handle everything else.</strong>
        </p>
        <div className="flex flex-wrap gap-4 mt-2">
          <a
            href="https://puzzfn-jt.myshopify.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[#003d52] text-white font-black px-8 py-4 rounded-full text-sm whitespace-nowrap cursor-pointer hover:bg-[#005570] transition-colors"
          >
            Start Ending the Stress &rarr;
          </a>
          <a
            href="/contact-us"
            className="border-2 border-[#003d52]/40 text-[#003d52] font-bold px-8 py-4 rounded-full text-sm whitespace-nowrap cursor-pointer hover:border-[#003d52] hover:bg-[#003d52] hover:text-white transition-colors"
          >
            Chat with us first — 24/7, no pressure
          </a>
        </div>
      </div>
    </section>
  );
};

export default UrgencySection;
