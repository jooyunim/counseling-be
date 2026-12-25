import { Body, Controller, Get, Post } from '@nestjs/common';
import { ok, type ApiResponse } from '../common/api-response.js';
import type { Client } from '../generated/prisma/client.js';
import {
  createClientSchema,
  type CreateClientInput,
} from './clients.schema.js';
import { ClientsService } from './clients.service.js';

@Controller('clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Post()
  async create(
    @Body({ schema: createClientSchema }) input: CreateClientInput,
  ): Promise<ApiResponse<Client>> {
    return ok(
      await this.clientsService.create(input),
      '내담자를 등록했습니다.',
    );
  }

  @Get()
  async findAll(): Promise<ApiResponse<Client[]>> {
    return ok(await this.clientsService.findAll());
  }
}
