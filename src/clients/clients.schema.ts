import { z } from 'zod';
import { removeNul } from '../common/remove-nul.js';
import { ClientType } from '../generated/prisma/enums.js';

export const createClientSchema = z.strictObject({
  // 외부 LLM에는 이름 대신 코드를 보내므로, 코드에 이름이 들어가지 않게 형식을 정한다
  code: z
    .string('내담자 코드를 입력해 주세요.')
    .trim()
    .regex(/^C-\d{3,6}$/, '내담자 코드는 C-001 형식이어야 합니다.'),
  name: z
    .string('이름은 문자열이어야 합니다.')
    .overwrite(removeNul)
    .trim()
    .max(50, '이름은 50자까지 쓸 수 있습니다.')
    .nullish()
    .transform((name) => name || null),
  type: z.enum(ClientType, '내담자 유형을 선택해 주세요.'),
});

export type CreateClientInput = z.infer<typeof createClientSchema>;
