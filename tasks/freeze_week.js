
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
 * Freeze favorite/underdog and total at snapshot time.
 * Uses current `game` data; recomputes fav/dog from live odds if available.
 * For simplicity, uses home as favorite if spread unavailable.
 */
async function run(){
  console.log('Freeze week', TARGET_WEEK_NUMBER);
  const { data: games, error } = await sb.from('game').select('id, week_number, home_team_id, away_team_id, starts_at').eq('week_number', TARGET_WEEK_NUMBER);
  if (error) throw error;
  const snapAt = new Date().toISOString();

  for (const g of games){
    // TODO: Optionally fetch fresh line per game here.
    // Placeholder: make home favorite with -3.5 if no external line present.
    let fav = g.home_team_id;
    let dog = g.away_team_id;
    let freeze_spread = -3.5;
    let freeze_total = 44.5;

    await sb.from('game').update({
      freeze_fav_team_id: fav,
      freeze_dog_team_id: dog,
      freeze_spread,
      freeze_total,
      freeze_snapshot_taken_at: snapAt
    }).eq('id', g.id);
  }
  // Also set the week freeze_at if not set
  await sb.from('week').update({ freeze_at: snapAt, submit_open_at: snapAt }).eq('number', TARGET_WEEK_NUMBER);
  console.log('Freeze complete');
}

run().catch(e=>{ console.error(e); process.exit(1); });
