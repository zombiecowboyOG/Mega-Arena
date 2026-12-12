CREATE TABLE IF NOT EXISTS battles (
 event TEXT PRIMARY KEY NOT NULL, player TEXT NOT NULL, day TEXT NOT NULL,
 revision TEXT NOT NULL, mega TEXT NOT NULL, category TEXT NOT NULL,
 mode TEXT NOT NULL, format TEXT NOT NULL, difficulty TEXT NOT NULL, facility TEXT NOT NULL,
 outcome TEXT NOT NULL, turns INTEGER NOT NULL, activated INTEGER NOT NULL,
 survived INTEGER NOT NULL, kos INTEGER NOT NULL, dealt REAL NOT NULL, received REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS player_day ON battles(player,day);
CREATE INDEX IF NOT EXISTS revision_day ON battles(revision,day);
CREATE INDEX IF NOT EXISTS battle_day ON battles(day);
