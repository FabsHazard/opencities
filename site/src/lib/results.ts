import { plain } from "./brand.ts";

type Row = { name: string };
export type Group<R> = { title?: string; rows: R[] };
/** How many rows of the city on the screen show when there is something elsewhere too, so that is still in sight. */
const MOST = 8;

/** Puts the results in order: the city on the screen, then everywhere else, and last the offer to add what is missing. A name typed in full goes first, wherever it is, so "paris" and Enter leads to Paris. */
export function grouped<R extends Row>(local: Group<R>, others: Group<R>, add: R[], q: string): Group<R>[] {
  const whole = (g: Group<R>) => g.rows.some((r) => plain(r.name) === q), away = whole(others) && !whole(local);
  const near = { ...local, rows: others.rows.length ? local.rows.slice(0, MOST) : local.rows };
  if (away) return [others, { ...near, rows: [...near.rows, ...add] }].filter((g) => g.rows.length);
  return [near, { ...others, rows: [...others.rows, ...add] }].filter((g) => g.rows.length);
}
/** "new york" as "New York". */
export const titled = (typed: string) => typed.trim().replace(/(^|\s)\p{Ll}/gu, (c) => c.toUpperCase());
