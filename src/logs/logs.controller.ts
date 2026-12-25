import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ok, type ApiResponse } from '../common/api-response.js';
import {
  createLogSchema,
  idSchema,
  listLogsQuerySchema,
  type CounselingLog,
  type CreateLogInput,
  type ListLogsQuery,
} from './logs.schema.js';
import { LogsService } from './logs.service.js';

@Controller('logs')
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  @Post()
  async create(
    @Body({ schema: createLogSchema }) input: CreateLogInput,
  ): Promise<ApiResponse<CounselingLog>> {
    return ok(await this.logsService.create(input), '일지를 저장했습니다.');
  }

  @Get()
  async findAll(
    @Query({ schema: listLogsQuerySchema }) query: ListLogsQuery,
  ): Promise<ApiResponse<CounselingLog[]>> {
    return ok(await this.logsService.findAll(query.clientId));
  }

  @Get(':id')
  async findOne(
    @Param('id', { schema: idSchema }) id: number,
  ): Promise<ApiResponse<CounselingLog>> {
    return ok(await this.logsService.findOne(id));
  }
}
