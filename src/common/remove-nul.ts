/** PostgreSQL이 저장하지 못하는 NUL 문자를 지운다. 붙여 넣은 글에 섞일 수 있지만 눈에 보이지 않는다 */
export function removeNul(text: string): string {
  return text.replaceAll('\0', '');
}
