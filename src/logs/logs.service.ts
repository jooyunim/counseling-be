import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException } from '../common/app.exception.js';
import {
  isForeignKeyViolation,
  isRecordNotFound,
  isUniqueViolation,
} from '../prisma/prisma-error.js';
import { LogsRepository } from './logs.repository.js';
import {
  LOGS_PAGE_SIZE,
  type CounselingLog,
  type CreateLogInput,
  type ListLogsQuery,
  type LogPage,
  type UpdateLogInput,
} from './logs.schema.js';

@Injectable()
export class LogsService {
  constructor(private readonly logsRepository: LogsRepository) {}

  async create({ tags, ...input }: CreateLogInput): Promise<CounselingLog> {
    const tagIds = await this.getTagIds(tags);
    try {
      return await this.logsRepository.create(input, tagIds);
    } catch (error) {
      throw toLogError(error);
    }
  }

  async findPage(query: ListLogsQuery): Promise<LogPage> {
    const result = await this.logsRepository.findPage(query, LOGS_PAGE_SIZE);
    return { ...result, page: query.page, pageSize: LOGS_PAGE_SIZE };
  }

  async findOne(id: number): Promise<CounselingLog> {
    const log = await this.logsRepository.findById(id);
    if (!log) throw logNotFound();
    return log;
  }

  async update(
    id: number,
    { tags, ...input }: UpdateLogInput,
  ): Promise<CounselingLog> {
    const tagIds = tags && (await this.getTagIds(tags));
    try {
      return await this.logsRepository.update(id, input, tagIds);
    } catch (error) {
      throw toLogError(error);
    }
  }

  async delete(id: number): Promise<void> {
    try {
      await this.logsRepository.delete(id);
    } catch (error) {
      throw toLogError(error);
    }
  }

  /** 태그는 기본 목록(tags 테이블)에 있는 것만 쓸 수 있다 */
  private async getTagIds(names: string[]): Promise<number[]> {
    if (names.length === 0) return [];
    const tags = await this.logsRepository.findTagsByNames(names);
    if (tags.length !== names.length) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        'TAG_NOT_FOUND',
        '기본 목록에 있는 태그만 쓸 수 있습니다.',
      );
    }
    return tags.map((tag) => tag.id);
  }
}

function logNotFound(): AppException {
  return new AppException(
    HttpStatus.NOT_FOUND,
    'LOG_NOT_FOUND',
    '일지를 찾을 수 없습니다.',
  );
}

/** DB 에러를 프론트가 구분할 수 있는 에러로 바꾼다. 모르는 에러는 그대로 둔다 */
function toLogError(error: unknown): unknown {
  if (isRecordNotFound(error)) return logNotFound();
  if (isUniqueViolation(error)) {
    return new AppException(
      HttpStatus.CONFLICT,
      'LOG_SESSION_DUPLICATED',
      '이미 작성한 회기입니다.',
    );
  }
  // 태그는 저장 전에 확인하고 일지는 수정할 때 잠그므로, 남은 외래 키는 내담자뿐이다
  if (isForeignKeyViolation(error)) {
    return new AppException(
      HttpStatus.NOT_FOUND,
      'CLIENT_NOT_FOUND',
      '내담자를 찾을 수 없습니다.',
    );
  }
  return error;
}
