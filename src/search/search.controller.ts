import { Controller, Get, Query } from '@nestjs/common';
import { ok, type ApiResponse } from '../common/api-response.js';
import {
  searchQuerySchema,
  type SearchQuery,
  type SearchResult,
} from './search.schema.js';
import { SearchService } from './search.service.js';

@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  async search(
    @Query({ schema: searchQuerySchema }) query: SearchQuery,
  ): Promise<ApiResponse<SearchResult[]>> {
    return ok(await this.searchService.search(query));
  }
}
