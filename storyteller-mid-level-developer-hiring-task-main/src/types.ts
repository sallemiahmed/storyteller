/**
 * Type definitions for the Storyteller Match Events Generator
 */

// ============================================
// INPUT TYPES (Match Events Data)
// ============================================

export interface MatchInfo {
  id: string;
  description: string;
  date: string;
  localDate: string;
  localTime: string;
  contestant: Contestant[];
  venue: Venue;
  competition: Competition;
}

export interface Contestant {
  id: string;
  name: string;
  shortName: string;
  officialName: string;
  code: string;
  position: 'home' | 'away';
}

export interface Venue {
  longName: string;
  shortName: string;
}

export interface Competition {
  name: string;
  knownName: string;
}

export interface MatchEvent {
  id: string;
  comment: string;
  timestamp: string;
  minute: string;
  period: string;
  second: string;
  time: string;
  type: EventType;
  playerRef1?: string;
  playerRef2?: string;
  teamRef1?: string;
  teamRef2?: string;
}

export type EventType =
  | 'goal'
  | 'penalty goal'
  | 'penalty won'
  | 'penalty lost'
  | 'yellow card'
  | 'red card'
  | 'substitution'
  | 'corner'
  | 'free kick won'
  | 'free kick lost'
  | 'offside'
  | 'attempt saved'
  | 'attempt blocked'
  | 'miss'
  | 'post'
  | 'start'
  | 'end 1'
  | 'end 2'
  | 'end 14'
  | 'start delay'
  | 'end delay'
  | 'added time'
  | 'lineup';

export interface MatchData {
  matchInfo: MatchInfo;
  messages: {
    language: string;
    message: MatchEvent[];
  }[];
}

// ============================================
// OUTPUT TYPES (Story Pack)
// ============================================

export interface StoryPack {
  pack_id: string;
  story_id?: string;
  title: string;
  source: string;
  created_at: string;
  metrics?: StoryMetrics;
  pages: StoryPage[];
}

export interface StoryMetrics {
  total_goals: number;
  final_score: {
    home: number;
    away: number;
  };
  total_pages: number;
  yellow_cards: number;
  red_cards: number;
}

export type StoryPage = CoverPage | HighlightPage | InfoPage;

export interface CoverPage {
  type: 'cover';
  headline: string;
  subheadline?: string;
  image: string;
}

export interface HighlightPage {
  type: 'highlight';
  minute: number;
  headline: string;
  caption: string;
  image?: string;
  explanation?: string;
}

export interface InfoPage {
  type: 'info';
  headline: string;
  body?: string;
}

// ============================================
// INTERNAL TYPES (Processing)
// ============================================

export interface ProcessedEvent {
  type: EventType;
  minute: number;
  period: number;
  comment: string;
  playerName?: string;
  assistName?: string;
  teamName?: string;
  importance: number; // 1-10 scale for prioritization
}

export interface MatchStats {
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  totalShots: number;
  shotsOnTarget: number;
  corners: number;
  fouls: number;
  offsides: number;
  yellowCards: YellowCardEvent[];
  redCards: RedCardEvent[];
}

export interface YellowCardEvent {
  minute: number;
  playerName: string;
  teamName: string;
}

export interface RedCardEvent {
  minute: number;
  playerName: string;
  teamName: string;
}

export interface GoalEvent {
  minute: number;
  scorer: string;
  assist?: string;
  teamName: string;
  homeScore: number;
  awayScore: number;
  isPenalty: boolean;
  comment: string;
}
