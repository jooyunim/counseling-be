import { Injectable } from '@nestjs/common';
import { PgService } from '../pg/pg.service.js';
import type {
  SearchOptions,
  SearchPage,
  SearchQuery,
  SearchResult,
} from './search.schema.js';

// $1 검색어, $2 LIKE 패턴, $3 내담자 id(없으면 NULL),
// $4 최소 점수, $5 앞뒤 글자 수, $6 최대 개수
// 정확한 결과끼리는 점수를 1로 맞춰 최신순으로 정렬한다. 조사가 붙으면 점수가 낮아지기 때문이다
// count(*) OVER ()는 LIMIT으로 자르기 전의 전체 개수다
const SEARCH_BY_KEYWORD = `
  SELECT id AS "logId",
         client_id AS "clientId",
         session_number AS "sessionNumber",
         to_char(session_date, 'YYYY-MM-DD') AS "sessionDate",
         substring(
           content
           from greatest(position(lower($1::text) in lower(content)) - $5::int, 1)
           for length($1::text) + $5::int * 2
         ) AS snippet,
         content ILIKE $2::text AS exact,
         count(*) OVER ()::int AS total
  FROM counseling_logs
  WHERE ($3::int IS NULL OR client_id = $3::int)
    AND (
      content ILIKE $2::text
      OR word_similarity($1::text, content) >= $4::real
    )
  ORDER BY exact DESC,
           CASE WHEN content ILIKE $2::text THEN 1
                ELSE word_similarity($1::text, content)
           END DESC,
           session_date DESC,
           id DESC
  LIMIT $6::int
`;

type SearchRow = SearchResult & { total: number };

@Injectable()
export class SearchRepository {
  constructor(private readonly pg: PgService) {}

  /** 검색어가 그대로 있는 일지를 먼저, 비슷한 표현이 있는 일지를 그다음에 돌려준다 */
  async searchByKeyword(
    { q, clientId }: SearchQuery,
    { minSimilarity, snippetPadding, limit }: SearchOptions,
  ): Promise<SearchPage> {
    const rows = await this.pg.query<SearchRow>(SEARCH_BY_KEYWORD, [
      q,
      `%${escapeLike(q)}%`,
      clientId ?? null,
      minSimilarity,
      snippetPadding,
      limit,
    ]);
    return {
      items: rows.map(({ total: _total, ...item }) => item),
      total: rows[0]?.total ?? 0,
    };
  }
}

/** LIKE에서 특별한 뜻이 있는 %, _, \를 일반 글자로 찾게 한다 */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}
