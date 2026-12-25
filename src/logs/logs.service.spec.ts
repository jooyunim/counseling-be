import { LogsRepository } from './logs.repository.js';
import type { CreateLogInput } from './logs.schema.js';
import { LogsService } from './logs.service.js';

const input: CreateLogInput = {
  clientId: 1,
  sessionNumber: 1,
  sessionDate: '2026-12-01',
  content: '가상의 상담 내용',
  tags: ['불안'],
};

describe('LogsService', () => {
  let service: LogsService;

  beforeEach(() => {
    service = new LogsService(new LogsRepository());
  });

  it('같은 내담자의 같은 회기는 두 번 저장하지 않는다', async () => {
    await service.create(input);
    await expect(service.create(input)).rejects.toMatchObject({
      code: 'LOG_SESSION_DUPLICATED',
    });
    await expect(
      service.create({ ...input, clientId: 2 }),
    ).resolves.toMatchObject({ clientId: 2 });
  });

  it('상담일 최신순, 같은 날은 id 역순으로 정렬한다', async () => {
    await service.create(input);
    await service.create({
      ...input,
      sessionNumber: 2,
      sessionDate: '2026-12-08',
    });
    await service.create({ ...input, clientId: 2 });

    const ids = async (clientId?: number) =>
      (await service.findAll(clientId)).map((log) => log.id);
    expect(await ids()).toEqual([2, 3, 1]);
    expect(await ids(1)).toEqual([2, 1]);
  });

  it('없는 일지는 LOG_NOT_FOUND 에러를 낸다', async () => {
    await expect(service.findOne(99)).rejects.toMatchObject({
      code: 'LOG_NOT_FOUND',
    });
  });
});
