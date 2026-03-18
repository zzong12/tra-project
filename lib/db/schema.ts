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
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});
