import { NextResponse } from 'next/server';
import { readDatabase, writeDatabase } from '@/services/db';
import { telemetryIngestSchema } from '@/lib/schemas';

export const dynamic = 'force-dynamic';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = telemetryIngestSchema.parse(body);

    const telemetry = readDatabase('telemetry/telemetry.json') || [];

    const currentParsed = parsed as any;
    const newRecord = {
      id: generateUUID(),
      ...currentParsed,
      created_at: currentParsed.created_at || new Date().toISOString(),
    };

    telemetry.push(newRecord);
    writeDatabase('telemetry/telemetry.json', telemetry);

    // Also update baseline weights locally
    const baselines = readDatabase('user_baselines.json') || [];
    const idx = baselines.findIndex((b: any) => b.user_id === parsed.user_id);
    if (idx !== -1) {
      const baseline = baselines[idx];
      const devices = baseline.common_devices || [];
      const devIdx = devices.findIndex((d: any) => d.device_id === parsed.device_id);
      if (devIdx !== -1) {
        devices[devIdx].count = (devices[devIdx].count || 0) + 1;
      } else {
        devices.push({ device_id: parsed.device_id, count: 1 });
      }
      
      const locations = baseline.common_locations || [];
      const locIdx = locations.findIndex((l: any) => l.location === parsed.location);
      if (locIdx !== -1) {
        locations[locIdx].count = (locations[locIdx].count || 0) + 1;
      } else if (parsed.location) {
        locations.push({ location: parsed.location, count: 1 });
      }

      baselines[idx] = {
        ...baseline,
        common_devices: devices,
        common_locations: locations,
        updated_at: new Date().toISOString(),
      };
      writeDatabase('user_baselines.json', baselines);
    }

    return NextResponse.json({
      success: true,
      message: 'Telemetry ingested successfully',
      data: newRecord,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
