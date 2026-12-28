import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { APP_OPTIONS, setupApp } from './app.setup.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule,
    APP_OPTIONS,
  );
  setupApp(app);
  // 로그인이 없으므로 내 컴퓨터에서만 접속을 받는다. 배포할 때 다시 정한다
  await app.listen(process.env.PORT ?? 4000, '127.0.0.1');
}
await bootstrap();
