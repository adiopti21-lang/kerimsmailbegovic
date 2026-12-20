/** True when a "·"-separated line has an empty slot: a leading or trailing
 *  separator, or two separators with nothing between them. */
export function hasDanglingSeparators(s: string): boolean {
  const t = s.trim();
  return t.startsWith("·") || t.endsWith("·") || /·\s*·/.test(t);
}
