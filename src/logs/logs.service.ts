import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException } from '../common/app.exception.js';
import { LogsRepository } from './logs.repository.js';
import type { CounselingLog, CreateLogInput } from './logs.schema.js';

@Injectable()
export class LogsService {
  constructor(private readonly logsRepository: LogsRepository) {}

  async create(input: CreateLogInput): Promise<CounselingLog> {
    const exists = await this.logsRepository.existsSession(
      input.clientId,
      input.sessionNumber,
    );
    if (exists) {
      throw new AppException(
        HttpStatus.CONFLICT,
        'LOG_SESSION_DUPLICATED',
        '이미 작성한 회기입니다.',
      );
    }
    return this.logsRepository.create(input);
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
}
