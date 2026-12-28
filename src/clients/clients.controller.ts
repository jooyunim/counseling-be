import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ok, type ApiResponse } from '../common/api-response.js';
import { idSchema } from '../common/id.schema.js';
import type { Client } from '../generated/prisma/client.js';
import {
  createClientSchema,
  updateClientSchema,
  type CreateClientInput,
  type UpdateClientInput,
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

  @Get(':id/next-session')
  async getNextSession(
    @Param('id', { schema: idSchema }) id: number,
  ): Promise<ApiResponse<{ sessionNumber: number }>> {
    return ok({
      sessionNumber: await this.clientsService.getNextSessionNumber(id),
    });
  }

  @Patch(':id')
  async update(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: updateClientSchema }) input: UpdateClientInput,
  ): Promise<ApiResponse<Client>> {
    return ok(
      await this.clientsService.update(id, input),
      '내담자 정보를 수정했습니다.',
    );
  }
}
