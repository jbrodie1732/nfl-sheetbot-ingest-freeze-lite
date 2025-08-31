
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
  const now = new Date().toISOString();
  await sb.from('week').update({ submit_open_at: now }).eq('number', TARGET_WEEK_NUMBER);
  console.log('Week open set to now');
}
run().catch(e=>{ console.error(e); process.exit(1); });
