export interface Team {
  name: string;
  nameCn: string;
  flag: string;
  confederation: string;
}

function normalizeTeamToken(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '');
}

export const TEAMS: Team[] = [
  { name: "Argentina", nameCn: "阿根廷", flag: "🇦🇷", confederation: "CONMEBOL" },
  { name: "Brazil", nameCn: "巴西", flag: "🇧🇷", confederation: "CONMEBOL" },
  { name: "France", nameCn: "法国", flag: "🇫🇷", confederation: "UEFA" },
  { name: "England", nameCn: "英格兰", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", confederation: "UEFA" },
  { name: "Spain", nameCn: "西班牙", flag: "🇪🇸", confederation: "UEFA" },
  { name: "Germany", nameCn: "德国", flag: "🇩🇪", confederation: "UEFA" },
  { name: "Portugal", nameCn: "葡萄牙", flag: "🇵🇹", confederation: "UEFA" },
  { name: "Netherlands", nameCn: "荷兰", flag: "🇳🇱", confederation: "UEFA" },
  { name: "Italy", nameCn: "意大利", flag: "🇮🇹", confederation: "UEFA" },
  { name: "Belgium", nameCn: "比利时", flag: "🇧🇪", confederation: "UEFA" },
  { name: "Croatia", nameCn: "克罗地亚", flag: "🇭🇷", confederation: "UEFA" },
  { name: "Denmark", nameCn: "丹麦", flag: "🇩🇰", confederation: "UEFA" },
  { name: "Switzerland", nameCn: "瑞士", flag: "🇨🇭", confederation: "UEFA" },
  { name: "Austria", nameCn: "奥地利", flag: "🇦🇹", confederation: "UEFA" },
  { name: "Serbia", nameCn: "塞尔维亚", flag: "🇷🇸", confederation: "UEFA" },
  { name: "Poland", nameCn: "波兰", flag: "🇵🇱", confederation: "UEFA" },
  { name: "Scotland", nameCn: "苏格兰", flag: "🏴󠁧󠁢󠁳󠁣󠁴󠁿", confederation: "UEFA" },
  { name: "Wales", nameCn: "威尔士", flag: "🏴󠁧󠁢󠁷󠁬󠁳󠁿", confederation: "UEFA" },
  { name: "Ukraine", nameCn: "乌克兰", flag: "🇺🇦", confederation: "UEFA" },
  { name: "Turkey", nameCn: "土耳其", flag: "🇹🇷", confederation: "UEFA" },
  { name: "Colombia", nameCn: "哥伦比亚", flag: "🇨🇴", confederation: "CONMEBOL" },
  { name: "Uruguay", nameCn: "乌拉圭", flag: "🇺🇾", confederation: "CONMEBOL" },
  { name: "Ecuador", nameCn: "厄瓜多尔", flag: "🇪🇨", confederation: "CONMEBOL" },
  { name: "Paraguay", nameCn: "巴拉圭", flag: "🇵🇾", confederation: "CONMEBOL" },
  { name: "Chile", nameCn: "智利", flag: "🇨🇱", confederation: "CONMEBOL" },
  { name: "Peru", nameCn: "秘鲁", flag: "🇵🇪", confederation: "CONMEBOL" },
  { name: "Bolivia", nameCn: "玻利维亚", flag: "🇧🇴", confederation: "CONMEBOL" },
  { name: "Venezuela", nameCn: "委内瑞拉", flag: "🇻🇪", confederation: "CONMEBOL" },
  { name: "USA", nameCn: "美国", flag: "🇺🇸", confederation: "CONCACAF" },
  { name: "Mexico", nameCn: "墨西哥", flag: "🇲🇽", confederation: "CONCACAF" },
  { name: "Canada", nameCn: "加拿大", flag: "🇨🇦", confederation: "CONCACAF" },
  { name: "Costa Rica", nameCn: "哥斯达黎加", flag: "🇨🇷", confederation: "CONCACAF" },
  { name: "Jamaica", nameCn: "牙买加", flag: "🇯🇲", confederation: "CONCACAF" },
  { name: "Japan", nameCn: "日本", flag: "🇯🇵", confederation: "AFC" },
  { name: "South Korea", nameCn: "韩国", flag: "🇰🇷", confederation: "AFC" },
  { name: "Australia", nameCn: "澳大利亚", flag: "🇦🇺", confederation: "AFC" },
  { name: "Saudi Arabia", nameCn: "沙特阿拉伯", flag: "🇸🇦", confederation: "AFC" },
  { name: "Iran", nameCn: "伊朗", flag: "🇮🇷", confederation: "AFC" },
  { name: "Qatar", nameCn: "卡塔尔", flag: "🇶🇦", confederation: "AFC" },
  { name: "Morocco", nameCn: "摩洛哥", flag: "🇲🇦", confederation: "CAF" },
  { name: "Senegal", nameCn: "塞内加尔", flag: "🇸🇳", confederation: "CAF" },
  { name: "Nigeria", nameCn: "尼日利亚", flag: "🇳🇬", confederation: "CAF" },
  { name: "Cameroon", nameCn: "喀麦隆", flag: "🇨🇲", confederation: "CAF" },
  { name: "Ghana", nameCn: "加纳", flag: "🇬🇭", confederation: "CAF" },
  { name: "Egypt", nameCn: "埃及", flag: "🇪🇬", confederation: "CAF" },
  { name: "Tunisia", nameCn: "突尼斯", flag: "🇹🇳", confederation: "CAF" },
  { name: "Algeria", nameCn: "阿尔及利亚", flag: "🇩🇿", confederation: "CAF" },
  { name: "New Zealand", nameCn: "新西兰", flag: "🇳🇿", confederation: "OFC" },
];

export const TEAM_MAP = new Map(TEAMS.map(t => [t.name, t]));
export const TEAM_ALIAS_MAP = new Map<string, Team>();

for (const team of TEAMS) {
  TEAM_ALIAS_MAP.set(normalizeTeamToken(team.name), team);
  TEAM_ALIAS_MAP.set(normalizeTeamToken(team.nameCn), team);
}

export function resolveTeamName(input: string): string | null {
  const normalized = normalizeTeamToken(input);
  if (!normalized) return null;
  return TEAM_ALIAS_MAP.get(normalized)?.name ?? null;
}
