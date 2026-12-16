import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    css: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: [
        'src/utils/format.ts',
        'src/services/api.client.ts',
        'src/routes/ProtectedRoute.tsx',
        'src/pages/auth/AuthPage.tsx',
        'src/components/ExerciseFormModal.tsx',
        'src/components/SessionExerciseCard.tsx',
        'src/components/AssignRoutineModal.tsx',
        'src/components/EvolutionChart.tsx',
        'src/components/Modal.tsx',
      ],
    },
  },
});
