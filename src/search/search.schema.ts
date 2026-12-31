import { z } from 'zod';
import { idSchema } from '../common/id.schema.js';
import { removeNul } from '../common/remove-nul.js';

export const searchQuerySchema = z.strictObject({
  q: z
    .string('검색어를 입력해 주세요.')
    .overwrite(removeNul)
    .trim()
    .min(1, '검색어를 입력해 주세요.')
    .max(100, '검색어는 100자까지 쓸 수 있습니다.'),
  clientId: idSchema.optional(),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;

export interface SearchOptions {
  /** 비슷한 표현으로 볼 최소 점수 (0~1) */
  minSimilarity: number;
  /** 검색어 앞뒤로 보여줄 글자 수 */
  snippetPadding: number;
  /** 최대 결과 개수 */
  limit: number;
}

export interface SearchResult {
  logId: number;
  clientId: number;
  sessionNumber: number;
  sessionDate: string;
  snippet: string;
  /** false면 비슷한 표현으로 찾은 일지라 snippet에 검색어가 없을 수 있다 */
  exact: boolean;
}

export interface SearchPage {
  items: SearchResult[];
  /** 최대 개수로 자르기 전의 전체 개수. items보다 많으면 일부만 보여준 것이다 */
  total: number;
}
