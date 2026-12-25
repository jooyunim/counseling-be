import { HttpException, HttpStatus } from '@nestjs/common';

/** 프론트가 분기할 수 있는 code를 가진 에러 */
export class AppException extends HttpException {
  constructor(
    status: HttpStatus,
    readonly code: string,
    message: string,
    readonly data: unknown = null,
  ) {
    super(message, status);
  }
}
