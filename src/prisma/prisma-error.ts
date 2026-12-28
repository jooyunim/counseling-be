import { Prisma } from '../generated/prisma/client.js';

/** @unique, @@unique로 막은 중복 값을 저장하려 할 때 나는 에러인지 확인한다 */
export function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

/** 외래 키가 가리키는 행이 없을 때 나는 에러인지 확인한다 */
export function isForeignKeyViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2003'
  );
}
