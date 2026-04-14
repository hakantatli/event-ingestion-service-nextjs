export function validateEvent(event) {
  if (!event.event_name) {
    throw new Error('event_name is required');
  }
  if (!event.user_id) {
    throw new Error('user_id is required');
  }
  if (!event.timestamp || event.timestamp <= 0) {
    throw new Error('invalid timestamp');
  }

  const now = Math.floor(Date.now() / 1000);
  if (event.timestamp < now - 3600 || event.timestamp > now + 3600) {
    throw new Error('timestamp must be within 1 hour of current time');
  }

  return true;
}
