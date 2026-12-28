import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { clearDatabase } from './clear-database.js';
import { createTestApp } from './create-test-app.js';

describe('/clients (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    app = await createTestApp();
    await clearDatabase(app.get(PrismaService));
  });

  afterEach(async () => {
    await app.close();
  });

  it('등록한 내담자를 등록 순서대로 조회한다', async () => {
    const server = app.getHttpServer();
    const first = await request(server)
      .post('/clients')
      .send({ code: 'C-002', name: '가상\0 이름', type: 'ADULT' })
      .expect(201);
    expect(first.body).toMatchObject({
      success: true,
      code: 'OK',
      data: { code: 'C-002', name: '가상 이름', type: 'ADULT' },
    });
    const second = await request(server)
      .post('/clients')
      .send({ code: 'C-001', name: ' ', type: 'CHILD' })
      .expect(201);
    expect(second.body.data.name).toBeNull();

    const list = await request(server).get('/clients').expect(200);
    expect(list.body.data).toEqual([first.body.data, second.body.data]);
  });

  it('같은 코드는 두 번 등록하지 않는다', async () => {
    const server = app.getHttpServer();
    const input = { code: 'C-001', type: 'ADULT' };
    await request(server).post('/clients').send(input).expect(201);
    const res = await request(server).post('/clients').send(input).expect(409);
    expect(res.body).toMatchObject({
      success: false,
      code: 'CLIENT_CODE_DUPLICATED',
    });
  });

  it.each([
    ['code', { code: '김가상' }],
    ['type', { type: 'SENIOR' }],
    ['name', { name: 'a'.repeat(51) }],
  ])('잘못된 %s 값을 거절한다', async (field, patch) => {
    const res = await request(app.getHttpServer())
      .post('/clients')
      .send({ code: 'C-001', type: 'ADULT', ...patch })
      .expect(400);
    expect(res.body).toMatchObject({
      code: 'VALIDATION_ERROR',
      data: [{ field }],
    });
  });

  it('다른 사이트에서 보낼 수 있는 폼 요청으로는 등록하지 않는다', async () => {
    const server = app.getHttpServer();
    const attempts = [
      ['application/x-www-form-urlencoded', 'code=C-999&type=ADULT'],
      ['text/plain', '{"code":"C-999","type":"ADULT"}'],
    ];
    for (const [contentType, body] of attempts) {
      const res = await request(server)
        .post('/clients')
        .set('Origin', 'http://evil.example')
        .set('Content-Type', contentType)
        .send(body);
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    }
    const list = await request(server).get('/clients').expect(200);
    expect(list.body.data).toEqual([]);
    expect(list.headers['access-control-allow-origin']).toBe(
      'http://localhost:3000',
    );
  });

  it('다음 회기 번호를 내담자별로 돌려준다', async () => {
    const server = app.getHttpServer();
    const ids: number[] = [];
    for (const code of ['C-001', 'C-002']) {
      const res = await request(server)
        .post('/clients')
        .send({ code, type: 'ADULT' })
        .expect(201);
      ids.push(res.body.data.id);
    }
    // 날짜 순서와 회기 번호 순서가 달라도 가장 큰 번호를 기준으로 한다
    for (const [sessionNumber, sessionDate] of [
      [5, '2026-12-01'],
      [2, '2026-12-08'],
    ]) {
      await request(server)
        .post('/logs')
        .send({
          clientId: ids[0],
          sessionNumber,
          sessionDate,
          content: '가상의 상담 내용',
        })
        .expect(201);
    }

    const next = (id: number) =>
      request(server).get(`/clients/${id}/next-session`);
    expect((await next(ids[0])).body.data).toEqual({ sessionNumber: 6 });
    expect((await next(ids[1])).body.data).toEqual({ sessionNumber: 1 });
    const missing = await next(2147483647).expect(404);
    expect(missing.body.code).toBe('CLIENT_NOT_FOUND');
  });

  describe('수정', () => {
    const original = { code: 'C-001', name: '가상 이름', type: 'ADOLESCENT' };
    let id: number;

    beforeEach(async () => {
      const res = await request(app.getHttpServer())
        .post('/clients')
        .send(original)
        .expect(201);
      id = res.body.data.id;
    });

    it.each([
      [{ type: 'ADULT' }, { ...original, type: 'ADULT' }],
      [{ code: 'C-010' }, { ...original, code: 'C-010' }],
      [{ name: '새 이름' }, { ...original, name: '새 이름' }],
      [{ name: null }, { ...original, name: null }],
      [{ name: ' ' }, { ...original, name: null }],
    ])('%j: 보낸 필드만 고친다', async (patch, expected) => {
      const server = app.getHttpServer();
      const res = await request(server)
        .patch(`/clients/${id}`)
        .send(patch)
        .expect(200);
      expect(res.body.data).toMatchObject({ id, ...expected });
      const list = await request(server).get('/clients').expect(200);
      expect(list.body.data).toEqual([res.body.data]);
    });

    it('잘못된 수정은 거절하고 정보를 그대로 둔다', async () => {
      const server = app.getHttpServer();
      const other = { code: 'C-002', type: 'CHILD' };
      await request(server).post('/clients').send(other).expect(201);

      const cases = [
        [id, {}, 400, 'VALIDATION_ERROR'],
        [id, { code: '김가상' }, 400, 'VALIDATION_ERROR'],
        [id, { id: 99 }, 400, 'VALIDATION_ERROR'],
        [id, { code: 'C-002', name: null }, 409, 'CLIENT_CODE_DUPLICATED'],
        [2147483647, { type: 'ADULT' }, 404, 'CLIENT_NOT_FOUND'],
      ] as const;
      for (const [target, patch, status, code] of cases) {
        const res = await request(server)
          .patch(`/clients/${target}`)
          .send(patch);
        expect(res.status).toBe(status);
        expect(res.body.code).toBe(code);
      }
      const list = await request(server).get('/clients').expect(200);
      expect(list.body.data[0]).toMatchObject(original);
    });
  });
});
