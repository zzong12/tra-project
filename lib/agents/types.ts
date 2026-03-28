export interface PlayerCard {
  name: string;
  nameCn: string;
  position: string;
  status: 'fire' | 'normal' | 'injured' | 'doubt';
  statusText: string;
  highlight: string;
  searchKeywords?: string[];
  source?: string;
  isReliable?: boolean;
  snapshotUpdatedAt?: string;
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
  allPlayers?: PlayerCard[];
  recentForm: string;
  style: string;
  source?: string;
  isReliable?: boolean;
  snapshotUpdatedAt?: string;
  verifiedPlayerCount?: number;
  totalPlayerCount?: number;
  squadCompleteness?: 'full' | 'partial' | 'fallback-filled';
}

export interface H2HMatchItem {
  date: string;
  competition: string;
  homeTeam: string;
  awayTeam: string;
  score: string;
  perspectiveResult: 'W' | 'D' | 'L';
  note?: string;
}

export interface H2HRecord {
  totalMatches: number;
  homeWins: number;
  draws: number;
  awayWins: number;
  lastFiveResults: string[];
  memorableMatch: string;
  allMatches?: H2HMatchItem[];
  source?: string;
  isReliable?: boolean;
  snapshotUpdatedAt?: string;
  isComplete?: boolean;
}

export interface AgentAData {
  homeTeam: TeamProfile;
  awayTeam: TeamProfile;
  h2h: H2HRecord;
  verdict: string;
  availabilityNote?: string;
  hasReliableData?: boolean;
}

export interface AgentBData {
  headline: string;
  summary: string;
  reasoningSteps: string[];
  conclusion: string;
  suspicionLevel: 1 | 2 | 3 | 4 | 5;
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
