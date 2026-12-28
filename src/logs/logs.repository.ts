import { Injectable } from '@nestjs/common';
import type { Prisma, Tag } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CounselingLog, CreateLogInput } from './logs.schema.js';

// 태그는 기본 목록 순서(id)대로 돌려준다
const includeTags = {
  tags: { include: { tag: true }, orderBy: { tagId: 'asc' } },
} satisfies Prisma.CounselingLogInclude;

type LogRow = Prisma.CounselingLogGetPayload<{ include: typeof includeTags }>;

@Injectable()
export class LogsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findTagsByNames(names: string[]): Promise<Tag[]> {
    return this.prisma.tag.findMany({ where: { name: { in: names } } });
  }

  /** 일지와 태그 연결을 한 트랜잭션으로 저장한다 */
  async create(
    input: Omit<CreateLogInput, 'tags'>,
    tagIds: number[],
  ): Promise<CounselingLog> {
    const row = await this.prisma.counselingLog.create({
      data: {
        ...input,
        sessionDate: new Date(input.sessionDate),
        tags: { create: tagIds.map((tagId) => ({ tagId })) },
      },
      include: includeTags,
    });
    return toCounselingLog(row);
  }

  async findAll(clientId?: number): Promise<CounselingLog[]> {
    const rows = await this.prisma.counselingLog.findMany({
      where: { clientId },
      orderBy: [{ sessionDate: 'desc' }, { id: 'desc' }],
      include: includeTags,
    });
    return rows.map(toCounselingLog);
  }

  async findById(id: number): Promise<CounselingLog | null> {
    const row = await this.prisma.counselingLog.findUnique({
      where: { id },
      include: includeTags,
    });
    return row && toCounselingLog(row);
  }
}

function toCounselingLog(row: LogRow): CounselingLog {
  return {
    id: row.id,
    clientId: row.clientId,
    sessionNumber: row.sessionNumber,
    // DATE 컬럼은 UTC 자정의 Date로 나오므로 앞의 날짜 부분만 쓴다
    sessionDate: row.sessionDate.toISOString().slice(0, 10),
    content: row.content,
    tags: row.tags.map(({ tag }) => tag.name),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
