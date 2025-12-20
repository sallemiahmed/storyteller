// Vercel Serverless Function to serve demo story
const demoStory = {
  "pack_id": "celtic-kilmarnock-2024",
  "title": "Celtic vs Kilmarnock - Match Highlights",
  "created_at": new Date().toISOString(),
  "match_info": {
    "home_team": "Celtic",
    "away_team": "Kilmarnock",
    "home_score": 4,
    "away_score": 0,
    "venue": "Celtic Park",
    "date": "2024-12-14"
  },
  "stats": {
    "total_events": 102,
    "goals": 4,
    "yellow_cards": 4,
    "red_cards": 0
  },
  "pages": [
    {
      "type": "cover",
      "headline": "Celtic 4 - 0 Kilmarnock",
      "subheadline": "Dominant performance as Celtic cruise to victory",
      "image": "assets/21521989.jpg"
    },
    {
      "type": "highlight",
      "minute": 9,
      "headline": "Goal!",
      "caption": "9' - Johnny Kenny opens the scoring with a clinical finish",
      "image": "assets/21522003.jpg"
    },
    {
      "type": "highlight",
      "minute": 50,
      "headline": "Goal!",
      "caption": "50' - Kieran Tierney doubles the lead with a powerful header",
      "image": "assets/21522057.jpg"
    },
    {
      "type": "highlight",
      "minute": 84,
      "headline": "Goal!",
      "caption": "84' - Daizen Maeda makes it three with a brilliant solo effort",
      "image": "assets/21522140.jpg"
    },
    {
      "type": "highlight",
      "minute": 92,
      "headline": "Goal!",
      "caption": "92' - Arne Engels converts from the spot to complete the rout",
      "image": "assets/21522328.jpg"
    },
    {
      "type": "info",
      "headline": "Match Stats",
      "body": "Total Shots: 23\nCorners: 15\nFouls: 17",
      "image": "assets/21522413.jpg"
    },
    {
      "type": "info",
      "headline": "Disciplinary",
      "body": "79' 🟨 Greg Kiltie (Kilmarnock)\n76' 🟨 Daizen Maeda (Celtic)\n70' 🟨 Callum McGregor (Celtic)\n62' 🟨 Brad Lyons (Kilmarnock)",
      "image": "assets/21522414.jpg"
    }
  ]
};

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  return res.status(200).json(demoStory);
};
