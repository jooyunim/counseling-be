import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import type { SearchPage, SearchResult } from '../src/search/search.schema.js';
import { clearDatabase } from './clear-database.js';
import { createTestApp } from './create-test-app.js';

const PADDING = '가나다라마바사아자차'.repeat(5);

// [내담자, 회기, 상담일, 본문]. 모두 가상 내용이다
const LOGS = [
  ['A', 1, '2026-12-01', '발표를 앞두고 불안이 심해져 잠을 설쳤다고 함.'],
  ['A', 2, '2026-12-08', '호흡 연습 뒤 불안감이 줄었다고 보고함.'],
  ['A', 3, '2026-12-15', '직장 동료와의 갈등으로 우울하다고 함.'],
  ['B', 1, '2026-12-03', '과제를 100% 끝냈다고 함.'],
  ['B', 2, '2026-12-10', '엄마와 다툰 뒤 불안해서 방에만 있었다고 함.'],
  ['B', 3, '2026-12-17', `${PADDING} 산책 ${PADDING}`],
  ['B', 4, '2026-12-18', `${PADDING} PTSD 진단을 받은 적이 있다고 함.`],
  ['B', 5, '2026-12-19', '수면 기록을 가져옴.'],
  ['B', 6, '2026-12-20', '수면을 충분히 했다고 함.'],
] as const;

describe('/search (e2e)', () => {
  let app: INestApplication<App>;
  let clientIds: { A: number; B: number };

  beforeAll(async () => {
    app = await createTestApp();
    const prisma = app.get(PrismaService);
    await clearDatabase(prisma);
    const a = await prisma.client.create({
      data: { code: 'C-001', type: 'ADULT' },
    });
    const b = await prisma.client.create({
      data: { code: 'C-002', type: 'ADOLESCENT' },
    });
    clientIds = { A: a.id, B: b.id };
    await prisma.counselingLog.createMany({
      data: LOGS.map(([client, sessionNumber, sessionDate, content]) => ({
        clientId: clientIds[client],
        sessionNumber,
        sessionDate: new Date(sessionDate),
        content,
      })),
    });
  });

  afterAll(async () => {
    await app.close();
  });

  async function searchPage(
    query: Record<string, string | number>,
  ): Promise<SearchPage> {
    const res = await request(app.getHttpServer())
      .get('/search')
      .query(query)
      .expect(200);
    return res.body.data as SearchPage;
  }

  async function search(
    query: Record<string, string | number>,
  ): Promise<SearchResult[]> {
    return (await searchPage(query)).items;
  }

  it('정확한 결과를 먼저, 비슷한 결과는 최신순으로 돌려준다', async () => {
    const results = await search({ q: '불안감' });
    expect(results.map((log) => [log.sessionDate, log.exact])).toEqual([
      ['2026-12-08', true],
      ['2026-12-10', false],
      ['2026-12-01', false],
    ]);
    expect(results[0]).toEqual({
      logId: expect.any(Number) as number,
      clientId: clientIds.A,
      sessionNumber: 2,
      sessionDate: '2026-12-08',
      snippet: '호흡 연습 뒤 불안감이 줄었다고 보고함.',
      exact: true,
    });
  });

  it('단어 중간에 있는 글자도 찾는다', async () => {
    const results = await search({ q: '안감' });
    expect(results.map((log) => log.sessionDate)).toEqual(['2026-12-08']);
  });

  it('고른 내담자의 일지만 찾는다', async () => {
    const results = await search({ q: '불안', clientId: clientIds.B });
    expect(results.map((log) => log.sessionDate)).toEqual(['2026-12-10']);
  });

  it('긴 본문은 검색어 앞뒤 30글자만 보여준다', async () => {
    const [result] = await search({ q: '산책' });
    expect(result.snippet).toBe(
      `${PADDING.slice(-29)} 산책 ${PADDING.slice(0, 29)}`,
    );
  });

  it('영어는 대소문자를 구분하지 않고 찾는다', async () => {
    const [result] = await search({ q: 'ptsd' });
    expect(result.exact).toBe(true);
    expect(result.snippet).toContain('PTSD');
  });

  it('정확한 결과끼리는 조사가 붙어도 최신순으로 정렬한다', async () => {
    const results = await search({ q: '수면' });
    expect(results.map((log) => log.sessionDate)).toEqual([
      '2026-12-20',
      '2026-12-19',
    ]);
  });

  it('50개까지만 돌려주고 전체 개수를 알려준다', async () => {
    const prisma = app.get(PrismaService);
    const client = await prisma.client.create({
      data: { code: 'C-003', type: 'ADULT' },
    });
    await prisma.counselingLog.createMany({
      data: Array.from({ length: 51 }, (_, index) => ({
        clientId: client.id,
        sessionNumber: index + 1,
        sessionDate: new Date('2026-12-01'),
        content: '명상 연습을 함.',
      })),
    });
    const page = await searchPage({ q: '명상' });
    expect(page.items).toHaveLength(50);
    expect(page.total).toBe(51);
    expect(page.items[0]).not.toHaveProperty('total');
    expect(await searchPage({ q: '없는단어' })).toEqual({
      items: [],
      total: 0,
    });
  });

  it('%와 _는 특별한 기호가 아니라 글자로 찾는다', async () => {
    const results = await search({ q: '100%' });
    expect(results.map((log) => log.sessionDate)).toEqual(['2026-12-03']);
    expect(await search({ q: '%' })).toHaveLength(1);
    expect(await search({ q: '_' })).toEqual([]);
    expect(await search({ q: '\\' })).toEqual([]);
  });

  it('SQL처럼 생긴 검색어도 값으로만 다룬다', async () => {
    expect(await search({ q: "' OR true --" })).toEqual([]);
  });

  it.each([
    ['q', {}],
    ['q', { q: '   ' }],
    ['q', { q: '가'.repeat(101) }],
    ['clientId', { q: '불안', clientId: 0 }],
  ])('잘못된 %s 값을 거절한다', async (field, query) => {
    const res = await request(app.getHttpServer())
      .get('/search')
      .query(query)
      .expect(400);
    expect(res.body).toMatchObject({
      success: false,
      code: 'VALIDATION_ERROR',
      data: [{ field }],
    });
  });
});
