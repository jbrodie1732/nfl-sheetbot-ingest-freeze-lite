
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
 * Pulls ESPN v2 schedule/odds for NFL and upserts teams & games.
 * NOTE: ESPN endpoints are not guaranteed stable; adapt as needed.
 */
const NFL_SPORT = 'football';
const NFL_LEAGUE = 'nfl';

async function fetchWeekGames(week){
  // Example ESPN v2 URL (schedule/odds)
  const url = `https://site.api.espn.com/apis/v2/sports/${NFL_SPORT}/${NFL_LEAGUE}/scoreboard?week=${week}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`ESPN fetch failed ${res.status}`);
  return await res.json();
}

function abbrFromTeam(t){
  // ESPN provides abbreviations like PHI, DAL … fallback to shortDisplayName if needed
  return (t?.abbreviation || t?.shortDisplayName || '').toUpperCase();
}

function parseGames(json){
  const events = json?.events ?? [];
  const games = [];
  for (const ev of events) {
    const cid = ev?.competitions?.[0];
    if (!cid) continue;
    const home = cid.competitors.find((c)=>c.homeAway === 'home')?.team;
    const away = cid.competitors.find((c)=>c.homeAway === 'away')?.team;
    const startsAt = cid.date;
    const homeAbbr = abbrFromTeam(home);
    const awayAbbr = abbrFromTeam(away);

    // Lines (spread/total) may be nested; snapshot again at freeze
    let spread = null, total = null;
    const odds = cid.odds?.[0];
    if (odds) {
      const details = odds.details || '';
      // naive parse e.g., "PHI -7.0 O/U 45.5" (will vary)
      const m = details.match(/(-?\d+\.?\d*)[^\d]+(\d+\.?\d*)/);
      if (m) { spread = Number(m[1]); total = Number(m[2]); }
    }

    games.push({
      espn_game_id: ev.id,
      starts_at: startsAt,
      home_abbr: homeAbbr, away_abbr: awayAbbr,
      spread, total
    });
  }
  return games;
}

async function upsertTeams(abbrs){
  for (const abbr of abbrs) {
    if (!abbr) continue;
    await sb.from('team').upsert({ abbr }, { onConflict: 'abbr' });
  }
}

async function run(){
  console.log('Ingest week', TARGET_WEEK_NUMBER);
  const data = await fetchWeekGames(TARGET_WEEK_NUMBER);
  const games = parseGames(data);
  const abbrs = new Set();
  games.forEach(g=>{ abbrs.add(g.home_abbr); abbrs.add(g.away_abbr); });
  await upsertTeams(Array.from(abbrs));

  for (const g of games){
    const { data: home } = await sb.from('team').select('id').eq('abbr', g.home_abbr).single();
    const { data: away } = await sb.from('team').select('id').eq('abbr', g.away_abbr).single();
    const row = {
      league_id: null, // default single-league
      week_number: TARGET_WEEK_NUMBER,
      home_team_id: home?.id, away_team_id: away?.id,
      starts_at: g.starts_at,
      espn_game_id: g.espn_game_id
    };
    await sb.from('game').upsert(row, { onConflict: 'espn_game_id' });
  }

  console.log(`Upserted ${games.length} games for week ${TARGET_WEEK_NUMBER}`);
}

run().catch(e=>{ console.error(e); process.exit(1); });
