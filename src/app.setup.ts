import type { NestExpressApplication } from '@nestjs/platform-express';

// 기본 파서는 HTML 폼도 받으므로 끄고, setupApp에서 JSON 파서만 켠다
export const APP_OPTIONS = { bodyParser: false };

/** main.ts와 e2e 테스트가 같은 설정을 쓰게 한다 */
export function setupApp(app: NestExpressApplication): void {
  // HTML 폼은 CORS 확인 없이 다른 사이트에서도 보낼 수 있으므로 JSON 본문만 받는다
  app.useBodyParser('json');
  // 다른 사이트가 응답을 읽거나 JSON을 보내지 못하게 한다. 배포할 때 주소를 다시 정한다
  app.enableCors({ origin: 'http://localhost:3000' });
}
