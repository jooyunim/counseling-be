import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // 로그인이 없으므로 내 컴퓨터에서만 접속을 받는다. 배포할 때 다시 정한다
  await app.listen(process.env.PORT ?? 4000, '127.0.0.1');
}
await bootstrap();
