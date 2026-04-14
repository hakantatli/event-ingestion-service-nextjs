import { NextResponse } from 'next/server';
import { validateEvent } from '@/lib/validators';
import { mapToRecord } from '@/lib/models';
import batcher from '@/lib/batcher';
import { ensureSchema } from '@/lib/db';

export async function POST(request) {
  try {
    await ensureSchema();
    const body = await request.json();
    
    validateEvent(body);
    const record = mapToRecord(body);
    
    // Add to batcher (async)
    await batcher.add(record);
    
    return NextResponse.json({ status: 'accepted' }, { status: 202 });
  } catch (error) {
    console.error('Ingest error:', error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
