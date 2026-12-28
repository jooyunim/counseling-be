import { Injectable } from '@nestjs/common';
import type { Prisma, Tag } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CounselingLog,
  CreateLogInput,
  ListLogsQuery,
  UpdateLogInput,
} from './logs.schema.js';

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

  /** 한 페이지의 일지와, 페이지 수를 계산할 전체 개수를 함께 조회한다 */
  async findPage(
    { clientId, page }: ListLogsQuery,
    pageSize: number,
  ): Promise<{ items: CounselingLog[]; total: number }> {
    const where = { clientId };
    const [rows, total] = await Promise.all([
      this.prisma.counselingLog.findMany({
        where,
        orderBy: [{ sessionDate: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: includeTags,
      }),
      this.prisma.counselingLog.count({ where }),
    ]);
    return { items: rows.map(toCounselingLog), total };
  }

  async findById(id: number): Promise<CounselingLog | null> {
    const row = await this.prisma.counselingLog.findUnique({
      where: { id },
      include: includeTags,
    });
    return row && toCounselingLog(row);
  }

  /** 값이 undefined인 필드는 그대로 둔다. tagIds를 주면 태그를 통째로 바꾼다 */
  async update(
    id: number,
    input: Omit<UpdateLogInput, 'tags'>,
    tagIds?: number[],
  ): Promise<CounselingLog> {
    const row = await this.prisma.counselingLog.update({
      where: { id },
      data: {
        ...input,
        sessionDate: input.sessionDate && new Date(input.sessionDate),
        // 태그만 고치면 Prisma가 일지 행을 UPDATE하지 않는다. 직접 넣어 수정 시각을 남기고,
        // 행을 먼저 잠가 같은 일지의 수정과 삭제가 겹치지 않게 한다
        updatedAt: new Date(),
        tags: tagIds && {
          deleteMany: {},
          create: tagIds.map((tagId) => ({ tagId })),
        },
      },
      include: includeTags,
    });
    return toCounselingLog(row);
  }

  /** 태그 연결은 DB의 ON DELETE CASCADE로 함께 지워진다 */
  async delete(id: number): Promise<void> {
    await this.prisma.counselingLog.delete({ where: { id } });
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
