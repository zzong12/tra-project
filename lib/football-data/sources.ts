import type { TeamProfile } from '@/lib/agents/types';
import { getFootballSyncConfig } from './config';

export interface SourceFact<T> {
  value: T;
  source: string;
}

export interface TeamSyncFacts {
  fifaRank?: SourceFact<number>;
  eloRating?: SourceFact<number>;
}

export interface TeamSyncSource {
  name: string;
  fetch(teamName: string): Promise<TeamSyncFacts>;
}

const FIFA_TEAM_CODES: Record<string, string> = {
  Argentina: 'ARG',
  Brazil: 'BRA',
  France: 'FRA',
  England: 'ENG',
  Spain: 'ESP',
  Germany: 'GER',
  Portugal: 'POR',
  Netherlands: 'NED',
  Italy: 'ITA',
  Belgium: 'BEL',
  Croatia: 'CRO',
  Denmark: 'DEN',
  Switzerland: 'SUI',
  Austria: 'AUT',
  Serbia: 'SRB',
  Poland: 'POL',
  Scotland: 'SCO',
  Wales: 'WAL',
  Ukraine: 'UKR',
  Turkey: 'TUR',
  Colombia: 'COL',
  Uruguay: 'URU',
  Ecuador: 'ECU',
  Paraguay: 'PAR',
  Chile: 'CHI',
  Peru: 'PER',
  Bolivia: 'BOL',
  Venezuela: 'VEN',
  USA: 'USA',
  Mexico: 'MEX',
  Canada: 'CAN',
  'Costa Rica': 'CRC',
  Jamaica: 'JAM',
  Japan: 'JPN',
  'South Korea': 'KOR',
  Australia: 'AUS',
  'Saudi Arabia': 'KSA',
  Iran: 'IRN',
  Qatar: 'QAT',
  Morocco: 'MAR',
  Senegal: 'SEN',
  Nigeria: 'NGA',
  Cameroon: 'CMR',
  Ghana: 'GHA',
  Egypt: 'EGY',
  Tunisia: 'TUN',
  Algeria: 'ALG',
  'New Zealand': 'NZL',
};

const ELO_TEAM_SLUGS: Record<string, string> = {
  Argentina: 'Argentina',
  Brazil: 'Brazil',
  France: 'France',
  England: 'England',
  Spain: 'Spain',
  Germany: 'Germany',
  Portugal: 'Portugal',
  Netherlands: 'Netherlands',
  Italy: 'Italy',
  Belgium: 'Belgium',
  Croatia: 'Croatia',
  Denmark: 'Denmark',
  Switzerland: 'Switzerland',
  Austria: 'Austria',
  Serbia: 'Serbia',
  Poland: 'Poland',
  Scotland: 'Scotland',
  Wales: 'Wales',
  Ukraine: 'Ukraine',
  Turkey: 'Turkey',
  Colombia: 'Colombia',
  Uruguay: 'Uruguay',
  Ecuador: 'Ecuador',
  Paraguay: 'Paraguay',
  Chile: 'Chile',
  Peru: 'Peru',
  Bolivia: 'Bolivia',
  Venezuela: 'Venezuela',
  USA: 'United_States',
  Mexico: 'Mexico',
  Canada: 'Canada',
  'Costa Rica': 'Costa_Rica',
  Jamaica: 'Jamaica',
  Japan: 'Japan',
  'South Korea': 'Korea_Republic',
  Australia: 'Australia',
  'Saudi Arabia': 'Saudi_Arabia',
  Iran: 'Iran',
  Qatar: 'Qatar',
  Morocco: 'Morocco',
  Senegal: 'Senegal',
  Nigeria: 'Nigeria',
  Cameroon: 'Cameroon',
  Ghana: 'Ghana',
  Egypt: 'Egypt',
  Tunisia: 'Tunisia',
  Algeria: 'Algeria',
  'New Zealand': 'New_Zealand',
};

export function parseFifaRankingFromHtml(html: string): number | null {
  const index = html.search(/Current rank/i);
  if (index === -1) return null;
  const text = html
    .slice(index, index + 240)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const match = text.match(/\b(\d{1,3})(?:st|nd|rd|th)?\b/i);
  return match ? Number(match[1]) : null;
}

export function parseEloRatingFromHtml(html: string): number | null {
  const patterns = [
    /Elo rating[\s\S]{0,80}?(\d{3,4})/i,
    /Rating[\s\S]{0,40}?(\d{3,4})/i,
    /title=["']?Rating["']?[\s\S]{0,40}?(\d{3,4})/i,
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) return Number(match[1]);
  }
  return null;
}

async function fetchText(url: string): Promise<string | null> {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'tra-project-data-sync/1.0' },
    cache: 'no-store',
  }).catch(() => null);

  if (!res?.ok) return null;
  return res.text();
}

const fifaRankingSource: TeamSyncSource = {
  name: 'fifa-ranking',
  async fetch(teamName) {
    const code = FIFA_TEAM_CODES[teamName];
    if (!code) return {};
    const html = await fetchText(`https://inside.fifa.com/fifa-world-ranking/${code}?gender=men`);
    const ranking = html ? parseFifaRankingFromHtml(html) : null;
    return ranking ? { fifaRank: { value: ranking, source: this.name } } : {};
  },
};

const eloRatingSource: TeamSyncSource = {
  name: 'world-football-elo',
  async fetch(teamName) {
    const slug = ELO_TEAM_SLUGS[teamName];
    if (!slug) return {};
    const html = await fetchText(`https://www.eloratings.net/${slug}`);
    const eloRating = html ? parseEloRatingFromHtml(html) : null;
    return eloRating ? { eloRating: { value: eloRating, source: this.name } } : {};
  },
};

export async function resolveTeamSyncFacts(teamName: string): Promise<TeamSyncFacts> {
  const config = getFootballSyncConfig();
  const sources: TeamSyncSource[] = [];

  if (config.enableFifaRanking && config.rankingSource === 'fifa') {
    sources.push(fifaRankingSource);
  }
  if (config.sourcePolicy !== 'seed-only' && config.eloSource === 'world-football-elo') {
    sources.push(eloRatingSource);
  }

  const resolved: TeamSyncFacts = {};
  for (const source of sources) {
    const facts = await source.fetch(teamName);
    if (facts.fifaRank && !resolved.fifaRank) {
      resolved.fifaRank = facts.fifaRank;
    }
    if (facts.eloRating && !resolved.eloRating) {
      resolved.eloRating = facts.eloRating;
    }
  }

  return resolved;
}

export function mergeAuthoritativeTeamProfile(
  profile: TeamProfile,
  facts: TeamSyncFacts,
): { profile: TeamProfile; sources: string[] } {
  const sources = [facts.fifaRank?.source, facts.eloRating?.source].filter(Boolean) as string[];
  return {
    profile: {
      ...profile,
      fifaRank: facts.fifaRank?.value ?? profile.fifaRank,
      eloRating: facts.eloRating?.value ?? profile.eloRating,
    },
    sources,
  };
}
