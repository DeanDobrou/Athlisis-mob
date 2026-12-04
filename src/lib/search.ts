const fold = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ς/g, "σ");

/** A test for text containing `q`, ignoring accents and a final ς, so "γιωργοσ" finds "Γιώργος". */
export function match(q: string) {
  const wanted = fold(q.trim());
  return (text: string) => fold(text).includes(wanted);
}

/** A test for a member whose name or email contains `q`, read as `match` reads it. */
export function memberMatches(q: string) {
  const found = match(q);
  return (m: { first_name: string; last_name: string; email: string }) =>
    found(`${m.first_name} ${m.last_name} ${m.email}`);
}
