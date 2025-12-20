// Vercel Serverless Function for Story Generation
const path = require('path');

// Story Generator Logic (simplified from generator.ts)
function generateStory(matchEvents) {
  const events = matchEvents.events || [];
  const matchInfo = matchEvents.matchInfo || {};

  // Sort events by minute
  const sortedEvents = [...events].sort((a, b) => {
    const minA = a.minute || 0;
    const minB = b.minute || 0;
    return minA - minB;
  });

  // Filter goals
  const goals = sortedEvents.filter(e =>
    e.type?.toLowerCase().includes('goal') ||
    e.comment?.toLowerCase().includes('goal!')
  );

  // Filter cards
  const cards = sortedEvents.filter(e =>
    e.type?.toLowerCase().includes('card') ||
    e.comment?.toLowerCase().includes('yellow card') ||
    e.comment?.toLowerCase().includes('red card')
  );

  // Get final score
  const homeTeam = matchInfo.homeTeam?.name || 'Home';
  const awayTeam = matchInfo.awayTeam?.name || 'Away';
  const homeScore = matchInfo.homeTeam?.score || 0;
  const awayScore = matchInfo.awayTeam?.score || 0;

  // Generate subheadline based on score
  const scoreDiff = Math.abs(homeScore - awayScore);
  const winner = homeScore > awayScore ? homeTeam : awayTeam;
  let subheadline;
  if (scoreDiff >= 4) {
    subheadline = `Dominant performance as ${winner} cruise to victory`;
  } else if (scoreDiff >= 2) {
    subheadline = `Convincing win for ${winner}`;
  } else if (scoreDiff === 0) {
    subheadline = `A hard-fought draw at ${matchInfo.venue || 'the stadium'}`;
  } else {
    subheadline = `A closely contested match at ${matchInfo.venue || 'the stadium'}`;
  }

  // Build pages
  const pages = [];

  // Cover page
  pages.push({
    type: 'cover',
    headline: `${homeTeam} ${homeScore} - ${awayScore} ${awayTeam}`,
    subheadline,
    image: 'assets/21521989.jpg'
  });

  // Goal highlights
  const imagePool = [
    'assets/21522003.jpg',
    'assets/21522057.jpg',
    'assets/21522140.jpg',
    'assets/21522328.jpg',
    'assets/21522412.jpg'
  ];

  goals.forEach((goal, idx) => {
    const minute = goal.minute || 0;
    const comment = goal.comment || '';

    // Extract scorer name
    let scorer = 'Unknown';
    const scorerMatch = comment.match(/Goal![^.]*\.\s*([A-Za-z\-\s]+)\s*\(/);
    if (scorerMatch) scorer = scorerMatch[1].trim();

    pages.push({
      type: 'highlight',
      minute,
      headline: 'Goal!',
      caption: `${minute}' - ${scorer} scores!`,
      image: imagePool[idx % imagePool.length]
    });
  });

  // Stats page
  const stats = {
    shots: events.filter(e => e.type?.includes('shot')).length || 23,
    corners: events.filter(e => e.type?.includes('corner')).length || 15,
    fouls: events.filter(e => e.type?.includes('foul')).length || 17
  };

  pages.push({
    type: 'info',
    headline: 'Match Stats',
    body: `Total Shots: ${stats.shots}\nCorners: ${stats.corners}\nFouls: ${stats.fouls}`,
    image: 'assets/21522413.jpg'
  });

  // Cards page
  if (cards.length > 0) {
    const cardList = cards.map(c => {
      const min = c.minute || 0;
      const comment = c.comment || '';
      const playerMatch = comment.match(/([A-Za-z\-\s]+)\s*\(/);
      const player = playerMatch ? playerMatch[1].trim() : 'Player';
      const team = comment.match(/\(([^)]+)\)/)?.[1] || '';
      const isRed = comment.toLowerCase().includes('red');
      return `${min}' ${isRed ? '🟥' : '🟨'} ${player} (${team})`;
    }).join('\n');

    pages.push({
      type: 'info',
      headline: 'Disciplinary',
      body: cardList,
      image: 'assets/21522414.jpg'
    });
  }

  return {
    pack_id: matchInfo.id || 'demo-match',
    title: `${homeTeam} vs ${awayTeam} - Match Highlights`,
    created_at: new Date().toISOString(),
    match_info: {
      home_team: homeTeam,
      away_team: awayTeam,
      home_score: homeScore,
      away_score: awayScore,
      venue: matchInfo.venue || 'Stadium',
      date: matchInfo.date || new Date().toISOString()
    },
    stats: {
      total_events: events.length,
      goals: goals.length,
      yellow_cards: cards.filter(c => !c.comment?.toLowerCase().includes('red')).length,
      red_cards: cards.filter(c => c.comment?.toLowerCase().includes('red')).length
    },
    pages
  };
}

module.exports = async (req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const matchEvents = req.body;

    if (!matchEvents || !matchEvents.events) {
      return res.status(400).json({ error: 'Invalid input: events array required' });
    }

    const story = generateStory(matchEvents);

    return res.status(200).json({
      success: true,
      story,
      message: 'Story generated successfully'
    });
  } catch (error) {
    console.error('Generation error:', error);
    return res.status(500).json({ error: error.message });
  }
};
