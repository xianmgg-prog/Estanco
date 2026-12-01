import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        success: '#15803d',
        warning: '#b45309',
        error: '#b91c1c',
      },
    },
  },
  plugins: [],
};
export default config;
