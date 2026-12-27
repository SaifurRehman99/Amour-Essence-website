import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          black: "#060709",
          obsidian: "#060709",
          night: "#0B0D14",
          charcoal: "#111420",
          surface: "rgba(17, 20, 32, 0.7)",
          card: "#0E111C",
          border: "rgba(212, 175, 55, 0.2)",
          gold: {
            DEFAULT: "#D4AF37",
            light: "#F5E6B8",
            soft: "#E5C158",
            dark: "#9E7A22",
            muted: "rgba(212, 175, 55, 0.12)",
          },
          ivory: "#FAF7F2",
          sapphire: {
            DEFAULT: "#6366F1",
            muted: "rgba(99, 102, 241, 0.15)",
          }
        }
      },
      backgroundImage: {
        'glass-gradient': 'linear-gradient(135deg, rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.01))',
        'gold-gradient': 'linear-gradient(135deg, #F5E6B8 0%, #D4AF37 50%, #9E7A22 100%)',
        'gold-silk': 'linear-gradient(135deg, #DFBE76 0%, #C5A059 50%, #8C6D3B 100%)',
        'night-mesh': 'radial-gradient(ellipse at top, rgba(99, 102, 241, 0.08) 0%, transparent 60%)',
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.6)',
        'glow-gold': '0 0 25px rgba(212, 175, 55, 0.25)',
        'glow-subtle': '0 0 40px rgba(212, 175, 55, 0.12)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      keyframes: {
        shimmer: {
          '100%': { transform: 'translateX(100%)' }
        }
      }
    },
  },
  plugins: [],
};
export default config;
