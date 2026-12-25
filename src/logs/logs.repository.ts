import { Injectable } from '@nestjs/common';
import type { CounselingLog, CreateLogInput } from './logs.schema.js';

// 지금은 메모리 배열이라 서버를 다시 켜면 사라진다.
// DB로 바꿔도 service를 고치지 않도록 처음부터 Promise를 돌려준다.
@Injectable()
export class LogsRepository {
  private readonly logs: CounselingLog[] = [];
  private nextId = 1;

  async create(input: CreateLogInput): Promise<CounselingLog> {
    const now = new Date().toISOString();
    const log = { id: this.nextId++, ...input, createdAt: now, updatedAt: now };
    this.logs.push(log);
    return log;
  }

  async findAll(clientId?: number): Promise<CounselingLog[]> {
    return this.logs
      .filter((log) => clientId === undefined || log.clientId === clientId)
      .sort(
        (a, b) => b.sessionDate.localeCompare(a.sessionDate) || b.id - a.id,
      );
  }

  async findById(id: number): Promise<CounselingLog | null> {
    return this.logs.find((log) => log.id === id) ?? null;
  }

  async existsSession(
    clientId: number,
    sessionNumber: number,
  ): Promise<boolean> {
    return this.logs.some(
      (log) => log.clientId === clientId && log.sessionNumber === sessionNumber,
    );
  }
}
