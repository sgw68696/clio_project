/** @type {import('tailwindcss').Config} */
export default {
    content: [
      "./index.html",
      "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
      extend: {
        keyframes: {
          'genie-float': {
            '0%, 100%': { transform: 'translateY(0)' },
            '50%': { transform: 'translateY(-6px)' },
          },
          'genie-glow': {
            '0%, 100%': { opacity: '0.35', transform: 'scale(1)' },
            '50%': { opacity: '0.6', transform: 'scale(1.12)' },
          },
        },
        animation: {
          'genie-float': 'genie-float 3s ease-in-out infinite',
          'genie-glow': 'genie-glow 3s ease-in-out infinite',
        },
      },
    },
    plugins: [],
  }