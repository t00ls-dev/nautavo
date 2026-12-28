/** `n` things in words, as "1 favorite" and "2 favorites". */
export const count = (n: number, one: string, many: string) =>
  n === 1 ? `1 ${one}` : `${n} ${many}`;
