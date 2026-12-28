/** PATCH 요청에 고칠 필드가 하나라도 있는지 확인한다 */
export function hasAnyField(input: object): boolean {
  return Object.values(input).some((value) => value !== undefined);
}
