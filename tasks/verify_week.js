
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

async function run(){
  console.log('Verify week', TARGET_WEEK_NUMBER);
  const { data: games } = await sb.from('game').select('*').eq('week_number', TARGET_WEEK_NUMBER);
  const missing = games.filter(g => !g.freeze_fav_team_id || !g.freeze_dog_team_id || !g.freeze_spread || !g.freeze_total);
  if (missing.length) {
    console.log('Missing freeze fields for', missing.length, 'games');
    process.exit(2);
  }
  console.log('All games have frozen lines');
}

run().catch(e=>{ console.error(e); process.exit(1); });
