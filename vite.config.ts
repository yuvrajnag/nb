import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  css: {
    modules: {
      localsConvention: 'camelCaseOnly',
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/react-router')
          ) {
            return 'vendor-react';
          }
          if (id.includes('/src/data/leaderboardData')) {
            return 'data-leaderboard';
          }
          if (id.includes('/src/data/winnersData') || id.includes('/src/data/diceBdayWinners')) {
            return 'data-winners';
          }
          if (id.includes('/src/data/zenoData')) {
            return 'data-zeno';
          }
        },
      },
    },
  },
});
