import candidates from './candidates.json' with {type:'json'};
export const places = new Map(candidates.map(({id,branch}) => [id,branch]));
const ids = [...places.keys()];

export async function record(sql, browser, bookId) {
  await sql`INSERT INTO awards_ballots (browser_id, branch, book_id)
    VALUES (${browser}::uuid,${places.get(bookId)},${bookId})
    ON CONFLICT (browser_id,branch) DO UPDATE
      SET book_id=EXCLUDED.book_id, changed_at=now()
      WHERE awards_ballots.book_id IS DISTINCT FROM EXCLUDED.book_id`;
}

export async function snapshot(sql,browser) {
  const [data] = await sql`WITH active AS (
      SELECT * FROM awards_ballots WHERE book_id IN (SELECT jsonb_array_elements_text(${JSON.stringify(ids)}::jsonb))
    ), totals AS (SELECT book_id, count(*) AS n FROM active GROUP BY book_id)
    SELECT (SELECT jsonb_object_agg(book_id,n) FROM totals) AS totals,
      (SELECT jsonb_object_agg(branch,book_id) FROM active WHERE browser_id=${browser}::uuid) AS mine,
      count(DISTINCT browser_id)::int AS total,
      count(DISTINCT browser_id) FILTER (WHERE (changed_at AT TIME ZONE 'Asia/Seoul')::date =
        (now() AT TIME ZONE 'Asia/Seoul')::date)::int AS today FROM active`;
  return {totals:data.totals ?? {},mine:data.mine ?? {},participation:{today:data.today,total:data.total}};
}
