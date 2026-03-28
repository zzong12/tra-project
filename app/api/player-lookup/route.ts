import { NextRequest } from 'next/server';
import { resolveTeamName } from '@/data/teams-list';
import { getFootballSyncConfig } from '@/lib/football-data/config';
import {
  getCachedPlayerLookup,
  getLocalPlayerLookup,
  saveCachedPlayerLookup,
} from '@/lib/football-data/service';

export const runtime = 'nodejs';
export const maxDuration = 30;

function buildSearchUrl(query: string): string {
  return `https://www.bing.com/search?q=${encodeURIComponent(query)}`;
}

async function tavilySearch(query: string): Promise<{ summary: string; sources: Array<{ title: string; url?: string }> }> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) {
    return { summary: '', sources: [] };
  }

  const res = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      search_depth: 'basic',
      max_results: 4,
      include_answer: true,
    }),
  });

  if (!res.ok) {
    return { summary: '', sources: [] };
  }

  const data = await res.json();
  return {
    summary: typeof data.answer === 'string' ? data.answer : '',
    sources: Array.isArray(data.results)
      ? data.results.slice(0, 3).map((item: { title?: string; url?: string }) => ({
        title: item.title ?? '搜索结果',
        url: item.url,
      }))
      : [],
  };
}

export async function POST(req: NextRequest) {
  const config = getFootballSyncConfig();
  const body = await req.json().catch(() => ({}));
  const playerName = typeof body.playerName === 'string' ? body.playerName.trim() : '';
  const teamName = typeof body.teamName === 'string' ? body.teamName.trim() : '';
  const canonicalTeamName = resolveTeamName(teamName);
  const extraKeywords = Array.isArray(body.searchKeywords) ? body.searchKeywords.filter((item: unknown): item is string => typeof item === 'string') : [];

  if (!playerName || !teamName) {
    return Response.json({ error: '缺少球员或球队信息' }, { status: 400 });
  }
  if (!canonicalTeamName) {
    return Response.json({ error: '无法识别球队名称' }, { status: 400 });
  }

  const local = config.playerLookupSource !== 'tavily' ? getLocalPlayerLookup(canonicalTeamName, playerName) : null;
  const query = Array.from(new Set([playerName, canonicalTeamName, ...(local?.searchKeywords ?? []), ...extraKeywords, 'national team recent form'])).join(' ');
  const searchUrl = buildSearchUrl(query);

  if (config.playerLookupSource === 'local-db') {
    if (local) {
      return Response.json({
        playerName: local.playerName,
        teamName: local.teamName,
        summary: local.summary,
        sources: local.sources,
        searchUrl,
        queryText: query,
        hasSummary: true,
        dataSource: 'local-db',
        snapshotUpdatedAt: local.updatedAt,
      });
    }

    return Response.json({
      playerName,
      teamName: canonicalTeamName,
      summary: '本地快照中暂无该球员的可靠近况，请稍后同步数据后再试。',
      sources: [{ title: `${canonicalTeamName} 本地球员快照` }],
      searchUrl,
      queryText: query,
      hasSummary: false,
      dataSource: 'local-db-miss',
    });
  }

  const cached = getCachedPlayerLookup(canonicalTeamName, playerName);
  if (cached) {
    return Response.json({
      playerName,
      teamName: canonicalTeamName,
      summary: cached.summary,
      sources: cached.sources,
      searchUrl: cached.searchUrl,
      queryText: cached.queryText,
      hasSummary: true,
      dataSource: 'search-cache',
      snapshotUpdatedAt: cached.updatedAt,
    });
  }

  try {
    const result = await tavilySearch(query);
    const summary = result.summary || local?.summary || '暂无可靠的站内近况摘要，可打开外部搜索查看更多。';
    const sources = result.sources.length > 0 ? result.sources : (local?.sources ?? []);
    const updatedAt = new Date().toISOString();
    if (result.summary || result.sources.length > 0) {
      saveCachedPlayerLookup(canonicalTeamName, playerName, {
        summary,
        sources,
        queryText: query,
        searchUrl,
        source: 'search-cache+tavily',
        updatedAt,
      });
    }
    return Response.json({
      playerName: local?.playerName ?? playerName,
      teamName: canonicalTeamName,
      summary,
      sources,
      searchUrl,
      queryText: query,
      hasSummary: Boolean(result.summary || local?.summary),
      dataSource: result.summary || result.sources.length > 0 ? 'search-live' : local ? 'local-db-fallback' : 'search-fallback',
      snapshotUpdatedAt: result.summary || result.sources.length > 0 ? updatedAt : local?.updatedAt ?? updatedAt,
    });
  } catch {
    if (local) {
      return Response.json({
        playerName: local.playerName,
        teamName: local.teamName,
        summary: local.summary,
        sources: local.sources,
        searchUrl,
        queryText: query,
        hasSummary: true,
        dataSource: 'local-db-fallback',
        snapshotUpdatedAt: local.updatedAt,
      });
    }

    return Response.json({
      playerName,
      teamName: canonicalTeamName,
      summary: '近况查询暂时不可用，可打开外部搜索查看最新信息。',
      sources: [],
      searchUrl,
      queryText: query,
      hasSummary: false,
      dataSource: 'search-fallback',
    });
  }
}
