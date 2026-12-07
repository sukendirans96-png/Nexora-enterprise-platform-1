import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        nexora: {
          midnight: 'var(--bg-midnight)',
          surface: 'var(--bg-surface)',
          elevated: 'var(--bg-elevated)',
          indigo: '#1E1B4B',
          violet: '#5046E5',
          'soft-violet': '#8B7CF6',
          blue: '#2078CF',
          'text-primary': 'var(--text-primary)',
          'text-secondary': 'var(--text-secondary)',
          'text-muted': 'var(--text-muted)',
          border: 'var(--border-subtle)',
          rose: '#E97DA6',
          green: '#6B9071',
          amber: '#F59E0B',
          red: '#EF4444',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        'nexora-card': '0 10px 30px -10px rgba(11, 15, 26, 0.65), 0 0 0 1px rgba(139, 124, 246, 0.12)',
        'nexora-glow': '0 0 28px -6px rgba(80, 70, 229, 0.45)',
        'nexora-blue': '0 0 24px -6px rgba(32, 120, 207, 0.35)',
      },
      backgroundImage: {
        'nexora-grid': 'radial-gradient(rgba(139, 124, 246, 0.08) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};

export default config;
