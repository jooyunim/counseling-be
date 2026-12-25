import { defineConfig } from 'vitest/config';
import { TEST_DATABASE_URL } from './test/test-database.js';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // 개발용 DB를 건드리지 않도록 테스트 전용 DB를 쓴다
    env: { DATABASE_URL: TEST_DATABASE_URL },
    globalSetup: './test/global-setup.ts',
  },
});
