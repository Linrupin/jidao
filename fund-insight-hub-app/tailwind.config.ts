import type { Config } from 'tailwindcss';

// Fund Insight Hub — 设计令牌，从原型 colors_and_type.css 迁移
const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#0B2545',
          50: '#F4F7FA',
          100: '#E8EEF4',
          200: '#CFDAE8',
          300: '#A8C0D9',
          400: '#7AA0C5',
          500: '#4A7DAE',
          600: '#2E6196',
          700: '#1E4A7A',
          800: '#133561',
          900: '#0B2545',
        },
        accent: { DEFAULT: '#C8A24B', light: '#D6B468', lighter: '#E0C68A' },
        up: { DEFAULT: '#16A085', bg: '#E6F5F1' },
        down: { DEFAULT: '#C0392B', bg: '#FAEAE8' },
        flat: '#7F8C8D',
        surface: { DEFAULT: '#FFFFFF', alt: '#F8FAFC' },
        border: { DEFAULT: '#E1E7EE', strong: '#C8D2DE' },
        ink: { DEFAULT: '#0F1B2D', muted: '#5A6B7E', subtle: '#8A99AC' },
        // semantic aliases mapped to tailwind tokens
        bg: { DEFAULT: '#F4F7FA' },
      },
      fontFamily: {
        sans: ['Inter', 'PingFang SC', 'Microsoft YaHei', 'sans-serif'],
        mono: ['JetBrains Mono', 'SF Mono', 'Menlo', 'monospace'],
      },
      borderRadius: { sm: '4px', md: '8px', lg: '12px' },
      boxShadow: {
        sm: '0 1px 2px rgba(11, 37, 69, 0.04)',
        md: '0 4px 12px rgba(11, 37, 69, 0.05)',
        lg: '0 8px 28px rgba(11, 37, 69, 0.10)',
        floating: '0 12px 40px rgba(11, 37, 69, 0.14)',
      },
    },
  },
  plugins: [],
};

export default config;
