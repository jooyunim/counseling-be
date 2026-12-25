import { Injectable } from '@nestjs/common';
import type { Client } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateClientInput } from './clients.schema.js';

@Injectable()
export class ClientsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(input: CreateClientInput): Promise<Client> {
    return this.prisma.client.create({ data: input });
  }

  findAll(): Promise<Client[]> {
    return this.prisma.client.findMany({ orderBy: { id: 'asc' } });
  }
}
