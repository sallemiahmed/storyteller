/**
 * Story Generator - Core Logic
 *
 * Transforms raw match events into an engaging story format.
 * Key design decisions:
 * - Goals are the hero moments - always included
 * - Cards add narrative tension
 * - Stats provide context
 * - Chronological order builds the story arc
 */

import {
  MatchData,
  MatchEvent,
  StoryPack,
  StoryPage,
  CoverPage,
  HighlightPage,
  InfoPage,
  GoalEvent,
  YellowCardEvent,
  MatchStats,
  ProcessedEvent,
} from './types';

// Available match images for highlights
const AVAILABLE_IMAGES = [
  'assets/21521989.jpg',
  'assets/21521990.jpg',
  'assets/21522003.jpg',
  'assets/21522014.jpg',
  'assets/21522057.jpg',
  'assets/21522058.jpg',
  'assets/21522071.jpg',
  'assets/21522140.jpg',
  'assets/21522328.jpg',
  'assets/21522345.jpg',
  'assets/21522412.jpg',
  'assets/21522413.jpg',
  'assets/21522414.jpg',
  'assets/21522436.jpg',
  'assets/21522449.jpg',
  'assets/21522450.jpg',
];

export class StoryGenerator {
  private matchData: MatchData;
  private homeTeam: string;
  private awayTeam: string;
  private homeTeamId: string;
  private awayTeamId: string;
  private images: string[];

  constructor(matchData: MatchData) {
    this.matchData = matchData;

    // Extract team info
    const contestants = matchData.matchInfo.contestant;
    const home = contestants.find(c => c.position === 'home')!;
    const away = contestants.find(c => c.position === 'away')!;

    this.homeTeam = home.name;
    this.awayTeam = away.name;
    this.homeTeamId = home.id;
    this.awayTeamId = away.id;

    // Use custom images if provided, otherwise use default
    this.images = (matchData as any).images?.length > 0
      ? (matchData as any).images
      : AVAILABLE_IMAGES;
  }

  /**
   * Main entry point - generates the complete story pack
   */
  public generate(): StoryPack {
    const events = this.getEvents();
    const goals = this.extractGoals(events);
    const yellowCards = this.extractYellowCards(events);
    const stats = this.calculateStats(events, goals, yellowCards);

    // Build pages in narrative order
    const pages: StoryPage[] = [];

    // 1. Cover page - sets the scene
    pages.push(this.createCoverPage(stats));

    // 2. Goal highlights - chronological order to build the story
    const goalPages = this.createGoalPages(goals);
    pages.push(...goalPages);

    // 3. Match stats - provides context
    pages.push(this.createStatsPage(stats));

    // 4. Disciplinary summary - if any cards were shown
    if (yellowCards.length > 0) {
      pages.push(this.createDisciplinaryPage(yellowCards));
    }

    return {
      pack_id: this.matchData.matchInfo.id,
      story_id: this.matchData.matchInfo.id,
      title: `${this.homeTeam} vs ${this.awayTeam} - Match Highlights`,
      source: 'Storyteller Match Events Generator',
      created_at: new Date().toISOString(),
      metrics: {
        total_goals: goals.length,
        final_score: {
          home: stats.homeScore,
          away: stats.awayScore,
        },
        total_pages: pages.length,
        yellow_cards: yellowCards.length,
        red_cards: 0,
      },
      pages,
    };
  }

  /**
   * Get all events sorted by time (chronological)
   */
  private getEvents(): MatchEvent[] {
    const messages = this.matchData.messages[0]?.message || [];

    // Sort chronologically (earliest first)
    return [...messages].sort((a, b) => {
      const minuteA = parseInt(a.minute) || 0;
      const minuteB = parseInt(b.minute) || 0;
      if (minuteA !== minuteB) return minuteA - minuteB;

      const secondA = parseInt(a.second) || 0;
      const secondB = parseInt(b.second) || 0;
      return secondA - secondB;
    });
  }

  /**
   * Extract goal events with full details
   */
  private extractGoals(events: MatchEvent[]): GoalEvent[] {
    const goalTypes = ['goal', 'penalty goal'];
    const goals: GoalEvent[] = [];

    let homeScore = 0;
    let awayScore = 0;

    for (const event of events) {
      if (!goalTypes.includes(event.type)) continue;

      const isHomeGoal = event.teamRef1 === this.homeTeamId;
      if (isHomeGoal) {
        homeScore++;
      } else {
        awayScore++;
      }

      const { scorer, assist } = this.extractPlayerNames(event.comment);

      goals.push({
        minute: parseInt(event.minute) || 0,
        scorer: scorer || 'Unknown',
        assist: assist,
        teamName: isHomeGoal ? this.homeTeam : this.awayTeam,
        homeScore,
        awayScore,
        isPenalty: event.type === 'penalty goal',
        comment: event.comment,
      });
    }

    return goals;
  }

  /**
   * Extract player name and assist from goal comment
   * Pattern: "Goal! Team X, Team Y. Player Name (Team) shot description. Assisted by Assist Name."
   */
  private extractPlayerNames(comment: string): { scorer?: string; assist?: string } {
    // Extract scorer - pattern: "Player Name (Team)"
    const scorerMatch = comment.match(/(?:Goal!|converts the penalty)[^.]*\.\s*([A-Za-z\-\s]+)\s*\(/);
    const scorer = scorerMatch?.[1]?.trim();

    // Extract assist - pattern: "Assisted by Player Name"
    const assistMatch = comment.match(/Assisted by ([A-Za-z\-\s]+?)(?:\s+with|\s*\.|\s*$)/);
    const assist = assistMatch?.[1]?.trim();

    return { scorer, assist };
  }

  /**
   * Extract yellow card events
   */
  private extractYellowCards(events: MatchEvent[]): YellowCardEvent[] {
    return events
      .filter(e => e.type === 'yellow card')
      .map(event => {
        const playerMatch = event.comment.match(/([A-Za-z\-\s]+)\s*\(([^)]+)\)/);
        return {
          minute: parseInt(event.minute) || 0,
          playerName: playerMatch?.[1]?.trim() || 'Unknown',
          teamName: playerMatch?.[2]?.trim() || 'Unknown',
        };
      })
      .sort((a, b) => a.minute - b.minute);
  }

  /**
   * Calculate match statistics from events
   */
  private calculateStats(
    events: MatchEvent[],
    goals: GoalEvent[],
    yellowCards: YellowCardEvent[]
  ): MatchStats {
    const finalGoal = goals[goals.length - 1];

    // Count event types
    const corners = events.filter(e => e.type === 'corner').length;
    const fouls = events.filter(e =>
      e.type === 'free kick lost' || e.type === 'free kick won'
    ).length / 2; // Each foul generates 2 events
    const offsides = events.filter(e => e.type === 'offside').length;
    const shots = events.filter(e =>
      ['goal', 'penalty goal', 'miss', 'post', 'attempt saved', 'attempt blocked'].includes(e.type)
    ).length;
    const shotsOnTarget = events.filter(e =>
      ['goal', 'penalty goal', 'attempt saved'].includes(e.type)
    ).length;

    return {
      homeTeam: this.homeTeam,
      awayTeam: this.awayTeam,
      homeScore: finalGoal?.homeScore || 0,
      awayScore: finalGoal?.awayScore || 0,
      totalShots: shots,
      shotsOnTarget,
      corners,
      fouls: Math.floor(fouls),
      offsides,
      yellowCards,
      redCards: [],
    };
  }

  /**
   * Create the cover page with dynamic subheadline based on result
   */
  private createCoverPage(stats: MatchStats): CoverPage {
    const scoreDiff = stats.homeScore - stats.awayScore;
    let subheadline: string;

    if (scoreDiff === 0) {
      subheadline = 'A hard-fought draw at ' + this.matchData.matchInfo.venue.shortName;
    } else if (Math.abs(scoreDiff) >= 4) {
      const winner = scoreDiff > 0 ? stats.homeTeam : stats.awayTeam;
      subheadline = `Dominant performance as ${winner} cruise to victory`;
    } else if (Math.abs(scoreDiff) >= 2) {
      const winner = scoreDiff > 0 ? stats.homeTeam : stats.awayTeam;
      subheadline = `Convincing win for ${winner}`;
    } else {
      subheadline = 'A closely contested match at ' + this.matchData.matchInfo.venue.shortName;
    }

    return {
      type: 'cover',
      headline: `${stats.homeTeam} ${stats.homeScore} - ${stats.awayScore} ${stats.awayTeam}`,
      subheadline,
      image: this.images[0],
    };
  }

  /**
   * Create highlight pages for each goal (chronological order)
   */
  private createGoalPages(goals: GoalEvent[]): HighlightPage[] {
    return goals.map((goal, index) => {
      const emoji = '⚽';
      const scoreDisplay = `${this.homeTeam} ${goal.homeScore}, ${this.awayTeam} ${goal.awayScore}`;

      let explanation: string | undefined;
      if (goal.isPenalty) {
        explanation = 'Penalty converted';
      } else if (goal.assist) {
        explanation = `Assisted by ${goal.assist}`;
      }

      return {
        type: 'highlight' as const,
        minute: goal.minute,
        headline: `${emoji} ${scoreDisplay}. ${goal.scorer}`,
        caption: goal.comment,
        image: this.images[(index + 1) % this.images.length],
        explanation,
      };
    });
  }

  /**
   * Create stats summary page
   */
  private createStatsPage(stats: MatchStats): InfoPage {
    const body = [
      `📊 Match Statistics`,
      ``,
      `Final Score: ${stats.homeTeam} ${stats.homeScore} - ${stats.awayScore} ${stats.awayTeam}`,
      ``,
      `Total Shots: ${stats.totalShots}`,
      `Shots on Target: ${stats.shotsOnTarget}`,
      `Corners: ${stats.corners}`,
      `Fouls: ${stats.fouls}`,
      `Offsides: ${stats.offsides}`,
    ].join('\n');

    return {
      type: 'info',
      headline: 'Match Stats',
      body,
    };
  }

  /**
   * Create disciplinary summary page
   */
  private createDisciplinaryPage(yellowCards: YellowCardEvent[]): InfoPage {
    // Sort by minute descending (most recent first)
    const sortedCards = [...yellowCards].sort((a, b) => b.minute - a.minute);

    const cardLines = sortedCards.map(card =>
      `${card.minute}' 🟨 ${card.playerName} (${card.teamName})`
    );

    return {
      type: 'info',
      headline: 'Disciplinary',
      body: cardLines.join('\n'),
    };
  }
}
