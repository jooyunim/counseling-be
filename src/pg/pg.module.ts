import { Global, Module } from '@nestjs/common';
import { PgService } from './pg.service.js';

// PrismaModule처럼 모듈마다 import하지 않도록 전역으로 등록한다
@Global()
@Module({
  providers: [PgService],
  exports: [PgService],
})
export class PgModule {}
