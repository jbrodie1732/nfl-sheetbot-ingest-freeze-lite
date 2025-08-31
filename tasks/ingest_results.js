
import 'node-fetch';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const TARGET_WEEK_NUMBER = Number(process.env.TARGET_WEEK_NUMBER || '1');

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

export const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

function sleep(ms){ return new Promise(r=>setTimeout(r, ms)); }

/**
 * Optional: write final scores for grading.
 * In a real setup, pull from a scores API. Here accepts simple examples.
 * Set env or adapt to your preferred source.
 */
async function run(){
  console.log('Ingest results for week', TARGET_WEEK_NUMBER);
  const { data: games } = await sb.from('game').select('id, espn_game_id').eq('week_number', TARGET_WEEK_NUMBER);
  for (const g of games){
    // Placeholder: no-op unless you provide your own mapping
    // Example: await sb.from('game_result').upsert({ game_id: g.id, home_score: 24, away_score: 17, final_at: new Date().toISOString() });
  }
  console.log('Done. Use /admin to compute leaderboard views.');
}
run().catch(e=>{ console.error(e); process.exit(1); });
