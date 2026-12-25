import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException } from '../common/app.exception.js';
import type { Client } from '../generated/prisma/client.js';
import { isUniqueViolation } from '../prisma/prisma-error.js';
import { ClientsRepository } from './clients.repository.js';
import type { CreateClientInput } from './clients.schema.js';

@Injectable()
export class ClientsService {
  constructor(private readonly clientsRepository: ClientsRepository) {}

  async create(input: CreateClientInput): Promise<Client> {
    try {
      return await this.clientsRepository.create(input);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new AppException(
          HttpStatus.CONFLICT,
          'CLIENT_CODE_DUPLICATED',
          '이미 등록된 내담자 코드입니다.',
        );
      }
      throw error;
    }
  }

  findAll(): Promise<Client[]> {
    return this.clientsRepository.findAll();
  }
}
