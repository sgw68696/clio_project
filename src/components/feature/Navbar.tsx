import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '@/hooks/useCart';

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const { totalCount, openCart } = useCart();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handlePricing = (e: React.MouseEvent) => {
    e.preventDefault();
    setMobileOpen(false);
    if (window.location.pathname === '/') {
      const el = document.getElementById('pricing-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/');
      // Wait for navigation to complete, then scroll
      setTimeout(() => {
        const el = document.getElementById('pricing-section');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 300);
    }
  };

  const handleFaqs = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate('/faqs');
    setMobileOpen(false);
  };

  return (
    <header
      id="main-navbar"
      className={`navbar-font-scale sticky top-0 left-0 w-full z-50 transition-all duration-300 ${
        scrolled ? 'bg-white border-b border-gray-100' : 'bg-[#00cfff]'
      }`}
    >
      <div className="w-full px-6 lg:px-10 flex items-center justify-between h-[80px]">
        {/* Logo */}
        <Link to="/" className="flex-shrink-0">
          <img
            src="https://images.squarespace-cdn.com/content/v1/66831174ab4e9136c1c7a369/a726d23d-0a32-41f4-8c5c-fdc69490c1fd/logo.png?format=1500w"
            alt="The Legal Document GENIE"
            className="h-11 w-auto object-contain"
          />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-0.5 text-sm font-semibold text-gray-900 flex-1 ml-8">
          {/* Home */}
          <Link
            to="/"
            className="whitespace-nowrap cursor-pointer px-3 py-2 rounded-md text-gray-700 hover:text-gray-900 hover:bg-black/5 transition-colors"
          >
            Home
          </Link>

          {/* Services dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setServicesOpen(true)}
            onMouseLeave={() => setServicesOpen(false)}
          >
            <button className="whitespace-nowrap cursor-pointer px-3 py-2 rounded-md text-gray-700 hover:text-gray-900 hover:bg-black/5 transition-colors flex items-center gap-1">
              Services <i className="ri-arrow-down-s-line text-xs"></i>
            </button>
            {servicesOpen && (
              <div className="absolute top-full left-0 pt-1 w-70">
                <div className="bg-white border border-gray-100 rounded-xl py-2 shadow-sm">
                  <Link
                    to="/divorces"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 cursor-pointer whitespace-nowrap font-semibold"
                    onClick={() => setServicesOpen(false)}
                  >
                    <i className="ri-heart-line text-[#009ab8] text-sm"></i>
                    Uncontested Divorce
                  </Link>
                  <Link
                    to="/child-custody"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 cursor-pointer whitespace-nowrap font-semibold"
                    onClick={() => setServicesOpen(false)}
                  >
                    <i className="ri-parent-line text-[#009ab8] text-sm"></i>
                    Child Custody &amp; Visitation
                  </Link>
                  <Link
                    to="/restraining-order"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 cursor-pointer whitespace-nowrap font-semibold"
                    onClick={() => setServicesOpen(false)}
                  >
                    <i className="ri-shield-check-line text-[#009ab8] text-sm"></i>
                    Restraining Orders
                  </Link>
                  <div className="h-px bg-gray-100 my-1 mx-3"></div>
                  <Link
                    to="/eviction-assistant"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 cursor-pointer whitespace-nowrap"
                    onClick={() => setServicesOpen(false)}
                  >
                    <i className="ri-building-line text-gray-400 text-sm"></i>
                    Eviction Services
                  </Link>
                  <Link
                    to="/small-claims"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 cursor-pointer whitespace-nowrap"
                    onClick={() => setServicesOpen(false)}
                  >
                    <i className="ri-money-dollar-circle-line text-gray-400 text-sm"></i>
                    Small Claims Services
                  </Link>
                  <Link
                    to="/business-formation"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 cursor-pointer whitespace-nowrap"
                    onClick={() => setServicesOpen(false)}
                  >
                    <i className="ri-building-2-line text-gray-400 text-sm"></i>
                    Business Formation
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* How It Works */}
          <Link
            to="/services"
            className="whitespace-nowrap cursor-pointer px-3 py-2 rounded-md text-gray-700 hover:text-gray-900 hover:bg-black/5 transition-colors"
          >
            How It Works
          </Link>

          {/* Pricing */}
          <a
            href="/#pricing-section"
            onClick={handlePricing}
            className="whitespace-nowrap cursor-pointer px-3 py-2 rounded-md text-gray-700 hover:text-gray-900 hover:bg-black/5 transition-colors"
          >
            Pricing
          </a>

          {/* FAQs */}
          <a
            href="/faqs"
            onClick={handleFaqs}
            className="whitespace-nowrap cursor-pointer px-3 py-2 rounded-md text-gray-700 hover:text-gray-900 hover:bg-black/5 transition-colors"
          >
            FAQs
          </a>

          {/* Spacer */}
          <div className="flex-1" />

          {/* More dropdown (About, Contact, Login, Español) */}
          <div
            className="relative"
            onMouseEnter={() => setMoreOpen(true)}
            onMouseLeave={() => setMoreOpen(false)}
          >
            <button className="whitespace-nowrap cursor-pointer px-3 py-2 rounded-md text-gray-700 hover:text-gray-900 hover:bg-black/5 transition-colors flex items-center gap-1">
              More <i className="ri-arrow-down-s-line text-xs"></i>
            </button>
            {moreOpen && (
              <div className="absolute top-full right-0 pt-1 w-52">
                <div className="bg-white border border-gray-100 rounded-xl py-2 shadow-sm">
                  <Link to="/about-us" className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 cursor-pointer whitespace-nowrap" onClick={() => setMoreOpen(false)}>About Us</Link>
                  <Link to="/what-we-do" className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 cursor-pointer whitespace-nowrap" onClick={() => setMoreOpen(false)}>What We Do</Link>
                  <Link to="/why-us" className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 cursor-pointer whitespace-nowrap" onClick={() => setMoreOpen(false)}>Why Us</Link>
                  <Link to="/what-to-expect" className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 cursor-pointer whitespace-nowrap" onClick={() => setMoreOpen(false)}>What To Expect</Link>
                  <div className="h-px bg-gray-100 my-1" />
                  <Link to="/contact-us" className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 cursor-pointer whitespace-nowrap" onClick={() => setMoreOpen(false)}>Contact Us</Link>
                  <Link to="/client/login" className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 cursor-pointer whitespace-nowrap" onClick={() => setMoreOpen(false)}>Login</Link>
                  <a href="https://translate.google.com/translate?hl=es&sl=en&u=https://thelegaldocumentgenie.com" target="_blank" rel="noopener noreferrer" className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 cursor-pointer whitespace-nowrap">Español</a>
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* Social icons + Cart + Start Here CTA */}
        <div className="hidden md:flex items-center gap-2 ml-3">
          <a href="https://www.instagram.com/legaldocgenie" target="_blank" rel="noopener noreferrer"
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-black/10 text-gray-700 hover:text-gray-900 transition-colors cursor-pointer">
            <i className="ri-instagram-line text-base"></i>
          </a>
          <a href="https://www.tiktok.com/@legaldocgenie" target="_blank" rel="noopener noreferrer"
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-black/10 text-gray-700 hover:text-gray-900 transition-colors cursor-pointer">
            <i className="ri-tiktok-line text-base"></i>
          </a>
          <a href="https://www.facebook.com/legaldocgenie" target="_blank" rel="noopener noreferrer"
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-black/10 text-gray-700 hover:text-gray-900 transition-colors cursor-pointer">
            <i className="ri-facebook-line text-base"></i>
          </a>
          <div className="w-px h-5 bg-gray-300 mx-1"></div>
          <button
            onClick={openCart}
            className="relative w-10 h-10 flex items-center justify-center cursor-pointer text-gray-900 hover:text-black transition-colors rounded-md hover:bg-black/10"
            aria-label="Open cart"
          >
            <i className="ri-shopping-cart-2-line text-xl"></i>
            {totalCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-5 h-5 flex items-center justify-center bg-gray-900 text-white text-13px font-black rounded-full leading-none">
                {totalCount > 9 ? '9+' : totalCount}
              </span>
            )}
          </button>
          <Link
            to="/divorce-assistant"
            className="whitespace-nowrap cursor-pointer bg-gray-900 text-white font-black text-sm px-5 py-2.5 rounded-md hover:bg-gray-800 transition-colors"
          >
            Start Here
          </Link>
        </div>

        {/* Mobile: cart + hamburger */}
        <div className="md:hidden flex items-center gap-2">
          <button
            onClick={openCart}
            className="relative w-9 h-9 flex items-center justify-center cursor-pointer text-gray-900"
            aria-label="Open cart"
          >
            <i className="ri-shopping-cart-2-line text-xl"></i>
            {totalCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 flex items-center justify-center bg-gray-900 text-white text-12px font-black rounded-full leading-none">
                {totalCount > 9 ? '9+' : totalCount}
              </span>
            )}
          </button>
          <button
            className="w-9 h-9 flex items-center justify-center cursor-pointer text-gray-900"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <i className="ri-close-line text-2xl"></i> : <i className="ri-menu-line text-2xl"></i>}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 px-6 py-5 flex flex-col gap-1 text-sm font-semibold text-gray-900">
          <Link to="/" className="px-3 py-2.5 rounded-md hover:bg-gray-50 cursor-pointer whitespace-nowrap" onClick={() => setMobileOpen(false)}>Home</Link>
          <div className="h-px bg-gray-100 my-1" />
          <p className="px-3 pt-1 pb-0.5 text-xs font-bold text-gray-400 uppercase tracking-wider">Services</p>
          <Link
            to="/divorces"
            className="px-3 py-2.5 rounded-md bg-gray-900 text-white text-sm font-black cursor-pointer whitespace-nowrap flex items-center gap-2"
            onClick={() => setMobileOpen(false)}
          >
            <i className="ri-heart-line text-sm"></i> Uncontested Divorce
          </Link>
          <Link
            to="/child-custody"
            className="px-3 py-2.5 rounded-md hover:bg-gray-50 cursor-pointer whitespace-nowrap flex items-center gap-2 text-sm text-gray-700"
            onClick={() => setMobileOpen(false)}
          >
            <i className="ri-parent-line text-sm text-[#009ab8]"></i> Child Custody &amp; Visitation
          </Link>
          <Link
            to="/restraining-order"
            className="px-3 py-2.5 rounded-md hover:bg-gray-50 cursor-pointer whitespace-nowrap flex items-center gap-2 text-sm text-gray-700 font-semibold"
            onClick={() => setMobileOpen(false)}
          >
            <i className="ri-shield-check-line text-sm text-[#009ab8]"></i> Restraining Orders
          </Link>
          <div className="h-px bg-gray-100 my-1" />
          <Link
            to="/eviction-assistant"
            className="px-3 py-2.5 rounded-md hover:bg-gray-50 cursor-pointer whitespace-nowrap flex items-center gap-2 text-sm text-gray-700"
            onClick={() => setMobileOpen(false)}
          >
            <i className="ri-building-line text-sm text-gray-400"></i> Eviction Services
          </Link>
          <Link
            to="/small-claims"
            className="px-3 py-2.5 rounded-md hover:bg-gray-50 cursor-pointer whitespace-nowrap flex items-center gap-2 text-sm text-gray-700"
            onClick={() => setMobileOpen(false)}
          >
            <i className="ri-money-dollar-circle-line text-sm text-gray-400"></i> Small Claims Services
          </Link>
          <Link
            to="/business-formation"
            className="px-3 py-2.5 rounded-md hover:bg-gray-50 cursor-pointer whitespace-nowrap flex items-center gap-2 text-sm text-gray-700"
            onClick={() => setMobileOpen(false)}
          >
            <i className="ri-building-2-line text-sm text-gray-400"></i> Business Formation
          </Link>
          <div className="h-px bg-gray-100 my-1" />
          <Link to="/services" className="px-3 py-2.5 rounded-md hover:bg-gray-50 cursor-pointer whitespace-nowrap" onClick={() => setMobileOpen(false)}>How It Works</Link>
          <a href="/#pricing-section" onClick={handlePricing} className="px-3 py-2.5 rounded-md hover:bg-gray-50 cursor-pointer whitespace-nowrap">Pricing</a>
          <Link to="/faqs" className="px-3 py-2.5 rounded-md hover:bg-gray-50 cursor-pointer whitespace-nowrap" onClick={() => setMobileOpen(false)}>FAQs</Link>
          <div className="h-px bg-gray-100 my-1" />
          <Link to="/about-us" className="px-3 py-2.5 rounded-md hover:bg-gray-50 cursor-pointer whitespace-nowrap" onClick={() => setMobileOpen(false)}>About Us</Link>
          <Link to="/contact-us" className="px-3 py-2.5 rounded-md hover:bg-gray-50 cursor-pointer whitespace-nowrap" onClick={() => setMobileOpen(false)}>Contact Us</Link>
          <Link to="/client/login" className="px-3 py-2.5 rounded-md hover:bg-gray-50 cursor-pointer whitespace-nowrap" onClick={() => setMobileOpen(false)}>Login</Link>
          <a href="https://translate.google.com/translate?hl=es&sl=en&u=https://thelegaldocumentgenie.com" target="_blank" rel="noopener noreferrer" className="px-3 py-2.5 rounded-md hover:bg-gray-50 cursor-pointer whitespace-nowrap">Español</a>
          <div className="h-px bg-gray-100 my-1" />
          {/* Social icons */}
          <div className="flex items-center gap-3 px-3 py-2">
            <a
              href="https://www.instagram.com/legaldocgenie"
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-900 hover:text-white text-gray-600 transition-colors cursor-pointer"
            >
              <i className="ri-instagram-line text-base"></i>
            </a>
            <a
              href="https://www.tiktok.com/@legaldocgenie"
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-900 hover:text-white text-gray-600 transition-colors cursor-pointer"
            >
              <i className="ri-tiktok-line text-base"></i>
            </a>
            <a
              href="https://www.facebook.com/legaldocgenie"
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-900 hover:text-white text-gray-600 transition-colors cursor-pointer"
            >
              <i className="ri-facebook-line text-base"></i>
            </a>
          </div>
          <Link
            to="/divorce-assistant"
            className="bg-gray-900 text-white font-black text-sm px-4 py-3 rounded-md whitespace-nowrap cursor-pointer text-center mt-1"
            onClick={() => setMobileOpen(false)}
          >
            Start Here
          </Link>
        </div>
      )}
    </header>
  );
};

export default Navbar;
