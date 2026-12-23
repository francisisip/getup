/** Most used first. */
export const ranked = (all: string[]) => {
  const n = new Map<string, number>()
  all.filter(Boolean).forEach((x) => n.set(x, (n.get(x) ?? 0) + 1))
  return [...n].sort((a, b) => b[1] - a[1]).map(([x]) => x)
}
