import { Controller, Get } from '@nestjs/common';
import { ok, type ApiResponse } from '../common/api-response.js';
import type { Tag } from '../generated/prisma/client.js';
import { TagsService } from './tags.service.js';

@Controller('tags')
export class TagsController {
  constructor(private readonly tagsService: TagsService) {}

  @Get()
  async findAll(): Promise<ApiResponse<Tag[]>> {
    return ok(await this.tagsService.findAll());
  }
}
