import client from './db';

class EventBatcher {
  constructor(batchSize = 1000, flushInterval = 50) {
    this.batchSize = batchSize;
    this.flushInterval = flushInterval;
    this.queue = [];
    this.timer = null;
    this.isFlushing = false;
  }

  async add(event) {
    this.queue.push(event);

    if (this.queue.length >= this.batchSize) {
      await this.flush();
    } else if (!this.timer) {
      this.timer = setTimeout(() => this.flush(), this.flushInterval);
    }
  }

  async flush() {
    if (this.isFlushing || this.queue.length === 0) return;

    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    this.isFlushing = true;
    const batch = [...this.queue];
    this.queue = [];

    try {
      await client.insert({
        table: 'events',
        values: batch,
        format: 'JSONEachRow',
      });
      // console.log(`Flushed ${batch.length} events to ClickHouse`);
    } catch (error) {
      console.error('Failed to flush events to ClickHouse:', error);
      // In a real production app, we might want to put them back in the queue or use a dead-letter queue
    } finally {
      this.isFlushing = false;
      
      // If items were added while flushing, schedule another flush
      if (this.queue.length > 0 && !this.timer) {
        this.timer = setTimeout(() => this.flush(), this.flushInterval);
      }
    }
  }
}

// Ensure singleton behavior in Next.js development and production
const globalBatcher = global.eventBatcher || new EventBatcher();
if (process.env.NODE_ENV !== 'production') global.eventBatcher = globalBatcher;

export default globalBatcher;
