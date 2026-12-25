import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

// 거의 모든 기능이 DB를 쓰므로, 모듈마다 import하지 않도록 전역으로 등록한다
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
