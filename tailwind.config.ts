/** @type {import('tailwindcss').Config} */
export default {
    content: [
      "./index.html",
      "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
      extend: {
        // LEGIBILITY OVERRIDE — read this before "simplifying" it back.
        //
        // Tailwind's default scale tops out small: `text-xs` is 12px and
        // `text-sm` is 14px. This app used those two for roughly 2200 pieces
        // of real UI text — admin table cells, stage hints, form labels, the
        // journey timeline, nav items. At 14px on a 1440p monitor that is
        // genuinely hard to read, and it got worse on high-DPI laptops where
        // the browser downscales.
        //
        // Every size below is shifted up roughly one step, with the largest
        // sizes moved least so headings keep their hierarchy. The full default
        // scale is restated rather than spread over the default, because
        // `extend.fontSize` would MERGE with Tailwind's and the two `xs`
        // definitions would collide.
        //
        // To dial this back globally, lower `fontSize` here — do not hunt
        // through the components. If you change one size, change the whole
        // scale, or the relationship between a label and its heading breaks.
        fontSize: {
          'xs': ['0.875rem', { lineHeight: '1.15rem' }],   // 14px (was 12)
          'sm': ['1rem', { lineHeight: '1.4rem' }],          // 16px (was 14)
          'base': ['1.125rem', { lineHeight: '1.6rem' }],    // 18px (was 16)
          'lg': ['1.25rem', { lineHeight: '1.7rem' }],       // 20px (was 18)
          'xl': ['1.375rem', { lineHeight: '1.75rem' }],     // 22px (was 20)
          '2xl': ['1.625rem', { lineHeight: '2rem' }],       // 26px (was 24)
          '3xl': ['2rem', { lineHeight: '2.3rem' }],         // 32px (was 30)
          '4xl': ['2.5rem', { lineHeight: '2.6rem' }],       // 40px (was 36)
          '5xl': ['3.25rem', { lineHeight: '1' }],          // 52px (was 48)
          '6xl': ['4rem', { lineHeight: '1' }],             // 64px (was 60)
          '7xl': ['4.75rem', { lineHeight: '1' }],          // 76px (was 72)
          '8xl': ['6.25rem', { lineHeight: '1' }],          // 100px (was 96)
          '9xl': ['8rem', { lineHeight: '1' }],             // 128px
        },
        keyframes: {
          'genie-float': {
            '0%, 100%': { transform: 'translateY(0)' },
            '50%': { transform: 'translateY(-6px)' },
          },
          'genie-glow': {
            '0%, 100%': { opacity: '0.35', transform: 'scale(1)' },
            '50%': { opacity: '0.6', transform: 'scale(1.12)' },
          },
          'notification-timer': {
            from: { transform: 'scaleX(1)' },
            to: { transform: 'scaleX(0)' },
          },
        },
        animation: {
          'genie-float': 'genie-float 3s ease-in-out infinite',
          'genie-glow': 'genie-glow 3s ease-in-out infinite',
          'notification-timer': 'notification-timer 6s linear forwards',
        },
      },
    },
    plugins: [],
  }