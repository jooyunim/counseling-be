import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ok, type ApiResponse } from '../common/api-response.js';
import { idSchema } from '../common/id.schema.js';
import {
  createLogSchema,
  listLogsQuerySchema,
  updateLogSchema,
  type CounselingLog,
  type CreateLogInput,
  type ListLogsQuery,
  type LogPage,
  type UpdateLogInput,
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
  async findPage(
    @Query({ schema: listLogsQuerySchema }) query: ListLogsQuery,
  ): Promise<ApiResponse<LogPage>> {
    return ok(await this.logsService.findPage(query));
  }

  @Get(':id')
  async findOne(
    @Param('id', { schema: idSchema }) id: number,
  ): Promise<ApiResponse<CounselingLog>> {
    return ok(await this.logsService.findOne(id));
  }

  @Patch(':id')
  async update(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: updateLogSchema }) input: UpdateLogInput,
  ): Promise<ApiResponse<CounselingLog>> {
    return ok(await this.logsService.update(id, input), '일지를 수정했습니다.');
  }

  @Delete(':id')
  async delete(
    @Param('id', { schema: idSchema }) id: number,
  ): Promise<ApiResponse<null>> {
    await this.logsService.delete(id);
    return ok(null, '일지를 삭제했습니다.');
  }
}
