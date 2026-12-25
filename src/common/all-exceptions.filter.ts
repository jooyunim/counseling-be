import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import type { ApiResponse } from './api-response.js';
import { AppException } from './app.exception.js';

const HTTP_ERRORS: Record<number, { code: string; message: string }> = {
  400: { code: 'BAD_REQUEST', message: '요청 형식이 올바르지 않습니다.' },
  404: { code: 'NOT_FOUND', message: '요청한 경로를 찾을 수 없습니다.' },
  413: { code: 'PAYLOAD_TOO_LARGE', message: '요청 내용이 너무 큽니다.' },
};

/** 모든 에러를 { success, code, message, data } 형식으로 바꾼다 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, body } = this.toResponse(exception);
    response.status(status).json(body);
  }

  private toResponse(exception: unknown): {
    status: number;
    body: ApiResponse<unknown>;
  } {
    if (exception instanceof AppException) {
      return {
        status: exception.getStatus(),
        body: {
          success: false,
          code: exception.code,
          message: exception.message,
          data: exception.data,
        },
      };
    }

    const status = getHttpStatus(exception);
    if (status < 500) {
      const error = HTTP_ERRORS[status] ?? {
        code: 'HTTP_ERROR',
        message: '요청을 처리할 수 없습니다.',
      };
      return { status, body: { success: false, ...error, data: null } };
    }

    // 에러 메시지에는 상담 내용이 섞일 수 있어 종류만 로그로 남긴다
    this.logger.error(
      `처리하지 못한 에러: ${exception instanceof Error ? exception.name : typeof exception}`,
    );
    return {
      status,
      body: {
        success: false,
        code: 'INTERNAL_ERROR',
        message: '서버에서 문제가 발생했습니다.',
        data: null,
      },
    };
  }
}

function getHttpStatus(exception: unknown): number {
  if (exception instanceof HttpException) return exception.getStatus();
  // 본문 크기 초과처럼 Express가 직접 던지는 에러에는 statusCode가 있다
  if (
    exception instanceof Error &&
    'statusCode' in exception &&
    typeof exception.statusCode === 'number' &&
    exception.statusCode >= 400 &&
    exception.statusCode < 600
  ) {
    return exception.statusCode;
  }
  return 500;
}
