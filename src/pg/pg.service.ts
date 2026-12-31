import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, type QueryResultRow } from 'pg';

/** SQL을 직접 쓰는 repository가 함께 쓰는 DB 연결 */
@Injectable()
export class PgService implements OnModuleDestroy {
  private readonly logger = new Logger(PgService.name);
  private readonly pool: Pool;

  constructor(config: ConfigService) {
    this.pool = new Pool({
      connectionString: config.getOrThrow<string>('DATABASE_URL'),
    });
    // 쉬고 있던 연결이 끊겼을 때 이 처리가 없으면 서버 전체가 꺼진다
    this.pool.on('error', (error) => {
      this.logger.error(`DB 연결이 끊겼습니다: ${error.name}`);
    });
  }

  /** 사용자 입력은 sql에 이어 붙이지 말고 params로 넘긴다 */
  async query<Row extends QueryResultRow>(
    sql: string,
    params: unknown[],
  ): Promise<Row[]> {
    const result = await this.pool.query<Row>(sql, params);
    return result.rows;
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}
