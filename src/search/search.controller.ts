import { Controller, Get, Query } from '@nestjs/common';
import { ok, type ApiResponse } from '../common/api-response.js';
import {
  searchQuerySchema,
  type SearchPage,
  type SearchQuery,
} from './search.schema.js';
import { SearchService } from './search.service.js';

@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  async search(
    @Query({ schema: searchQuerySchema }) query: SearchQuery,
  ): Promise<ApiResponse<SearchPage>> {
    return ok(await this.searchService.search(query));
  }
}
