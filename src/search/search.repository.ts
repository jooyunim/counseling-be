import { Injectable } from '@nestjs/common';
import { PgService } from '../pg/pg.service.js';
import type {
  SearchOptions,
  SearchQuery,
  SearchResult,
} from './search.schema.js';

// $1 검색어, $2 LIKE 패턴, $3 내담자 id(없으면 NULL),
// $4 최소 점수, $5 앞뒤 글자 수, $6 최대 개수
const SEARCH_BY_KEYWORD = `
  SELECT id AS "logId",
         client_id AS "clientId",
         session_number AS "sessionNumber",
         to_char(session_date, 'YYYY-MM-DD') AS "sessionDate",
         substring(
           content
           from greatest(position($1::text in content) - $5::int, 1)
           for length($1::text) + $5::int * 2
         ) AS snippet,
         content LIKE $2::text AS exact
  FROM counseling_logs
  WHERE ($3::int IS NULL OR client_id = $3::int)
    AND (
      content LIKE $2::text
      OR word_similarity($1::text, content) >= $4::real
    )
  ORDER BY exact DESC,
           word_similarity($1::text, content) DESC,
           session_date DESC,
           id DESC
  LIMIT $6::int
`;

@Injectable()
export class SearchRepository {
  constructor(private readonly pg: PgService) {}

  /** 검색어가 그대로 있는 일지를 먼저, 비슷한 표현이 있는 일지를 그다음에 돌려준다 */
  searchByKeyword(
    { q, clientId }: SearchQuery,
    { minSimilarity, snippetPadding, limit }: SearchOptions,
  ): Promise<SearchResult[]> {
    return this.pg.query<SearchResult>(SEARCH_BY_KEYWORD, [
      q,
      `%${escapeLike(q)}%`,
      clientId ?? null,
      minSimilarity,
      snippetPadding,
      limit,
    ]);
  }
}

/** LIKE에서 특별한 뜻이 있는 %, _, \를 일반 글자로 찾게 한다 */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}
