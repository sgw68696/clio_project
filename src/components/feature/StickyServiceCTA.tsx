import { useState, useEffect, useRef } from 'react';

interface StickyServiceCTAProps {
  serviceName: string;
  startingPrice: string;
  shopifyUrl?: string;
  packageAnchor?: string;
}

const StickyServiceCTA = ({
  serviceName,
  startingPrice,
  shopifyUrl = 'https://puzzfn-jt.myshopify.com/',
  packageAnchor = '#packages',
}: StickyServiceCTAProps) => {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const footerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      if (dismissed) return;

      const scrollY = window.scrollY;
      const windowHeight = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;

      // Show after scrolling 400px
      const shouldShow = scrollY > 400;

      // Hide when near footer (last 400px of page)
      const nearFooter = scrollY + windowHeight > docHeight - 400;

      setVisible(shouldShow && !nearFooter);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [dismissed]);

  if (dismissed) return null;

  return (
    <div
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ease-out w-[calc(100%-3rem)] max-w-2xl ${
        visible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-8 pointer-events-none'
      }`}
    >
      <div className="bg-black border-2 border-[#00cfff] flex items-center justify-between gap-4 px-5 py-4">
        {/* Left — service info */}
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-10 h-10 flex items-center justify-center bg-[#00cfff] flex-shrink-0">
            <i className="ri-file-text-line text-black text-lg"></i>
          </div>
          <div className="min-w-0">
            <p className="text-white font-black text-sm leading-tight whitespace-nowrap">{serviceName}</p>
            <p className="text-gray-400 text-xs mt-0.5">
              Starting at <span className="text-[#00cfff] font-black">{startingPrice}</span>
              <span className="text-gray-600 mx-1">·</span>
              <span className="text-gray-400">Flat fee · 48-hr turnaround</span>
            </p>
          </div>
        </div>

        {/* Right — CTAs + dismiss */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <a
            href={packageAnchor}
            className="hidden sm:block bg-white/10 text-white font-black px-4 py-2.5 whitespace-nowrap cursor-pointer hover:bg-white/20 transition-colors text-xs uppercase tracking-wider border border-white/20"
          >
            See Packages
          </a>
          <a
            href={shopifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[#00cfff] text-black font-black px-5 py-2.5 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors text-xs uppercase tracking-wider"
          >
            Get Started &rarr;
          </a>
          <button
            onClick={() => setDismissed(true)}
            className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-white transition-colors cursor-pointer flex-shrink-0"
            aria-label="Dismiss"
          >
            <i className="ri-close-line text-base"></i>
          </button>
        </div>
      </div>
    </div>
  );
};

export default StickyServiceCTA;
