-- 今日の 1 問のランキング (Cloudflare D1)。day は日本時間で数えた 1970-01-01 からの日数
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,            -- 端末の合言葉のハッシュ。合言葉そのものは持たない
  name TEXT NOT NULL,
  auto INTEGER NOT NULL DEFAULT 1, -- 1: 自動の名前
  named INTEGER NOT NULL DEFAULT 0, -- 最後に自分で名前を変えた日
  hidden TEXT,                    -- 通報や管理で隠した、もとの名前
  blocked INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS tries (
  id INTEGER PRIMARY KEY,
  day INTEGER NOT NULL, ev TEXT NOT NULL, user TEXT NOT NULL,
  start INTEGER NOT NULL,         -- 問題を見た時刻 (ミリ秒)
  done INTEGER NOT NULL DEFAULT 0,
  t INTEGER, pen INTEGER, score INTEGER, -- t はミリ秒 (最少手数は手数)。score は順位を決める数で、DNF は大きな数
  sol TEXT, at INTEGER,
  UNIQUE (day, ev, user)
);
CREATE INDEX IF NOT EXISTS tries_board ON tries (day, ev, done, score);
CREATE INDEX IF NOT EXISTS tries_user ON tries (user, day);
CREATE TABLE IF NOT EXISTS scrambles (day INTEGER NOT NULL, ev TEXT NOT NULL, scr TEXT NOT NULL, PRIMARY KEY (day, ev)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS reports (user TEXT NOT NULL, name TEXT NOT NULL, by TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (user, name, by)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS words (w TEXT PRIMARY KEY) WITHOUT ROWID; -- 名前に使えない言葉。= で始まるものは全体が一致したときだけ断る
-- 記録の控え。owner は合言葉のハッシュ (users.id と同じ作り方。users になくてもよい)、dev は端末の番号、data は縮めた記録
CREATE TABLE IF NOT EXISTS backups (owner TEXT NOT NULL, dev TEXT NOT NULL, n INTEGER NOT NULL, size INTEGER NOT NULL, at INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (owner, dev));
CREATE INDEX IF NOT EXISTS backups_size ON backups (size);
-- スマートキューブの 1 手ごとの記録の控え。owner と dev は backups と同じ。大きさの上限を分けるため、表も分ける
CREATE TABLE IF NOT EXISTS moves (owner TEXT NOT NULL, dev TEXT NOT NULL, size INTEGER NOT NULL, at INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (owner, dev));
CREATE INDEX IF NOT EXISTS moves_size ON moves (size);
-- 使われ方の集計。日と鍵ごとの数だけで、だれの分かは残さない。鍵の意味は tally.js の頭に書いてある
CREATE TABLE IF NOT EXISTS counts (day INTEGER NOT NULL, key TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, key)) WITHOUT ROWID;
