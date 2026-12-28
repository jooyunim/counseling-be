import { createLogSchema } from './logs.schema.js';

const isValidDate = (sessionDate: string) =>
  createLogSchema.safeParse({
    clientId: 1,
    sessionNumber: 1,
    sessionDate,
    content: '가상의 상담 내용',
  }).success;

describe('createLogSchema의 상담일', () => {
  beforeEach(() => {
    // UTC로는 27일이지만 한국은 이미 28일 오전 8시다
    vi.useFakeTimers({ now: new Date('2026-12-27T23:00:00Z') });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('한국 기준 오늘까지만 받는다', () => {
    expect(isValidDate('2026-12-28')).toBe(true);
    expect(isValidDate('2026-12-29')).toBe(false);
  });

  it('1900년 이전 날짜는 잘못 입력한 것으로 본다', () => {
    expect(isValidDate('1900-01-01')).toBe(true);
    expect(isValidDate('1899-12-31')).toBe(false);
  });

  it('형식이 틀리면 형식 안내만 한다', () => {
    const result = createLogSchema.shape.sessionDate.safeParse('날짜 아님');
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      '날짜는 YYYY-MM-DD 형식이어야 합니다.',
    ]);
  });
});
