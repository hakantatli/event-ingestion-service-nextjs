import { NextResponse } from 'next/server';
import client, { ensureSchema } from '@/lib/db';

const cache = new Map();
const CACHE_TTL = 10000; // 10 seconds

export async function GET(request) {
  try {
    await ensureSchema();
    const { searchParams } = new URL(request.url);
    const eventName = searchParams.get('event_name');
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const groupBy = searchParams.get('group_by');

    if (!eventName) {
      return NextResponse.json({ error: 'event_name is required' }, { status: 400 });
    }

    const cacheKey = `${from}|${to}|${eventName}|${groupBy}`;
    const cached = cache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      // console.log('Cache hit for key:', cacheKey);
      return NextResponse.json(cached.data);
    }

    let query = `
      SELECT 
        count(*) as total_event_count,
        uniqExact(user_id) as unique_event_count
    `;

    if (groupBy) {
      const allowedGroups = {
        'channel': true,
        'campaign_id': true,
        'toStartOfHour(timestamp)': true,
        'toStartOfDay(timestamp)': true,
      };
      if (!allowedGroups[groupBy]) {
        return NextResponse.json({ error: 'invalid group by column' }, { status: 400 });
      }
      query += `, ${groupBy} as grouped_by`;
    }

    query += ` FROM events FINAL WHERE event_name = {event_name:String} `;

    const queryParams = { event_name: eventName };

    if (from) {
      query += ' AND timestamp >= toDateTime({from:Int64}) ';
      queryParams.from = parseInt(from, 10);
    }

    if (to) {
      query += ' AND timestamp <= toDateTime({to:Int64}) ';
      queryParams.to = parseInt(to, 10);
    }

    if (groupBy) {
      query += ` GROUP BY ${groupBy} `;
    }

    const resultSet = await client.query({
      query,
      query_params: queryParams,
      format: 'JSONEachRow',
    });

    const rows = await resultSet.json();
    
    let response = {
      total_event_count: 0,
      unique_event_count: 0,
      grouped_data: []
    };

    if (groupBy) {
      rows.forEach(row => {
        const total = parseInt(row.total_event_count, 10);
        const unique = parseInt(row.unique_event_count, 10);
        response.grouped_data.push({
          group: row.grouped_by,
          total_event_count: total,
          unique_event_count: unique
        });
        response.total_event_count += total;
        response.unique_event_count += unique;
      });
    } else if (rows.length > 0) {
      response.total_event_count = parseInt(rows[0].total_event_count, 10);
      response.unique_event_count = parseInt(rows[0].unique_event_count, 10);
    }

    // Cache the response
    cache.set(cacheKey, {
      data: response,
      expiresAt: Date.now() + CACHE_TTL
    });

    return NextResponse.json(response);
  } catch (error) {
    console.error('Metrics error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
