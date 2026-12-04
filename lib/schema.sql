CREATE TABLE IF NOT EXISTS awards_ballots (
  browser_id uuid NOT NULL,
  branch text NOT NULL,
  book_id text NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (browser_id, branch)
)
