import type { ClientsRepository } from './clients.repository.js';
import { ClientsService } from './clients.service.js';

describe('ClientsService.getNextSessionNumber', () => {
  const findLastSession = vi.fn<ClientsRepository['findLastSession']>();
  const service = new ClientsService({
    findLastSession,
  } as unknown as ClientsRepository);

  it('마지막 회기 번호에 1을 더한다', async () => {
    findLastSession.mockResolvedValue({ sessionNumber: 7 });
    await expect(service.getNextSessionNumber(1)).resolves.toBe(8);
  });

  it('일지가 없으면 1회기부터 시작한다', async () => {
    findLastSession.mockResolvedValue({ sessionNumber: null });
    await expect(service.getNextSessionNumber(1)).resolves.toBe(1);
  });

  it('없는 내담자는 CLIENT_NOT_FOUND 에러를 낸다', async () => {
    findLastSession.mockResolvedValue(null);
    await expect(service.getNextSessionNumber(1)).rejects.toMatchObject({
      code: 'CLIENT_NOT_FOUND',
    });
  });
});
