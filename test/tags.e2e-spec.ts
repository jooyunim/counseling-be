import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { createTestApp } from './create-test-app.js';

describe('/tags (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('기본 태그를 정해진 순서로 돌려준다', async () => {
    const res = await request(app.getHttpServer()).get('/tags').expect(200);
    const tags = res.body.data as { id: number; name: string }[];
    expect(tags.map((tag) => tag.name)).toEqual([
      '불안',
      '우울',
      '트라우마·PTSD',
      '대인관계',
      '가족',
      '진로·직장',
      '기타',
    ]);
  });
});
