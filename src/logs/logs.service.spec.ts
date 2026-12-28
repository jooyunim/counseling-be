import type { LogsRepository } from './logs.repository.js';
import type { CreateLogInput } from './logs.schema.js';
import { LogsService } from './logs.service.js';

const input: CreateLogInput = {
  clientId: 1,
  sessionNumber: 1,
  sessionDate: '2026-12-01',
  content: '가상의 상담 내용',
  tags: ['불안', '가족'],
};

describe('LogsService', () => {
  const repository = {
    findTagsByNames: vi.fn<LogsRepository['findTagsByNames']>(),
    create: vi.fn<LogsRepository['create']>(),
    findAll: vi.fn<LogsRepository['findAll']>(),
    findById: vi.fn<LogsRepository['findById']>(),
  };
  const service = new LogsService(repository as unknown as LogsRepository);

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('태그 이름을 id로 바꿔 저장한다', async () => {
    repository.findTagsByNames.mockResolvedValue([
      { id: 1, name: '불안' },
      { id: 5, name: '가족' },
    ]);
    await service.create(input);

    const { tags, ...rest } = input;
    expect(repository.findTagsByNames).toHaveBeenCalledWith(tags);
    expect(repository.create).toHaveBeenCalledWith(rest, [1, 5]);
  });

  it('목록에 없는 태그가 있으면 저장하지 않는다', async () => {
    repository.findTagsByNames.mockResolvedValue([{ id: 1, name: '불안' }]);
    await expect(service.create(input)).rejects.toMatchObject({
      code: 'TAG_NOT_FOUND',
    });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('알 수 없는 DB 에러는 그대로 던진다', async () => {
    repository.findTagsByNames.mockResolvedValue([]);
    const error = new Error('연결 끊김');
    repository.create.mockRejectedValue(error);
    await expect(service.create({ ...input, tags: [] })).rejects.toBe(error);
  });

  it('없는 일지는 LOG_NOT_FOUND 에러를 낸다', async () => {
    repository.findById.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toMatchObject({
      code: 'LOG_NOT_FOUND',
    });
  });
});
