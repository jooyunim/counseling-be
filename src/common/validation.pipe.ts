import { HttpStatus, StandardSchemaValidationPipe } from '@nestjs/common';
import { AppException } from './app.exception.js';

/** @Body({ schema }) 등에 넘긴 Zod 스키마로 입력을 검증한다 */
export function createValidationPipe(): StandardSchemaValidationPipe {
  return new StandardSchemaValidationPipe({
    exceptionFactory: (issues) =>
      new AppException(
        HttpStatus.BAD_REQUEST,
        'VALIDATION_ERROR',
        '입력값을 확인해 주세요.',
        issues.map((issue) => ({
          field: (issue.path ?? [])
            .map((segment) =>
              String(typeof segment === 'object' ? segment.key : segment),
            )
            .join('.'),
          message: issue.message,
        })),
      ),
  });
}
