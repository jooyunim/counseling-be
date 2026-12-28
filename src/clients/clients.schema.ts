import { z } from 'zod';
import { hasAnyField } from '../common/has-any-field.js';
import { removeNul } from '../common/remove-nul.js';
import { ClientType } from '../generated/prisma/enums.js';

const nameSchema = z
  .string('이름은 문자열이어야 합니다.')
  .overwrite(removeNul)
  .trim()
  .max(50, '이름은 50자까지 쓸 수 있습니다.');

const emptyToNull = (name: string | null | undefined) => name || null;

const clientFields = {
  // 외부 LLM에는 이름 대신 코드를 보내므로, 코드에 이름이 들어가지 않게 형식을 정한다
  code: z
    .string('내담자 코드를 입력해 주세요.')
    .trim()
    .regex(/^C-\d{3,6}$/, '내담자 코드는 C-001 형식이어야 합니다.'),
  type: z.enum(ClientType, '내담자 유형을 선택해 주세요.'),
};

export const createClientSchema = z.strictObject({
  ...clientFields,
  name: nameSchema.nullish().transform(emptyToNull),
});

// 보낸 필드만 고친다. 이름은 null이나 빈 문자열을 보내면 지우고, 안 보내면 그대로 둔다
export const updateClientSchema = z
  .strictObject({
    ...clientFields,
    name: nameSchema.nullable().transform(emptyToNull),
  })
  .partial()
  .refine(hasAnyField, '수정할 내용을 입력해 주세요.');

export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
