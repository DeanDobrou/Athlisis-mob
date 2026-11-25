const fold = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ς/g, "σ");

/** A test for text containing `q`, ignoring accents and a final ς, so "γιωργοσ" finds "Γιώργος". */
export function match(q: string) {
  const wanted = fold(q.trim());
  return (text: string) => fold(text).includes(wanted);
}
