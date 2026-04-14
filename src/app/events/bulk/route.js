import { NextResponse } from 'next/server';
import { validateEvent } from '@/lib/validators';
import { mapToRecord } from '@/lib/models';
import client, { ensureSchema } from '@/lib/db';

export async function POST(request) {
  try {
    await ensureSchema();
    const events = await request.json();
    
    if (!Array.isArray(events)) {
      return NextResponse.json({ error: 'Payload must be an array' }, { status: 400 });
    }

    const records = events.map(event => {
      validateEvent(event);
      return mapToRecord(event);
    });

    if (records.length > 0) {
      await client.insert({
        table: 'events',
        values: records,
        format: 'JSONEachRow',
      });
    }

    return NextResponse.json({ 
      status: 'created', 
      count: records.length 
    }, { status: 201 });
  } catch (error) {
    console.error('Bulk ingest error:', error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
