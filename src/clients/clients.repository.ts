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

  /** 값이 undefined인 필드는 그대로 둔다 */
  update(id: number, input: UpdateClientInput): Promise<Client> {
    return this.prisma.client.update({ where: { id }, data: input });
  }
}
