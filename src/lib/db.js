import { createClient } from '@clickhouse/client';

const client = createClient({
  url: process.env.CLICKHOUSE_HOST || 'http://localhost:8123',
  username: process.env.CLICKHOUSE_USER || 'event_user',
  password: process.env.CLICKHOUSE_PASSWORD || 'event_password',
  database: process.env.CLICKHOUSE_DATABASE || 'events_db',
});

export default client;

let initialized = false;
export async function ensureSchema() {
  if (initialized) return;
  const query = `
    CREATE TABLE IF NOT EXISTS events (
      event_id String,
      event_name String,
      user_id String,
      timestamp DateTime,
      channel String,
      campaign_id String,
      tags Array(String),
      metadata Map(String, String),
      inserted_at DateTime DEFAULT now()
    ) ENGINE = ReplacingMergeTree(inserted_at)
    ORDER BY (event_name, timestamp, user_id, event_id);
  `;

  try {
    await client.exec({ query });
    initialized = true;
    console.log('ClickHouse schema initialized');
  } catch (error) {
    console.error('Failed to initialize ClickHouse schema:', error);
    // Don't set initialized to true so it retries on next request
    throw error;
  }
}
