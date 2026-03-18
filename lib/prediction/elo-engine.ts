export interface MatchInput {
  homeTeam: string;
  awayTeam: string;
  homeElo: number;
  awayElo: number;
  homeFifaRank: number;
  awayFifaRank: number;
  h2hHomeWins: number;
  h2hDraws: number;
  h2hAwayWins: number;
  isNeutral: boolean;
}

export interface PredictionResult {
  homeWin: number;
  draw: number;
  awayWin: number;
  confidence: number;
  homeTeam: string;
  awayTeam: string;
  predictedWinner: string;
  margin: string;
}

const HOME_ADVANTAGE = 65;
const DRAW_KAPPA = 1.15;

function bradleyTerry(
  eloA: number,
  eloB: number,
  homeAdvantage: number
): { homeWin: number; draw: number; awayWin: number } {
  const delta = (eloA - eloB + homeAdvantage) / 400;
  const expDelta = Math.exp(delta);
  const expNegDelta = Math.exp(-delta);
  const denom = expDelta + expNegDelta + DRAW_KAPPA;
  return {
    homeWin: expDelta / denom,
    draw: DRAW_KAPPA / denom,
    awayWin: expNegDelta / denom,
  };
}

function rankFactor(rankA: number, rankB: number): number {
  const diff = rankB - rankA;
  return 1 / (1 + Math.pow(10, -diff / 30));
}

function h2hFactor(
  homeWins: number,
  draws: number,
  awayWins: number
): { homeWin: number; draw: number; awayWin: number } {
  const total = homeWins + draws + awayWins;
  if (total === 0) return { homeWin: 1 / 3, draw: 1 / 3, awayWin: 1 / 3 };
  return {
    homeWin: homeWins / total,
    draw: draws / total,
    awayWin: awayWins / total,
  };
}

export function predict(input: MatchInput): PredictionResult {
  const homeAdv = input.isNeutral ? 0 : HOME_ADVANTAGE;

  const bt = bradleyTerry(input.homeElo, input.awayElo, homeAdv);
  const rf = rankFactor(input.homeFifaRank, input.awayFifaRank);
  const h2h = h2hFactor(input.h2hHomeWins, input.h2hDraws, input.h2hAwayWins);

  const W_BT = 0.45;
  const W_RANK = 0.20;
  const W_H2H = 0.20;
  const W_HOME = 0.15;

  const homeBonus = input.isNeutral ? 0 : 0.06;

  let homeWin = W_BT * bt.homeWin
    + W_RANK * rf
    + W_H2H * h2h.homeWin
    + W_HOME * (0.5 + homeBonus);

  let draw = W_BT * bt.draw
    + W_RANK * 0.25
    + W_H2H * h2h.draw
    + W_HOME * 0.25;

  let awayWin = W_BT * bt.awayWin
    + W_RANK * (1 - rf)
    + W_H2H * h2h.awayWin
    + W_HOME * (0.5 - homeBonus);

  const total = homeWin + draw + awayWin;
  homeWin /= total;
  draw /= total;
  awayWin /= total;

  const confidence = Math.abs(homeWin - awayWin) * 5;
  const clampedConfidence = Math.min(Math.max(confidence, 1), 5);

  const predictedWinner = homeWin > awayWin ? input.homeTeam : input.awayTeam;
  const winnerProb = Math.max(homeWin, awayWin);

  let margin: string;
  if (winnerProb > 0.55) margin = "较大优势";
  else if (winnerProb > 0.45) margin = "微弱优势";
  else margin = "势均力敌";

  return {
    homeWin: Math.round(homeWin * 1000) / 10,
    draw: Math.round(draw * 1000) / 10,
    awayWin: Math.round(awayWin * 1000) / 10,
    confidence: Math.round(clampedConfidence * 10) / 10,
    homeTeam: input.homeTeam,
    awayTeam: input.awayTeam,
    predictedWinner,
    margin,
  };
}
