import { execFileSync } from 'node:child_process';
import { TEST_DATABASE_URL } from './test-database.js';

/** 테스트 DB가 없으면 만들고, 마이그레이션을 모두 적용한다 */
export default function setup(): void {
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: 'pipe',
  });
}
