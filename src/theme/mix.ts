export const mix = (a: string, share: number, b: string) => "#" + [1, 3, 5].map(i =>
  Math.round(parseInt(a.slice(i, i + 2), 16) * share + parseInt(b.slice(i, i + 2), 16) * (1 - share))
    .toString(16).padStart(2, "0")).join("");
