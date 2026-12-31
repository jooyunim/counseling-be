import { Injectable } from '@nestjs/common';
import { SearchRepository } from './search.repository.js';
import type {
  SearchOptions,
  SearchQuery,
  SearchResult,
} from './search.schema.js';

const KEYWORD_OPTIONS: SearchOptions = {
  minSimilarity: 0.5,
  snippetPadding: 30,
  limit: 50,
};

@Injectable()
export class SearchService {
  constructor(private readonly searchRepository: SearchRepository) {}

  search(query: SearchQuery): Promise<SearchResult[]> {
    return this.searchRepository.searchByKeyword(query, KEYWORD_OPTIONS);
  }
}
