export function slugify(s) {
  return String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export function isbn10(isbn13) {
  if (!isbn13 || String(isbn13).length !== 13 || !String(isbn13).startsWith("978")) return null;
  const core = String(isbn13).slice(3, 12);
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(core[i]) * (10 - i);
  const rem = (11 - (sum % 11)) % 11;
  return core + (rem === 10 ? "X" : String(rem));
}
