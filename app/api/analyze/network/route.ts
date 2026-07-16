import { NextResponse } from 'next/server';
import { readDatabase } from '@/services/db';
import fs from 'fs';
import path from 'path';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('user_id');

  if (!userId) {
    return NextResponse.json({ success: false, error: 'user_id is required' }, { status: 400 });
  }

  // Load from graphs/usr_XXX.json
  const graphPath = path.resolve(process.cwd(), 'data', 'graphs', `${userId}.json`);
  if (!fs.existsSync(graphPath)) {
    return NextResponse.json({ success: false, error: 'User graph not found' }, { status: 404 });
  }

  try {
    const content = fs.readFileSync(graphPath, 'utf8');
    const data = JSON.parse(content);
    return NextResponse.json({
      success: true,
      nodes: data.nodes,
      edges: data.edges,
      mule_networks_detected: data.muleDetected,
      layout: data.layout || 'tree',
      flagged_chains: [], // Kept for compatibility
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: 'Error loading graph database: ' + error.message }, { status: 500 });
  }
}
