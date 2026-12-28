import type { PrismaService } from '../src/prisma/prisma.service.js';

/** 기본 태그만 남기고 비운다. 일지가 내담자를 참조하므로 일지부터 지운다 */
export async function clearDatabase(prisma: PrismaService): Promise<void> {
  await prisma.counselingLog.deleteMany();
  await prisma.client.deleteMany();
}
