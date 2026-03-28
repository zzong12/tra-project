import { sqliteTable, text, integer, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const predictionUsage = sqliteTable('prediction_usage', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  deviceId: text('device_id').notNull(),
  date: text('date').notNull(),
  count: integer('count').notNull().default(0),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
}, (table) => [
  uniqueIndex('device_date_idx').on(table.deviceId, table.date),
]);

export const predictionResults = sqliteTable('prediction_results', {
  id: text('id').primaryKey(),
  homeTeam: text('home_team').notNull(),
  awayTeam: text('away_team').notNull(),
  prediction: text('prediction').notNull(),
  agentAData: text('agent_a_data').notNull(),
  agentBData: text('agent_b_data').notNull(),
  agentCData: text('agent_c_data').notNull(),
  poster: text('poster').notNull(),
  funFallback: integer('fun_fallback', { mode: 'boolean' }).notNull().default(false),
  dataVersion: text('data_version').notNull().default('seed-v1'),
  dataSyncedAt: text('data_synced_at'),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

export const footballTeams = sqliteTable('football_teams', {
  name: text('name').primaryKey(),
  nameCn: text('name_cn').notNull(),
  flag: text('flag').notNull(),
  confederation: text('confederation').notNull(),
  qualificationStatus: text('qualification_status').notNull().default('candidate'),
  source: text('source').notNull().default('seed'),
  syncedAt: text('synced_at').notNull().default(sql`(datetime('now'))`),
});

export const teamSnapshots = sqliteTable('team_snapshots', {
  teamName: text('team_name').primaryKey(),
  fifaRank: integer('fifa_rank').notNull(),
  eloRating: integer('elo_rating').notNull(),
  attack: integer('attack').notNull(),
  defense: integer('defense').notNull(),
  midfield: integer('midfield').notNull(),
  experience: integer('experience').notNull(),
  form: integer('form').notNull(),
  recentForm: text('recent_form').notNull(),
  style: text('style').notNull(),
  source: text('source').notNull().default('seed'),
  updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
});

export const playerSnapshots = sqliteTable('player_snapshots', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  teamName: text('team_name').notNull(),
  name: text('name').notNull(),
  nameCn: text('name_cn').notNull(),
  position: text('position').notNull(),
  status: text('status').notNull(),
  statusText: text('status_text').notNull(),
  highlight: text('highlight').notNull(),
  source: text('source').notNull().default('seed'),
  updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
}, (table) => [
  uniqueIndex('team_player_unique_idx').on(table.teamName, table.name),
]);

export const headToHeadSnapshots = sqliteTable('head_to_head_snapshots', {
  pairKey: text('pair_key').primaryKey(),
  teamA: text('team_a').notNull(),
  teamB: text('team_b').notNull(),
  teamAWins: integer('team_a_wins').notNull(),
  draws: integer('draws').notNull(),
  teamBWins: integer('team_b_wins').notNull(),
  lastFiveFromTeamA: text('last_five_from_team_a').notNull(),
  memorableMatch: text('memorable_match').notNull(),
  allMatches: text('all_matches'),
  source: text('source').notNull().default('seed'),
  updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
});

export const syncJobs = sqliteTable('sync_jobs', {
  jobKey: text('job_key').primaryKey(),
  scope: text('scope').notNull(),
  status: text('status').notNull(),
  errorMessage: text('error_message'),
  detailsJson: text('details_json'),
  updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
});

export const playerLookupCache = sqliteTable('player_lookup_cache', {
  cacheKey: text('cache_key').primaryKey(),
  teamName: text('team_name').notNull(),
  playerName: text('player_name').notNull(),
  summary: text('summary').notNull(),
  sourcesJson: text('sources_json').notNull(),
  queryText: text('query_text').notNull(),
  searchUrl: text('search_url').notNull(),
  source: text('source').notNull().default('search-cache'),
  updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
});
