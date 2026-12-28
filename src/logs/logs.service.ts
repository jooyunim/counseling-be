import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException } from '../common/app.exception.js';
import {
  isForeignKeyViolation,
  isUniqueViolation,
} from '../prisma/prisma-error.js';
import { LogsRepository } from './logs.repository.js';
import type { CounselingLog, CreateLogInput } from './logs.schema.js';

@Injectable()
export class LogsService {
  constructor(private readonly logsRepository: LogsRepository) {}

  async create({ tags, ...input }: CreateLogInput): Promise<CounselingLog> {
    const tagIds = await this.getTagIds(tags);
    try {
      return await this.logsRepository.create(input, tagIds);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new AppException(
          HttpStatus.CONFLICT,
          'LOG_SESSION_DUPLICATED',
          '이미 작성한 회기입니다.',
        );
      }
      // 태그는 위에서 확인했으므로 남은 외래 키는 내담자뿐이다
      if (isForeignKeyViolation(error)) {
        throw new AppException(
          HttpStatus.NOT_FOUND,
          'CLIENT_NOT_FOUND',
          '내담자를 찾을 수 없습니다.',
        );
      }
      throw error;
    }
  }

  findAll(clientId?: number): Promise<CounselingLog[]> {
    return this.logsRepository.findAll(clientId);
  }

  async findOne(id: number): Promise<CounselingLog> {
    const log = await this.logsRepository.findById(id);
    if (!log) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        'LOG_NOT_FOUND',
        '일지를 찾을 수 없습니다.',
      );
    }
    return log;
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
