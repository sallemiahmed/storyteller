# Storyteller Match Highlights Generator

Transform raw sports match events into engaging Instagram Stories-style highlights.

## Quick Start

```bash
# Install dependencies
npm install

# Generate story from match events
npm start

# View in browser
npm run serve
# Then open: http://localhost:8080/preview/
```

## What This Does

**Input:** `data/match_events.json` - 102 raw match events from Celtic vs Kilmarnock

**Output:** `out/story.json` - 7-page story optimized for engagement

**Viewer:** `preview/index.html` - Instagram Stories-style interface

## Generated Story Structure

```
Page 1: Cover          → "Celtic 4 - 0 Kilmarnock"
Page 2: Goal (9')      → Johnny Kenny opens the scoring
Page 3: Goal (50')     → Kieran Tierney doubles the lead
Page 4: Goal (84')     → Daizen Maeda makes it three
Page 5: Goal (92')     → Arne Engels penalty seals it
Page 6: Stats          → Match statistics summary
Page 7: Disciplinary   → 4 yellow cards
```

## Project Structure

```
├── src/                    # TypeScript source
│   ├── index.ts           # CLI entry point
│   ├── generator.ts       # Core story generation logic
│   ├── validator.ts       # JSON Schema validation
│   └── types.ts           # TypeScript type definitions
│
├── preview/               # Story viewer
│   └── index.html         # Instagram-style viewer
│
├── data/                  # Input data
│   └── match_events.json  # 102 match events
│
├── out/                   # Generated output
│   └── story.json         # Final story (7 pages)
│
├── schema/                # Validation
│   └── story.schema.json  # Output specification
│
├── DECISIONS.md           # Design decisions explained
└── AI_USAGE.md            # AI assistance documentation
```

## Key Features

### Story Generator
- Filters 102 events down to 7 compelling pages
- Chronological goal ordering builds narrative arc
- Dynamic subheadlines based on score differential
- Full JSON Schema validation

### Story Viewer
- Instagram/Snapchat Stories-style interface
- Tap navigation (left/right) and keyboard arrows
- 5-second auto-advance with progress bars
- Mobile responsive design
- Pause on hold

## Design Decisions

See [DECISIONS.md](./DECISIONS.md) for detailed explanation of:
- Event prioritization logic
- Content selection strategy
- UX design rationale
- Technical trade-offs

## AI Usage

See [AI_USAGE.md](./AI_USAGE.md) for transparent documentation of:
- Where AI assisted
- What remained human decisions
- Verification methodology

## Technical Stack

- **Generator:** TypeScript, Node.js, AJV (validation)
- **Viewer:** Vanilla HTML/CSS/JS (zero dependencies)
- **Schema:** JSON Schema draft 2020-12

## Commands

| Command | Description |
|---------|-------------|
| `npm install` | Install dependencies |
| `npm start` | Build and generate story |
| `npm run build` | Compile TypeScript |
| `npm run serve` | Start local server |

## Browser Support

Tested on:
- Chrome 120+
- Safari 17+
- Firefox 121+
- Mobile Safari / Chrome
