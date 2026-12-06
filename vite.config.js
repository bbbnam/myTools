import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Vercel 에 이미 있는 REACT_APP_ 환경변수를 이름 그대로 읽는다
  envPrefix: ['VITE_', 'REACT_APP_'],
  build: { outDir: 'dist' },
});
