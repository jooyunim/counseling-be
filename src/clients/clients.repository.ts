import { Injectable } from '@nestjs/common';
import type { Client } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateClientInput, UpdateClientInput } from './clients.schema.js';

@Injectable()
export class ClientsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(input: CreateClientInput): Promise<Client> {
    return this.prisma.client.create({ data: input });
  }

  findAll(): Promise<Client[]> {
    return this.prisma.client.findMany({ orderBy: { id: 'asc' } });
  }

  /** 내담자가 없으면 null, 일지가 없으면 sessionNumber가 null이다 */
  async findLastSession(
    id: number,
  ): Promise<{ sessionNumber: number | null } | null> {
    const client = await this.prisma.client.findUnique({
      where: { id },
      select: {
        logs: {
          select: { sessionNumber: true },
          orderBy: { sessionNumber: 'desc' },
          take: 1,
        },
      },
    });
    return client && { sessionNumber: client.logs[0]?.sessionNumber ?? null };
  }

  /** 값이 undefined인 필드는 그대로 둔다 */
  update(id: number, input: UpdateClientInput): Promise<Client> {
    return this.prisma.client.update({ where: { id }, data: input });
  }
}
