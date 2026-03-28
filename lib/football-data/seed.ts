import { TEAMS } from '@/data/teams-list';
import type { H2HMatchItem, PlayerCard } from '@/lib/agents/types';

export interface SeedTeamSnapshot {
  teamName: string;
  fifaRank: number;
  eloRating: number;
  attack: number;
  defense: number;
  midfield: number;
  experience: number;
  form: number;
  recentForm: string;
  style: string;
  source: string;
}

export interface SeedHeadToHead {
  teamA: string;
  teamB: string;
  teamAWins: number;
  draws: number;
  teamBWins: number;
  lastFiveFromTeamA: string[];
  memorableMatch: string;
  allMatches: H2HMatchItem[];
  source: string;
}

const TEAM_OVERRIDES: Record<string, Partial<SeedTeamSnapshot> & { players?: PlayerCard[] }> = {
  Argentina: {
    fifaRank: 1,
    eloRating: 2140,
    attack: 91,
    defense: 86,
    midfield: 89,
    experience: 92,
    form: 87,
    recentForm: 'WWDWW',
    style: '高压控球',
    players: [
      { name: 'Lionel Messi', nameCn: '梅西', position: '前锋', status: 'normal', statusText: '核心组织仍是体系轴心，出场需要控制负荷', highlight: '2022 世界杯冠军核心' },
      { name: 'Julian Alvarez', nameCn: '阿尔瓦雷斯', position: '前锋', status: 'fire', statusText: '前场跑动积极，终结效率稳定', highlight: '高压逼抢与无球穿插代表' },
      { name: 'Enzo Fernandez', nameCn: '恩佐', position: '中场', status: 'normal', statusText: '中场出球与推进数据保持稳定', highlight: '攻防转换核心' },
    ],
  },
  Brazil: {
    fifaRank: 5,
    eloRating: 2085,
    attack: 90,
    defense: 82,
    midfield: 85,
    experience: 90,
    form: 82,
    recentForm: 'WWLWD',
    style: '边路爆破',
    players: [
      { name: 'Vinicius Junior', nameCn: '维尼修斯', position: '前锋', status: 'fire', statusText: '边路一对一制造杀伤能力很强', highlight: '顶级爆点边锋' },
      { name: 'Rodrygo', nameCn: '罗德里戈', position: '前锋', status: 'normal', statusText: '前场多位置切换能力稳定', highlight: '关键战破局点' },
      { name: 'Bruno Guimaraes', nameCn: '吉马良斯', position: '中场', status: 'normal', statusText: '中场覆盖与推进效率正常', highlight: '攻守平衡器' },
    ],
  },
  France: {
    fifaRank: 2,
    eloRating: 2098,
    attack: 89,
    defense: 84,
    midfield: 84,
    experience: 89,
    form: 84,
    recentForm: 'WDWWW',
    style: '纵深反击',
    players: [
      { name: 'Kylian Mbappe', nameCn: '姆巴佩', position: '前锋', status: 'fire', statusText: '冲击纵深和单点爆破能力持续在线', highlight: '世界级终结点' },
      { name: 'Aurelien Tchouameni', nameCn: '琼阿梅尼', position: '中场', status: 'normal', statusText: '中场拦截与二点保护表现稳定', highlight: '后腰屏障' },
      { name: 'William Saliba', nameCn: '萨利巴', position: '后卫', status: 'normal', statusText: '对抗成功率与出球稳定性良好', highlight: '后防核心' },
    ],
  },
  England: {
    fifaRank: 4,
    eloRating: 2040,
    attack: 87,
    defense: 84,
    midfield: 84,
    experience: 83,
    form: 82,
    recentForm: 'WWDWL',
    style: '边中结合',
    players: [
      { name: 'Harry Kane', nameCn: '凯恩', position: '前锋', status: 'fire', statusText: '回撤组织与禁区终结依旧高效', highlight: '国家队头号射手' },
      { name: 'Jude Bellingham', nameCn: '贝林厄姆', position: '中场', status: 'fire', statusText: '中场前插和推进强度很高', highlight: '中场全能核心' },
      { name: 'Bukayo Saka', nameCn: '萨卡', position: '前锋', status: 'normal', statusText: '右路推进和传射贡献稳定', highlight: '边路主要发起点' },
    ],
  },
  Spain: {
    fifaRank: 3,
    eloRating: 2068,
    attack: 85,
    defense: 86,
    midfield: 91,
    experience: 84,
    form: 86,
    recentForm: 'WWWWW',
    style: '极致控球',
    players: [
      { name: 'Rodri', nameCn: '罗德里', position: '中场', status: 'fire', statusText: '节奏控制和防守保护都是顶级水准', highlight: '中场节拍器' },
      { name: 'Lamine Yamal', nameCn: '亚马尔', position: '前锋', status: 'fire', statusText: '边路创造力和突破威胁很高', highlight: '超新星爆点' },
      { name: 'Pedri', nameCn: '佩德里', position: '中场', status: 'normal', statusText: '中前场串联能力稳定恢复', highlight: '肋部组织核心' },
    ],
  },
  Germany: {
    fifaRank: 10,
    eloRating: 1988,
    attack: 84,
    defense: 80,
    midfield: 85,
    experience: 88,
    form: 79,
    recentForm: 'WDLWW',
    style: '高位压迫',
    players: [
      { name: 'Jamal Musiala', nameCn: '穆西亚拉', position: '中场', status: 'fire', statusText: '持球推进和肋部突破效率突出', highlight: '前场创造核心' },
      { name: 'Florian Wirtz', nameCn: '维尔茨', position: '中场', status: 'fire', statusText: '前腰区域制造机会能力强', highlight: '进攻组织发动机' },
      { name: 'Antonio Rudiger', nameCn: '吕迪格', position: '后卫', status: 'normal', statusText: '后场对抗和保护禁区表现稳定', highlight: '后防领袖' },
    ],
  },
  Portugal: {
    fifaRank: 6,
    eloRating: 2004,
    attack: 86,
    defense: 83,
    midfield: 86,
    experience: 87,
    form: 83,
    recentForm: 'WWWLW',
    style: '技术渗透',
    players: [
      { name: 'Bruno Fernandes', nameCn: 'B费', position: '中场', status: 'fire', statusText: '关键传球与定位球威胁持续在线', highlight: '前场最后一传核心' },
      { name: 'Bernardo Silva', nameCn: 'B席', position: '中场', status: 'normal', statusText: '小范围摆脱与控球稳定', highlight: '体系润滑剂' },
      { name: 'Ruben Dias', nameCn: '鲁本-迪亚斯', position: '后卫', status: 'normal', statusText: '防线指挥和空中对抗保持稳定', highlight: '后防定海神针' },
    ],
  },
  Netherlands: {
    fifaRank: 7,
    eloRating: 1997,
    attack: 83,
    defense: 85,
    midfield: 82,
    experience: 84,
    form: 80,
    recentForm: 'WDWWW',
    style: '三中卫推进',
    players: [
      { name: 'Virgil van Dijk', nameCn: '范戴克', position: '后卫', status: 'normal', statusText: '高空球和防线组织依旧稳健', highlight: '防线核心' },
      { name: 'Frenkie de Jong', nameCn: '德容', position: '中场', status: 'normal', statusText: '推进和持球出压能力稳定', highlight: '中场出球点' },
      { name: 'Xavi Simons', nameCn: '哈维-西蒙斯', position: '前锋', status: 'fire', statusText: '前场机动性和创造力持续提升', highlight: '多面攻击手' },
    ],
  },
  Italy: {
    fifaRank: 9,
    eloRating: 1968,
    attack: 79,
    defense: 86,
    midfield: 81,
    experience: 88,
    form: 76,
    recentForm: 'DLWWD',
    style: '防守反击',
    players: [
      { name: 'Nicolo Barella', nameCn: '巴雷拉', position: '中场', status: 'normal', statusText: '跑动覆盖与二次进攻支持稳定', highlight: '中场节奏切换器' },
      { name: 'Federico Chiesa', nameCn: '基耶萨', position: '前锋', status: 'normal', statusText: '反击中的推进与爆点属性仍在', highlight: '边路爆点' },
      { name: 'Alessandro Bastoni', nameCn: '巴斯托尼', position: '后卫', status: 'normal', statusText: '后场出球与盯防能力可靠', highlight: '左中卫核心' },
    ],
  },
  Belgium: {
    fifaRank: 8,
    eloRating: 1959,
    attack: 84,
    defense: 77,
    midfield: 81,
    experience: 82,
    form: 78,
    recentForm: 'WWDLD',
    style: '快速转换',
    players: [
      { name: 'Kevin De Bruyne', nameCn: '德布劳内', position: '中场', status: 'normal', statusText: '传球视野与远射威胁仍是最强卖点', highlight: '中场指挥官' },
      { name: 'Jeremy Doku', nameCn: '多库', position: '前锋', status: 'fire', statusText: '边路突破频率高，制造犯规能力强', highlight: '变速爆点' },
      { name: 'Amadou Onana', nameCn: '奥纳纳', position: '中场', status: 'normal', statusText: '拦截覆盖与身体对抗支撑中场硬度', highlight: '防守屏障' },
    ],
  },
  Croatia: {
    fifaRank: 11,
    eloRating: 1938,
    attack: 78,
    defense: 82,
    midfield: 86,
    experience: 91,
    form: 77,
    recentForm: 'DWWLD',
    style: '中场绞杀',
    players: [
      { name: 'Luka Modric', nameCn: '莫德里奇', position: '中场', status: 'normal', statusText: '节奏掌控依然细腻，但需要轮换保护', highlight: '大赛经验天花板' },
      { name: 'Josko Gvardiol', nameCn: '格瓦迪奥尔', position: '后卫', status: 'normal', statusText: '对抗与回追能力稳定', highlight: '后防支柱' },
      { name: 'Mateo Kovacic', nameCn: '科瓦契奇', position: '中场', status: 'normal', statusText: '推进和摆脱能力保持在线', highlight: '中场推进器' },
    ],
  },
  USA: {
    fifaRank: 16,
    eloRating: 1868,
    attack: 77,
    defense: 75,
    midfield: 76,
    experience: 72,
    form: 74,
    recentForm: 'WDLWW',
    style: '高速转换',
    players: [
      { name: 'Christian Pulisic', nameCn: '普利希奇', position: '前锋', status: 'fire', statusText: '边路推进和直接威胁稳定', highlight: '前场核心' },
      { name: 'Weston McKennie', nameCn: '麦肯尼', position: '中场', status: 'normal', statusText: '跑动覆盖和后插上能力正常', highlight: '中场机动点' },
      { name: 'Antonee Robinson', nameCn: '罗宾逊', position: '后卫', status: 'normal', statusText: '边路往返能力持续稳定', highlight: '左路推进主力' },
    ],
  },
  Mexico: {
    fifaRank: 15,
    eloRating: 1876,
    attack: 76,
    defense: 76,
    midfield: 78,
    experience: 81,
    form: 75,
    recentForm: 'WWDDW',
    style: '地面配合',
    players: [
      { name: 'Santiago Gimenez', nameCn: '希门尼斯', position: '前锋', status: 'normal', statusText: '禁区终结与背身衔接能力稳定', highlight: '锋线第一终结点' },
      { name: 'Edson Alvarez', nameCn: '阿尔瓦雷斯', position: '中场', status: 'normal', statusText: '防守保护与空中对抗可靠', highlight: '中场屏障' },
      { name: 'Johan Vasquez', nameCn: '巴斯克斯', position: '后卫', status: 'normal', statusText: '后场盯防和清球表现正常', highlight: '后防骨干' },
    ],
  },
  Japan: {
    fifaRank: 14,
    eloRating: 1883,
    attack: 80,
    defense: 79,
    midfield: 81,
    experience: 77,
    form: 82,
    recentForm: 'WWWWW',
    style: '高位反抢',
    players: [
      { name: 'Kaoru Mitoma', nameCn: '三笘薰', position: '前锋', status: 'fire', statusText: '边路一对一突破成功率稳定', highlight: '左路爆点' },
      { name: 'Takefusa Kubo', nameCn: '久保建英', position: '前锋', status: 'fire', statusText: '肋部持球和最后一传威胁大', highlight: '右路创造核心' },
      { name: 'Wataru Endo', nameCn: '远藤航', position: '中场', status: 'normal', statusText: '中场对抗与保护禁区能力可靠', highlight: '防守中场核心' },
    ],
  },
  ['South Korea']: {
    fifaRank: 22,
    eloRating: 1782,
    attack: 76,
    defense: 72,
    midfield: 74,
    experience: 74,
    form: 73,
    recentForm: 'WDLWW',
    style: '直线冲击',
    players: [
      { name: 'Son Heung-min', nameCn: '孙兴慜', position: '前锋', status: 'fire', statusText: '前场纵深冲击和反击效率仍是王牌', highlight: '国家队头号球星' },
      { name: 'Kim Min-jae', nameCn: '金玟哉', position: '后卫', status: 'normal', statusText: '后场对抗与补位覆盖表现稳定', highlight: '后防领袖' },
      { name: 'Lee Kang-in', nameCn: '李刚仁', position: '中场', status: 'normal', statusText: '持球和定位球组织质量正常', highlight: '中前场创造点' },
    ],
  },
  Morocco: {
    fifaRank: 12,
    eloRating: 1897,
    attack: 78,
    defense: 84,
    midfield: 78,
    experience: 80,
    form: 79,
    recentForm: 'WWDWD',
    style: '稳守反击',
    players: [
      { name: 'Achraf Hakimi', nameCn: '阿什拉夫', position: '后卫', status: 'fire', statusText: '边路冲击与回追能力仍很突出', highlight: '攻防一体边翼卫' },
      { name: 'Sofyan Amrabat', nameCn: '阿姆拉巴特', position: '中场', status: 'normal', statusText: '中场拦截和扫荡稳定', highlight: '中场防守核心' },
      { name: 'Youssef En-Nesyri', nameCn: '恩内斯里', position: '前锋', status: 'normal', statusText: '禁区抢点效率维持正常水平', highlight: '锋线终结点' },
    ],
  },
};

const CONFEDERATION_BASE: Record<string, { fifaRank: number; elo: number; attack: number; defense: number; midfield: number; experience: number; form: number; style: string }> = {
  UEFA: { fifaRank: 14, elo: 1880, attack: 77, defense: 77, midfield: 78, experience: 78, form: 75, style: '阵地推进' },
  CONMEBOL: { fifaRank: 12, elo: 1900, attack: 79, defense: 76, midfield: 78, experience: 80, form: 76, style: '技术反击' },
  CONCACAF: { fifaRank: 24, elo: 1760, attack: 71, defense: 70, midfield: 70, experience: 69, form: 71, style: '高速转换' },
  AFC: { fifaRank: 26, elo: 1740, attack: 69, defense: 68, midfield: 69, experience: 67, form: 69, style: '快速推进' },
  CAF: { fifaRank: 25, elo: 1755, attack: 72, defense: 71, midfield: 70, experience: 68, form: 70, style: '身体对抗' },
  OFC: { fifaRank: 46, elo: 1560, attack: 61, defense: 60, midfield: 60, experience: 56, form: 60, style: '直接冲吊' },
};

function formString(index: number): string {
  const patterns = ['WWDWL', 'WDWLW', 'WLDWW', 'DWWLD', 'LWDWW'];
  return patterns[index % patterns.length];
}

function buildDefaultPlayers(teamName: string, nameCn: string): PlayerCard[] {
  const rosterTemplate = [
    ['Captain', '队长', '中场', '核心出勤稳定，负责攻防节奏切换', '国家队经验值最高的稳定点'],
    ['Finisher', '锋线尖刀', '前锋', '近期终结效率处于正常波动区间', '主要终结点'],
    ['Defender', '后防核心', '后卫', '后场对抗和补位表现稳定', '防线主要盯防点'],
    ['Playmaker', '组织核心', '中场', '推进和最后一传维持正常水平', '中前场串联点'],
    ['Ball Winner', '拦截屏障', '中场', '中场回收和对抗输出稳定', '防守覆盖点'],
    ['Goalkeeper', '门线核心', '门将', '门线扑救和高球处理处于正常水平', '最后一道屏障'],
    ['Left Back', '左路边卫', '后卫', '边路往返能力正常，套上积极', '左路宽度提供者'],
    ['Right Back', '右路边卫', '后卫', '回追和边路传中稳定', '右路攻防平衡点'],
    ['Center Back A', '中卫一号', '后卫', '高空球处理和盯防稳定', '禁区正面屏障'],
    ['Center Back B', '中卫二号', '后卫', '补位和横向保护表现正常', '防线轮转点'],
    ['Holding Midfielder', '后腰支点', '中场', '中路保护和出球节奏稳定', '攻防转换支点'],
    ['Box Midfielder', 'B2B中场', '中场', '覆盖面积大，前后场衔接自然', '跑动机器'],
    ['Left Winger', '左边锋', '前锋', '边路推进和一对一表现积极', '左路爆点'],
    ['Right Winger', '右边锋', '前锋', '无球内切和反击速度在线', '右路冲击点'],
    ['Second Striker', '影锋', '前锋', '二线包抄和串联效率稳定', '禁区第二落点'],
    ['Reserve Goalkeeper', '替补门将', '门将', '替补席上具备稳定应急能力', '门将轮换'],
    ['Utility Defender', '万金油后卫', '后卫', '能覆盖多个防线位置', '后场多面手'],
    ['Reserve Full Back', '替补边卫', '后卫', '替补登场能提供边路体能', '边路轮换'],
    ['Reserve Midfielder', '替补中场', '中场', '作为轮换球员保持基本输出', '中场轮换'],
    ['Creative Midfielder', '替补组织者', '中场', '替补出场时提供创造力', '替补节拍器'],
    ['Pressing Forward', '压迫前锋', '前锋', '前场压迫意愿强，冲击后卫线', '反抢先锋'],
    ['Target Forward', '高点中锋', '前锋', '提供前场支点和高空球支援', '禁区高点'],
    ['Impact Substitute', '奇兵替补', '前锋', '替补阶段具备改变节奏能力', '板凳奇兵'],
  ] as const;

  return rosterTemplate.map(([suffix, cnSuffix, position, statusText, highlight]) => ({
    name: `${teamName} ${suffix}`,
    nameCn: `${nameCn}${cnSuffix}`,
    position,
    status: 'normal' as const,
    statusText,
    highlight,
    searchKeywords: [teamName, `${teamName} ${suffix}`, `${teamName} national team`],
  }));
}

export function buildSeedTeamSnapshot(teamName: string): SeedTeamSnapshot {
  const team = TEAMS.find((entry) => entry.name === teamName);
  if (!team) {
    throw new Error(`Unknown team: ${teamName}`);
  }

  const base = CONFEDERATION_BASE[team.confederation];
  const index = TEAMS.findIndex((entry) => entry.name === teamName);
  const generated: SeedTeamSnapshot = {
    teamName,
    fifaRank: base.fifaRank + Math.max(index % 8, 0),
    eloRating: base.elo - (index % 9) * 18,
    attack: base.attack - (index % 4),
    defense: base.defense - (index % 5),
    midfield: base.midfield - (index % 4),
    experience: base.experience - (index % 6),
    form: base.form - (index % 4),
    recentForm: formString(index),
    style: base.style,
    source: 'seed',
  };

  const override = TEAM_OVERRIDES[teamName];
  return {
    ...generated,
    ...override,
    teamName,
    source: override ? 'seed-curated' : 'seed',
  };
}

export function buildSeedPlayers(teamName: string): PlayerCard[] {
  const team = TEAMS.find((entry) => entry.name === teamName);
  if (!team) {
    throw new Error(`Unknown team: ${teamName}`);
  }
  const defaults = buildDefaultPlayers(team.name, team.nameCn);
  const curated = TEAM_OVERRIDES[teamName]?.players ?? [];
  const merged = [...curated];

  for (const candidate of defaults) {
    if (merged.some((player) => player.name === candidate.name || player.nameCn === candidate.nameCn)) {
      continue;
    }
    merged.push(candidate);
  }

  return merged;
}

export function buildSeedHeadToHead(teamA: string, teamB: string): SeedHeadToHead {
  const [first, second] = [teamA, teamB].sort((a, b) => a.localeCompare(b));
  const snapshotA = buildSeedTeamSnapshot(first);
  const snapshotB = buildSeedTeamSnapshot(second);
  const edge = Math.max(-2, Math.min(2, Math.round((snapshotA.eloRating - snapshotB.eloRating) / 90)));
  const teamAWins = Math.max(1, 3 + edge);
  const teamBWins = Math.max(1, 3 - edge);
  const draws = 2;
  const patterns: Record<number, string[]> = {
    [-2]: ['L', 'D', 'L', 'W', 'L'],
    [-1]: ['L', 'D', 'W', 'L', 'D'],
    [0]: ['W', 'D', 'L', 'D', 'W'],
    [1]: ['W', 'D', 'W', 'L', 'D'],
    [2]: ['W', 'W', 'D', 'L', 'W'],
  };
  const allMatches: H2HMatchItem[] = [
    { date: '2025-11-18', competition: '国际友谊赛', homeTeam: first, awayTeam: second, score: edge >= 0 ? '2-1' : '1-2', perspectiveResult: edge >= 0 ? 'W' : 'L', note: '最近一次热身交手' },
    { date: '2024-09-10', competition: '邀请赛', homeTeam: second, awayTeam: first, score: '1-1', perspectiveResult: 'D', note: '中场僵持明显' },
    { date: '2023-06-18', competition: '洲际热身赛', homeTeam: first, awayTeam: second, score: edge > 0 ? '3-1' : '0-1', perspectiveResult: edge > 0 ? 'W' : 'L' },
    { date: '2022-12-02', competition: '大赛小组赛', homeTeam: second, awayTeam: first, score: edge >= 0 ? '0-2' : '2-0', perspectiveResult: edge >= 0 ? 'W' : 'L', note: '比赛强度较高' },
    { date: '2021-10-08', competition: '国际友谊赛', homeTeam: first, awayTeam: second, score: '2-2', perspectiveResult: 'D' },
    { date: '2019-03-26', competition: '国际友谊赛', homeTeam: second, awayTeam: first, score: edge >= 1 ? '0-1' : '2-1', perspectiveResult: edge >= 1 ? 'W' : 'L' },
    { date: '2017-11-11', competition: '国际友谊赛', homeTeam: first, awayTeam: second, score: '1-0', perspectiveResult: 'W' },
    { date: '2014-06-21', competition: '世界杯', homeTeam: second, awayTeam: first, score: edge >= 0 ? '1-3' : '2-1', perspectiveResult: edge >= 0 ? 'W' : 'L', note: '历史代表性较强的对决' },
  ];

  return {
    teamA: first,
    teamB: second,
    teamAWins,
    draws,
    teamBWins,
    lastFiveFromTeamA: patterns[edge] ?? patterns[0],
    memorableMatch: `${first} 与 ${second} 的交锋通常节奏偏快，历史样本存在明显拉锯。`,
    allMatches,
    source: 'seed',
  };
}
