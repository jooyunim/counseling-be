import { z } from 'zod';
import { hasAnyField } from '../common/has-any-field.js';
import { idSchema, MAX_INT } from '../common/id.schema.js';
import { removeNul } from '../common/remove-nul.js';

export const LOGS_PAGE_SIZE = 15;

const MIN_SESSION_DATE = '1900-01-01';

/** 서버 시간대와 관계없이 한국 기준 오늘 날짜를 YYYY-MM-DD로 돌려준다 */
function todayInKorea(): string {
  // sv-SE는 날짜를 YYYY-MM-DD로 표시하는 형식이다
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(
    new Date(),
  );
}

const logFields = {
  clientId: z
    .number('내담자를 선택해 주세요.')
    .int('내담자를 선택해 주세요.')
    .positive('내담자를 선택해 주세요.')
    .max(MAX_INT, '내담자를 선택해 주세요.'),
  sessionNumber: z
    .number('회기 번호를 입력해 주세요.')
    .int('회기 번호는 정수여야 합니다.')
    .positive('회기 번호는 1 이상이어야 합니다.')
    .max(MAX_INT, '회기 번호가 너무 큽니다.'),
  sessionDate: z.iso
    .date({ error: '날짜는 YYYY-MM-DD 형식이어야 합니다.', abort: true })
    // YYYY-MM-DD는 문자열로 비교해도 날짜 순서와 같다
    .refine((date) => date >= MIN_SESSION_DATE, '상담일을 확인해 주세요.')
    .refine(
      (date) => date <= todayInKorea(),
      '상담일은 오늘 이후일 수 없습니다.',
    ),
  content: z
    .string('본문을 입력해 주세요.')
    .overwrite(removeNul)
    .trim()
    .min(1, '본문을 입력해 주세요.')
    .max(10_000, '본문은 10,000자까지 쓸 수 있습니다.'),
  tags: z
    .array(
      z
        .string('태그는 문자열이어야 합니다.')
        .max(50, '태그가 너무 깁니다.')
        .refine(
          (tag) => !tag.includes('\0'),
          '태그에 쓸 수 없는 문자가 있습니다.',
        ),
    )
    .max(5, '태그는 5개까지 고를 수 있습니다.')
    .refine(
      (tags) => new Set(tags).size === tags.length,
      '태그가 중복됐습니다.',
    ),
};

export const createLogSchema = z.strictObject({
  ...logFields,
  tags: logFields.tags.default([]),
});

// 보낸 필드만 고친다. tags에 기본값을 두면 본문만 고쳐도 태그가 모두 지워진다
export const updateLogSchema = z
  .strictObject(logFields)
  .partial()
  .refine(hasAnyField, '수정할 내용을 입력해 주세요.');

export const listLogsQuerySchema = z.strictObject({
  clientId: idSchema.optional(),
  page: z.coerce
    .number('페이지는 숫자여야 합니다.')
    .int('페이지는 정수여야 합니다.')
    .positive('페이지는 1 이상이어야 합니다.')
    .max(1_000_000, '페이지가 너무 큽니다.')
    .default(1),
});

export type CreateLogInput = z.infer<typeof createLogSchema>;
export type UpdateLogInput = z.infer<typeof updateLogSchema>;
export type ListLogsQuery = z.infer<typeof listLogsQuerySchema>;

export interface LogPage {
  items: CounselingLog[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CounselingLog extends CreateLogInput {
  id: number;
  createdAt: string;
  updatedAt: string;
}
