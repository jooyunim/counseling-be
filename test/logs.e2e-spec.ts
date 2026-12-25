import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

const input = {
  clientId: 1,
  sessionNumber: 1,
  sessionDate: '2026-12-01',
  content: '가상의 상담 내용',
  tags: ['불안', '가족'],
};

describe('/logs (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('작성한 일지를 목록과 상세에서 조회한다', async () => {
    const server = app.getHttpServer();
    const created = await request(server).post('/logs').send(input).expect(201);
    expect(created.body).toMatchObject({
      success: true,
      code: 'OK',
      data: { id: 1, ...input },
    });

    const detail = await request(server).get('/logs/1').expect(200);
    expect(detail.body.data).toEqual(created.body.data);
    const list = await request(server).get('/logs?clientId=1').expect(200);
    expect(list.body.data).toHaveLength(1);
    const empty = await request(server).get('/logs?clientId=2').expect(200);
    expect(empty.body.data).toEqual([]);
  });

  it.each([
    ['sessionDate', { sessionDate: '2026-02-30' }],
    ['content', { content: '   ' }],
    ['sessionNumber', { sessionNumber: 0 }],
    ['tags.0', { tags: ['없는태그'] }],
    ['tags', { tags: ['불안', '불안'] }],
  ])('잘못된 %s 값을 거절한다', async (field, patch) => {
    const res = await request(app.getHttpServer())
      .post('/logs')
      .send({ ...input, ...patch })
      .expect(400);
    expect(res.body).toMatchObject({
      success: false,
      code: 'VALIDATION_ERROR',
      data: [{ field }],
    });
  });

  it('모르는 필드가 있으면 무시하지 않고 거절한다', async () => {
    const server = app.getHttpServer();
    const responses = [
      await request(server).get('/logs?clientid=1'),
      await request(server)
        .post('/logs')
        .send({ ...input, tag: ['불안'] }),
    ];
    for (const res of responses) {
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ code: 'VALIDATION_ERROR' });
    }
  });

  it('에러도 공통 응답 형식으로 돌려준다', async () => {
    const server = app.getHttpServer();
    await request(server).post('/logs').send(input).expect(201);

    const responses = [
      [
        await request(server).post('/logs').send(input),
        409,
        'LOG_SESSION_DUPLICATED',
      ],
      [await request(server).get('/logs/99'), 404, 'LOG_NOT_FOUND'],
      [await request(server).get('/logs/abc'), 400, 'VALIDATION_ERROR'],
      [await request(server).get('/none'), 404, 'NOT_FOUND'],
      [
        await request(server).post('/logs').type('json').send('{"clientId":'),
        400,
        'BAD_REQUEST',
      ],
      [
        await request(server)
          .post('/logs')
          .send({ ...input, content: 'a'.repeat(200_000) }),
        413,
        'PAYLOAD_TOO_LARGE',
      ],
    ] as const;
    for (const [res, status, code] of responses) {
      expect(res.status).toBe(status);
      expect(res.body).toMatchObject({ success: false, code });
    }
  });
});
