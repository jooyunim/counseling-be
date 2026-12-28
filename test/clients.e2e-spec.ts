import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { clearDatabase } from './clear-database.js';

describe('/clients (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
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
});
