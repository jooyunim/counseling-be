import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException } from '../common/app.exception.js';
import type { Client } from '../generated/prisma/client.js';
import { isRecordNotFound, isUniqueViolation } from '../prisma/prisma-error.js';
import { ClientsRepository } from './clients.repository.js';
import type { CreateClientInput, UpdateClientInput } from './clients.schema.js';

@Injectable()
export class ClientsService {
  constructor(private readonly clientsRepository: ClientsRepository) {}

  async create(input: CreateClientInput): Promise<Client> {
    try {
      return await this.clientsRepository.create(input);
    } catch (error) {
      throw toClientError(error);
    }
  }

  findAll(): Promise<Client[]> {
    return this.clientsRepository.findAll();
  }

  async update(id: number, input: UpdateClientInput): Promise<Client> {
    try {
      return await this.clientsRepository.update(id, input);
    } catch (error) {
      throw toClientError(error);
    }
  }
}

/** DB 에러를 프론트가 구분할 수 있는 에러로 바꾼다. 모르는 에러는 그대로 둔다 */
function toClientError(error: unknown): unknown {
  if (isRecordNotFound(error)) {
    return new AppException(
      HttpStatus.NOT_FOUND,
      'CLIENT_NOT_FOUND',
      '내담자를 찾을 수 없습니다.',
    );
  }
  if (isUniqueViolation(error)) {
    return new AppException(
      HttpStatus.CONFLICT,
      'CLIENT_CODE_DUPLICATED',
      '이미 등록된 내담자 코드입니다.',
    );
  }
  return error;
}
