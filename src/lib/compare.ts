/** The first difference that is not zero, for sorting on one key and then the next. */
export function compareInOrder(...differences: number[]): number {
  const first = differences.find((difference) => difference !== 0);
  return first !== undefined ? first : 0;
}
