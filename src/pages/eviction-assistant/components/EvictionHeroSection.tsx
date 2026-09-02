const EvictionHeroSection = () => {
  return (
    <section
      className="bg-[#00cfff] w-full overflow-hidden"
      style={{ paddingTop: '88px', position: 'relative' }}
    >
      <style>{`
        @keyframes evFadeInDown {
          0% { opacity: 0; transform: translateY(-24px); }
          100% { opacity: 1; transform: translateY(0px); }
        }
        .ev-headline-fadein {
          animation: evFadeInDown 0.8s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .ev-cta-btn {
          background: #111;
          color: white;
          font-weight: 900;
          padding: 18px 52px;
          font-size: 18px;
          white-space: nowrap;
          cursor: pointer;
          border: none;
          border-radius: 6px;
          text-decoration: none;
          display: inline-block;
          transition: transform 0.18s ease, background 0.18s ease;
          letter-spacing: -0.01em;
        }
        .ev-cta-btn:hover {
          transform: scale(1.04);
          background: #222;
        }
        .ev-trust-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(0,0,0,0.08);
          border-radius: 100px;
          padding: 6px 14px;
          font-size: 12px;
          font-weight: 700;
          color: #111;
        }
      `}</style>

      <div className="ev-headline-fadein" style={{ width: '100%', textAlign: 'center', padding: '28px 40px 0px' }}>
        {/* Trust badges */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '24px' }}>
          <span className="ev-trust-badge"><i className="ri-shield-check-line"></i> LDA #2018007072</span>
          <span className="ev-trust-badge"><i className="ri-map-pin-line"></i> California Licensed &amp; Bonded</span>
          <span className="ev-trust-badge"><i className="ri-time-line"></i> 24–48 Hour Turnaround</span>
        </div>

        {/* Headline */}
        <h1 style={{
          fontSize: 'clamp(28px, 4vw, 52px)',
          fontWeight: 900,
          color: '#111',
          lineHeight: 1.12,
          margin: '0 auto',
          textAlign: 'center',
          maxWidth: '820px',
          letterSpacing: '-0.02em',
        }}>
          Start the Eviction Process<br />in 24–48 Hours
        </h1>

        <p style={{
          fontSize: 'clamp(15px, 1.4vw, 18px)',
          color: '#1a1a1a',
          fontWeight: 500,
          lineHeight: 1.65,
          maxWidth: '580px',
          margin: '20px auto 0',
          textAlign: 'center',
        }}>
          We prepare your eviction documents quickly and correctly — so you can take action without delays.
        </p>

        <p style={{ fontSize: '14px', fontWeight: 700, color: '#111', marginTop: '14px', textAlign: 'center' }}>
          Prepared based on California court requirements
        </p>

        <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'center', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
          <a href="/eviction-quiz" className="ev-cta-btn">
            Start Eviction Assistant
          </a>
          <p style={{ fontSize: '13px', color: '#1a1a1a', fontWeight: 600 }}>
            Most people finish in under 2 minutes
          </p>
          <p style={{ fontSize: '11px', color: '#444', fontWeight: 400, marginTop: '-4px' }}>
            No commitment required &mdash; see how it works first
          </p>
        </div>
      </div>

      {/* Bottom image row */}
      <div style={{
        width: '100%',
        position: 'relative',
        marginTop: '20px',
        height: '160px',
      }}>
        <div style={{ position: 'absolute', left: '60px', bottom: '0', zIndex: 10 }}>
          <img
            src="https://images.squarespace-cdn.com/content/v1/66831174ab4e9136c1c7a369/fdd9c668-922e-4aa3-a11a-591bc9eeec93/half.png"
            alt="Legal Document Genie Character"
            style={{ width: 'auto', height: '220px', display: 'block', objectFit: 'contain', objectPosition: 'bottom' }}
          />
        </div>
        <div style={{ position: 'absolute', right: '40px', bottom: '0', zIndex: 10 }}>
          <img
            src="https://images.squarespace-cdn.com/content/v1/66831174ab4e9136c1c7a369/0fed592d-3aa1-45ac-be4c-513c30c58b0b/Artboard+9.png"
            alt="Genie Lamp"
            style={{ height: '70px', width: 'auto', objectFit: 'contain' }}
          />
        </div>
      </div>
    </section>
  );
};

export default EvictionHeroSection;
