import { z } from 'zod';

const MAX_INT = 2_147_483_647; // PostgreSQL INTEGER 최댓값

export const idSchema = z.coerce
  .number('숫자여야 합니다.')
  .int('정수여야 합니다.')
  .positive('1 이상이어야 합니다.')
  .max(MAX_INT, '값이 너무 큽니다.');

export const createLogSchema = z.strictObject({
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
  sessionDate: z.iso.date('날짜는 YYYY-MM-DD 형식이어야 합니다.'),
  content: z
    .string('본문을 입력해 주세요.')
    .trim()
    .min(1, '본문을 입력해 주세요.')
    .max(10_000, '본문은 10,000자까지 쓸 수 있습니다.'),
  tags: z
    .array(
      z.string('태그는 문자열이어야 합니다.').max(50, '태그가 너무 깁니다.'),
    )
    .max(5, '태그는 5개까지 고를 수 있습니다.')
    .refine(
      (tags) => new Set(tags).size === tags.length,
      '태그가 중복됐습니다.',
    )
    .default([]),
});

export const listLogsQuerySchema = z.strictObject({
  clientId: idSchema.optional(),
});

export type CreateLogInput = z.infer<typeof createLogSchema>;
export type ListLogsQuery = z.infer<typeof listLogsQuerySchema>;

export interface CounselingLog extends CreateLogInput {
  id: number;
  createdAt: string;
  updatedAt: string;
}
