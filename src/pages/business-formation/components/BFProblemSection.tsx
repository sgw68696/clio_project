const BFProblemSection = () => (
  <section className="w-full bg-white px-6 lg:px-16 py-20">
    <div className="max-w-5xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
        {/* Left: copy */}
        <div className="flex flex-col gap-7">
          <div className="flex flex-col gap-3">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/40">The Problem</span>
            <h2 className="text-3xl lg:text-4xl font-black text-black leading-tight">
              One Mistake Can Delay Your Business for Weeks
            </h2>
          </div>

          <div className="flex flex-col gap-4">
            {[
              {
                icon: 'ri-file-damage-line',
                title: 'Wrong forms get your filing rejected',
                desc: 'California has strict requirements. A single error on your Articles of Organization means starting over — and losing weeks.',
              },
              {
                icon: 'ri-money-dollar-circle-line',
                title: 'Wrong structure costs you more in taxes',
                desc: 'Choosing LLC vs. S-Corp vs. Sole Prop isn\'t just paperwork — it directly affects how much you pay the IRS every year.',
              },
              {
                icon: 'ri-home-heart-line',
                title: 'No protection puts your personal assets at risk',
                desc: 'Operating without the right structure means your home, savings, and personal property are on the line if something goes wrong.',
              },
            ].map((item) => (
              <div key={item.title} className="flex gap-4 items-start">
                <div className="w-11 h-11 flex items-center justify-center rounded-xl bg-red-50 flex-shrink-0">
                  <i className={`${item.icon} text-red-500 text-xl`}></i>
                </div>
                <div>
                  <h3 className="text-sm font-black text-black mb-1">{item.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Reassurance */}
          <div className="flex items-start gap-3 bg-black rounded-xl px-5 py-4">
            <div className="w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5">
              <i className="ri-check-double-line text-[#00cfff] text-base"></i>
            </div>
            <p className="text-sm text-white font-semibold leading-relaxed">
              We make sure everything is done correctly the first time — so you can focus on running your business, not fixing paperwork.
            </p>
          </div>
        </div>

        {/* Right: image */}
        <div className="w-full h-[420px] rounded-2xl overflow-hidden">
          <img
            src="https://readdy.ai/api/search-image?query=stressed%20small%20business%20owner%20looking%20at%20confusing%20legal%20paperwork%20and%20documents%20spread%20across%20a%20desk%2C%20frustrated%20expression%2C%20California%20business%20formation%20forms%2C%20cluttered%20desk%20with%20papers%2C%20warm%20office%20lighting%2C%20realistic%20photography%2C%20relatable%20and%20empathetic%20mood&width=700&height=560&seq=bf-problem-img-v1&orientation=portrait"
            alt="Business formation mistakes"
            className="w-full h-full object-cover object-top"
          />
        </div>
      </div>
    </div>
  </section>
);

export default BFProblemSection;
