import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { LogsService } from '../src/logs/logs.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { clearDatabase } from './clear-database.js';

const input = {
  clientId: 0, // beforeEach에서 등록한 내담자의 id로 바꾼다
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

    const prisma = app.get(PrismaService);
    await clearDatabase(prisma);
    const client = await prisma.client.create({
      data: { code: 'C-001', type: 'ADULT' },
    });
    input.clientId = client.id;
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
      data: input,
    });

    const detail = await request(server)
      .get(`/logs/${created.body.data.id}`)
      .expect(200);
    expect(detail.body.data).toEqual(created.body.data);
    const list = await request(server)
      .get(`/logs?clientId=${input.clientId}`)
      .expect(200);
    expect(list.body.data.items).toHaveLength(1);
    const empty = await request(server)
      .get(`/logs?clientId=${input.clientId + 1}`)
      .expect(200);
    expect(empty.body.data).toMatchObject({ items: [], total: 0 });
  });

  it.each([
    ['sessionDate', { sessionDate: '2026-02-30' }],
    ['sessionDate', { sessionDate: '0000-01-01' }],
    ['sessionDate', { sessionDate: '0020-12-01' }],
    ['sessionDate', { sessionDate: '9999-12-31' }],
    ['content', { content: '   ' }],
    ['content', { content: '\0' }],
    ['tags.0', { tags: ['불\0안'] }],
    ['sessionNumber', { sessionNumber: 0 }],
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

  it('본문에 섞인 NUL 문자는 지우고 나머지는 그대로 저장한다', async () => {
    const res = await request(app.getHttpServer())
      .post('/logs')
      .send({ ...input, content: '오늘은\0 불안이 줄었다! 🙂\n#가족' })
      .expect(201);
    expect(res.body.data.content).toBe('오늘은 불안이 줄었다! 🙂\n#가족');
  });

  it('상담일 최신순, 같은 날은 나중에 쓴 순서로 정렬한다', async () => {
    const server = app.getHttpServer();
    const dates = ['2026-12-01', '2026-12-08', '2026-12-01'];
    for (const [index, sessionDate] of dates.entries()) {
      await request(server)
        .post('/logs')
        .send({ ...input, sessionNumber: index + 1, sessionDate })
        .expect(201);
    }
    const res = await request(server).get('/logs').expect(200);
    const sessions = (res.body.data.items as { sessionNumber: number }[]).map(
      (log) => log.sessionNumber,
    );
    expect(sessions).toEqual([2, 3, 1]);
  });

  it('목록을 15개씩 나눠서 돌려준다', async () => {
    const server = app.getHttpServer();
    const prisma = app.get(PrismaService);
    const other = await prisma.client.create({
      data: { code: 'C-002', type: 'ADULT' },
    });
    // 날짜가 모두 같아도 페이지 사이에 겹치거나 빠지는 일지가 없어야 한다
    const log = { sessionDate: new Date('2026-12-01'), content: '가상 내용' };
    await prisma.counselingLog.createMany({
      data: [
        ...Array.from({ length: 16 }, (_, index) => ({
          ...log,
          clientId: input.clientId,
          sessionNumber: index + 1,
        })),
        { ...log, clientId: other.id, sessionNumber: 1 },
      ],
    });

    const getPage = async (page: number) => {
      const res = await request(server)
        .get('/logs')
        .query({ clientId: input.clientId, page })
        .expect(200);
      expect(res.body.data).toMatchObject({ total: 16, page, pageSize: 15 });
      return (res.body.data.items as { sessionNumber: number }[]).map(
        ({ sessionNumber }) => sessionNumber,
      );
    };
    const first = await getPage(1);
    expect(first).toEqual(Array.from({ length: 15 }, (_, i) => 16 - i));
    expect(await getPage(2)).toEqual([1]);
    expect(await getPage(3)).toEqual([]);
    expect(await getPage(1_000_000)).toEqual([]);

    const all = await request(server).get('/logs').expect(200);
    expect(all.body.data).toMatchObject({ total: 17, page: 1 });

    for (const page of ['0', '-1', '1.5', 'abc', '1000001']) {
      const res = await request(server).get('/logs').query({ page });
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    }
  });

  it('없는 내담자나 태그로는 저장하지 않는다', async () => {
    const server = app.getHttpServer();
    const noClient = await request(server)
      .post('/logs')
      .send({ ...input, clientId: input.clientId + 1 })
      .expect(404);
    expect(noClient.body.code).toBe('CLIENT_NOT_FOUND');
    const noTag = await request(server)
      .post('/logs')
      .send({ ...input, tags: ['불안', '없는태그'] })
      .expect(404);
    expect(noTag.body.code).toBe('TAG_NOT_FOUND');

    const list = await request(server).get('/logs').expect(200);
    expect(list.body.data.items).toEqual([]);
  });

  describe('수정과 삭제', () => {
    let id: number;

    beforeEach(async () => {
      const res = await request(app.getHttpServer())
        .post('/logs')
        .send(input)
        .expect(201);
      id = res.body.data.id;
    });

    it('보낸 필드만 고친다', async () => {
      const server = app.getHttpServer();
      const res = await request(server)
        .patch(`/logs/${id}`)
        .send({ content: '고친 내용' })
        .expect(200);
      expect(res.body.data).toMatchObject({ ...input, content: '고친 내용' });

      const detail = await request(server).get(`/logs/${id}`).expect(200);
      expect(detail.body.data).toEqual(res.body.data);
    });

    it('태그를 보내면 통째로 바꾼다', async () => {
      const server = app.getHttpServer();
      const changed = await request(server)
        .patch(`/logs/${id}`)
        .send({ tags: ['가족', '우울'], sessionDate: '2026-12-02' })
        .expect(200);
      expect(changed.body.data).toMatchObject({
        tags: ['우울', '가족'],
        sessionDate: '2026-12-02',
        content: input.content,
      });
      const cleared = await request(server)
        .patch(`/logs/${id}`)
        .send({ tags: [] })
        .expect(200);
      expect(cleared.body.data.tags).toEqual([]);
    });

    it('태그만 고쳐도 수정 시각이 바뀐다', async () => {
      const server = app.getHttpServer();
      const before = await request(server).get(`/logs/${id}`).expect(200);
      const after = await request(server)
        .patch(`/logs/${id}`)
        .send({ tags: ['우울'] })
        .expect(200);
      expect(Date.parse(after.body.data.updatedAt)).toBeGreaterThan(
        Date.parse(before.body.data.updatedAt),
      );
    });

    it('같은 일지를 동시에 고쳐도 모두 성공한다', async () => {
      const logsService = app.get(LogsService);
      const results = await Promise.allSettled(
        Array.from({ length: 10 }, () =>
          logsService.update(id, { tags: ['불안', '우울'] }),
        ),
      );
      expect(results.filter(({ status }) => status === 'rejected')).toEqual([]);
    });

    it('잘못된 수정은 거절하고 일지를 그대로 둔다', async () => {
      const server = app.getHttpServer();
      const second = { ...input, sessionNumber: 2 };
      await request(server).post('/logs').send(second).expect(201);

      const cases = [
        [{}, 400, 'VALIDATION_ERROR'],
        [{ content: ' ' }, 400, 'VALIDATION_ERROR'],
        [{ id: 99 }, 400, 'VALIDATION_ERROR'],
        [{ sessionNumber: 2, tags: [] }, 409, 'LOG_SESSION_DUPLICATED'],
        [{ clientId: input.clientId + 1 }, 404, 'CLIENT_NOT_FOUND'],
        [{ tags: ['없는태그'] }, 404, 'TAG_NOT_FOUND'],
      ] as const;
      for (const [patch, status, code] of cases) {
        const res = await request(server).patch(`/logs/${id}`).send(patch);
        expect(res.status).toBe(status);
        expect(res.body.code).toBe(code);
      }
      const detail = await request(server).get(`/logs/${id}`).expect(200);
      expect(detail.body.data).toMatchObject(input);
    });

    it('삭제한 일지는 조회, 수정, 삭제할 수 없다', async () => {
      const server = app.getHttpServer();
      const res = await request(server).delete(`/logs/${id}`).expect(200);
      expect(res.body).toMatchObject({ success: true, code: 'OK', data: null });

      const responses = [
        await request(server).get(`/logs/${id}`),
        await request(server).patch(`/logs/${id}`).send({ content: '내용' }),
        await request(server).delete(`/logs/${id}`),
      ];
      for (const response of responses) {
        expect(response.status).toBe(404);
        expect(response.body.code).toBe('LOG_NOT_FOUND');
      }
      // 같은 회기를 다시 쓸 수 있다
      await request(server).post('/logs').send(input).expect(201);
    });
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
      [await request(server).get('/logs/2147483647'), 404, 'LOG_NOT_FOUND'],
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
