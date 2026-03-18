export interface PlayerCard {
  name: string;
  nameCn: string;
  position: string;
  status: 'fire' | 'normal' | 'injured' | 'doubt';
  statusText: string;
  highlight: string;
}

export interface TeamProfile {
  fifaRank: number;
  eloRating: number;
  dimensions: {
    attack: number;
    defense: number;
    midfield: number;
    experience: number;
    form: number;
  };
  keyPlayers: PlayerCard[];
  recentForm: string;
  style: string;
}

export interface H2HRecord {
  totalMatches: number;
  homeWins: number;
  draws: number;
  awayWins: number;
  lastFiveResults: string[];
  memorableMatch: string;
}

export interface AgentAData {
  homeTeam: TeamProfile;
  awayTeam: TeamProfile;
  h2h: H2HRecord;
  verdict: string;
}

export interface ConspiracyItem {
  id: number;
  title: string;
  content: string;
  suspicionLevel: 1 | 2 | 3 | 4 | 5;
  emoji: string;
  tag: string;
}

export interface AgentBData {
  conspiracies: ConspiracyItem[];
  mysticFactors: { label: string; emoji: string; favorTeam: 'home' | 'away' | 'neutral' }[];
  cliffhanger: string;
  dramaticVerdict: string;
}

export interface RoastSection {
  title: string;
  content: string;
  type: 'roast' | 'hype' | 'analysis' | 'verdict';
  targetTeam?: 'home' | 'away';
}

export interface AgentCData {
  headline: string;
  sections: RoastSection[];
  goldenQuotes: string[];
  selfRoast: string;
}
