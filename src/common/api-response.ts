export interface ApiResponse<T> {
  success: boolean;
  code: string;
  message: string;
  data: T;
}

export function ok<T>(
  data: T,
  message = '요청을 처리했습니다.',
): ApiResponse<T> {
  return { success: true, code: 'OK', message, data };
}
