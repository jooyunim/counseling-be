import { z } from 'zod';

export const MAX_INT = 2_147_483_647; // PostgreSQL INTEGER 최댓값

/** 주소에 들어오는 id. 문자열로 오므로 숫자로 바꾼다 */
export const idSchema = z.coerce
  .number('숫자여야 합니다.')
  .int('정수여야 합니다.')
  .positive('1 이상이어야 합니다.')
  .max(MAX_INT, '값이 너무 큽니다.');
