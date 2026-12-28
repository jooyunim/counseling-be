import { Injectable } from '@nestjs/common';
import type { Tag } from '../generated/prisma/client.js';
import { TagsRepository } from './tags.repository.js';

@Injectable()
export class TagsService {
  constructor(private readonly tagsRepository: TagsRepository) {}

  findAll(): Promise<Tag[]> {
    return this.tagsRepository.findAll();
  }
}
