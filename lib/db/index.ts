import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import * as schema from './schema';
import { join } from 'path';
import { mkdirSync, existsSync } from 'fs';

const configuredDbPath = process.env.APP_DB_PATH;
const dataDir = configuredDbPath ? join(configuredDbPath, '..') : join(process.cwd(), 'data');
if (!existsSync(dataDir)) {
  mkdirSync(dataDir, { recursive: true });
}

const dbPath = configuredDbPath ?? join(dataDir, 'app.db');
export const sqlite = new Database(dbPath);
sqlite.pragma('journal_mode = WAL');

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS prediction_usage (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id TEXT NOT NULL,
    date TEXT NOT NULL,
    count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE UNIQUE INDEX IF NOT EXISTS device_date_idx ON prediction_usage (device_id, date);

  CREATE TABLE IF NOT EXISTS prediction_results (
    id TEXT PRIMARY KEY,
    home_team TEXT NOT NULL,
    away_team TEXT NOT NULL,
    prediction TEXT NOT NULL,
    agent_a_data TEXT NOT NULL,
    agent_b_data TEXT NOT NULL,
    agent_c_data TEXT NOT NULL,
    poster TEXT NOT NULL,
    fun_fallback INTEGER NOT NULL DEFAULT 0,
    data_version TEXT NOT NULL DEFAULT 'seed-v1',
    data_synced_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS football_teams (
    name TEXT PRIMARY KEY,
    name_cn TEXT NOT NULL,
    flag TEXT NOT NULL,
    confederation TEXT NOT NULL,
    qualification_status TEXT NOT NULL DEFAULT 'candidate',
    source TEXT NOT NULL DEFAULT 'seed',
    synced_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS team_snapshots (
    team_name TEXT PRIMARY KEY,
    fifa_rank INTEGER NOT NULL,
    elo_rating INTEGER NOT NULL,
    attack INTEGER NOT NULL,
    defense INTEGER NOT NULL,
    midfield INTEGER NOT NULL,
    experience INTEGER NOT NULL,
    form INTEGER NOT NULL,
    recent_form TEXT NOT NULL,
    style TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'seed',
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS player_snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    team_name TEXT NOT NULL,
    name TEXT NOT NULL,
    name_cn TEXT NOT NULL,
    position TEXT NOT NULL,
    status TEXT NOT NULL,
    status_text TEXT NOT NULL,
    highlight TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'seed',
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE UNIQUE INDEX IF NOT EXISTS team_player_unique_idx ON player_snapshots (team_name, name);

  CREATE TABLE IF NOT EXISTS head_to_head_snapshots (
    pair_key TEXT PRIMARY KEY,
    team_a TEXT NOT NULL,
    team_b TEXT NOT NULL,
    team_a_wins INTEGER NOT NULL,
    draws INTEGER NOT NULL,
    team_b_wins INTEGER NOT NULL,
    last_five_from_team_a TEXT NOT NULL,
    memorable_match TEXT NOT NULL,
    all_matches TEXT,
    source TEXT NOT NULL DEFAULT 'seed',
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sync_jobs (
    job_key TEXT PRIMARY KEY,
    scope TEXT NOT NULL,
    status TEXT NOT NULL,
    error_message TEXT,
    details_json TEXT,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS player_lookup_cache (
    cache_key TEXT PRIMARY KEY,
    team_name TEXT NOT NULL,
    player_name TEXT NOT NULL,
    summary TEXT NOT NULL,
    sources_json TEXT NOT NULL,
    query_text TEXT NOT NULL,
    search_url TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'search-cache',
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

function hasColumn(table: string, column: string): boolean {
  const rows = sqlite.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  return rows.some((row) => row.name === column);
}

function ensureColumn(table: string, definition: string) {
  const column = definition.trim().split(/\s+/)[0];
  if (!hasColumn(table, column)) {
    try {
      sqlite.exec(`ALTER TABLE ${table} ADD COLUMN ${definition}`);
    } catch (error) {
      if (!(error instanceof Error) || !error.message.includes('duplicate column name')) {
        throw error;
      }
    }
  }
}

ensureColumn('prediction_results', "fun_fallback INTEGER NOT NULL DEFAULT 0");
ensureColumn('prediction_results', "data_version TEXT NOT NULL DEFAULT 'seed-v1'");
ensureColumn('prediction_results', 'data_synced_at TEXT');
ensureColumn('head_to_head_snapshots', 'all_matches TEXT');
ensureColumn('sync_jobs', 'details_json TEXT');
ensureColumn('player_lookup_cache', 'source TEXT NOT NULL DEFAULT \'search-cache\'');
ensureColumn('player_lookup_cache', 'updated_at TEXT NOT NULL DEFAULT (datetime(\'now\'))');

export const db = drizzle(sqlite, { schema });
