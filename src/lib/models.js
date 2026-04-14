import crypto from 'crypto';

export function generateEventID(event) {
  const data = `${event.event_name}|${event.user_id}|${event.timestamp}`;
  return crypto.createHash('md5').update(data).digest('hex');
}

export function mapToRecord(event) {
  const metadataStr = {};
  if (event.metadata) {
    for (const [key, value] of Object.entries(event.metadata)) {
      metadataStr[key] = String(value);
    }
  }

  // ClickHouse expects DateTime in YYYY-MM-DD HH:MM:SS or ISO format
  // timestamp from payload is unix seconds
  const timestamp = new Date(event.timestamp * 1000).toISOString().slice(0, 19).replace('T', ' ');
  const inserted_at = new Date().toISOString().slice(0, 19).replace('T', ' ');

  return {
    event_id: generateEventID(event),
    event_name: event.event_name,
    user_id: event.user_id,
    timestamp: timestamp,
    channel: event.channel || '',
    campaign_id: event.campaign_id || '',
    tags: event.tags || [],
    metadata: metadataStr,
    inserted_at: inserted_at,
  };
}
