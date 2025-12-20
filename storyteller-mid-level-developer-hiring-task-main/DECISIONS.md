# Architecture & Design Decisions

## System Architecture

### Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        Web UI (generate.html)                    │
│                    Upload JSON → View Progress → Preview         │
└─────────────────────────────────┬───────────────────────────────┘
                                  │ WebSocket + REST API
┌─────────────────────────────────▼───────────────────────────────┐
│                      Express Server (server.ts)                  │
│              Routes │ WebSocket Hub │ Static Files               │
└─────────────────────────────────┬───────────────────────────────┘
                                  │
        ┌─────────────────────────┼─────────────────────────┐
        ▼                         ▼                         ▼
┌───────────────┐       ┌─────────────────┐       ┌─────────────────┐
│ StoryGenerator│       │ ImageGenerator  │       │ VideoGenerator  │
│  (generator)  │       │  (puppeteer)    │       │   (ffmpeg)      │
└───────┬───────┘       └────────┬────────┘       └────────┬────────┘
        │                        │                         │
        ▼                        ▼                         ▼
┌───────────────┐       ┌─────────────────┐       ┌─────────────────┐
│ story.json    │       │ out/images/*.png│       │ out/story.mp4   │
└───────────────┘       └─────────────────┘       └─────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Key Technologies |
|-----------|---------------|------------------|
| **Server** | HTTP API, WebSocket, static files | Express, ws |
| **Generator** | Match events → Story JSON | TypeScript |
| **ImageGenerator** | Story → PNG screenshots | Puppeteer |
| **VideoGenerator** | PNGs → MP4 video | FFmpeg |
| **NarratedVideoGenerator** | Story → AI commentary video | Gemini, ElevenLabs |
| **KenBurnsGenerator** | Story → Animated video | FFmpeg filters |
| **Validator** | Schema + semantic validation | AJV |

## Event Priority System

### Ranking Hierarchy

| Priority | Event Type | Rationale |
|----------|-----------|-----------|
| **Critical** | Goals, Penalty Goals | The hero moments - what viewers care about most |
| **High** | Yellow/Red Cards | Add narrative tension and drama |
| **Medium** | Stats Summary | Provides match context |
| **Low** | Near misses (post hits) | Drama but excluded for brevity |
| **Excluded** | Corners, Fouls, Offsides, Substitutions | Too noisy, kills engagement |

### Why This Ranking?
- **Instagram Stories principle**: Brevity wins. Users have ~30-60 seconds of attention
- **Narrative arc**: Cover (context) → Goals (excitement) → Stats (depth) → Cards (tension)
- The match had 102 events. We distill it to **7 pages** that tell the complete story

### Content Selection Logic
```
Goals:          ALL included (4) - these are non-negotiable hero moments
Cards:          ALL included (4) - adds drama and narrative depth
Stats:          Aggregated into 1 summary page
Everything else: Excluded as noise
```

## Data Handling Decisions

### Duplicate Events
- Free kicks generate paired events (`free kick won` + `free kick lost`) - counted as 1 foul
- Penalty events come in pairs (`penalty won` + `penalty goal`) - handled separately

### Missing Fields
- Some events lack `playerRef1` - fallback to regex extraction from `comment` field
- Missing images gracefully fall back to gradient backgrounds

### Out-of-Order Minutes
- Events in the JSON are **reverse chronological** (most recent first)
- Sort by `minute` + `second` ascending before processing
- This ensures goals appear in narrative order (1-0 before 2-0 before 3-0...)

### Player Name Extraction
```typescript
// Pattern: "Player Name (Team)" from comment
const scorerMatch = comment.match(/(?:Goal!)[^.]*\.\s*([A-Za-z\-\s]+)\s*\(/);

// Pattern: "Assisted by Player Name"
const assistMatch = comment.match(/Assisted by ([A-Za-z\-\s]+?)(?:\s+with|\s*\.)/);
```

## Video Generation Pipeline

### Architecture Decision: Puppeteer + FFmpeg

**Why not pure FFmpeg?**
- CSS styling, fonts, and animations require a browser renderer
- Maintaining pixel-perfect consistency with HTML preview

**Why not Puppeteer video recording?**
- FFmpeg provides better control over encoding parameters
- More efficient for static-to-video conversion

### Pipeline Flow
```
1. Load video-frame.html template in Puppeteer
2. For each page:
   a. Inject page data via JavaScript
   b. Wait for images to load
   c. Screenshot at 2x resolution
3. Use FFmpeg to:
   a. Create video segment per screenshot
   b. Add fade in/out transitions
   c. Concatenate all segments
4. Output final MP4
```

### Video Specifications
| Parameter | Value | Rationale |
|-----------|-------|-----------|
| Resolution | 320x570 | Instagram Stories aspect ratio (9:16) |
| FPS | 25 | Standard for web video |
| Duration | 5s/page | Long enough to read, short enough to maintain pace |
| Codec | H.264 | Universal browser compatibility |
| Fade | 0.3s | Smooth transitions between pages |

## AI Integration Architecture

### Narrated Video Pipeline
```
┌────────────────┐     ┌─────────────────┐     ┌───────────────┐
│  Story Pages   │────▶│   Gemini AI     │────▶│  Commentary   │
│    (JSON)      │     │ (Flash model)   │     │    Text       │
└────────────────┘     └─────────────────┘     └───────┬───────┘
                                                       │
┌────────────────┐     ┌─────────────────┐     ┌───────▼───────┐
│ Narrated Video │◀────│    FFmpeg       │◀────│  ElevenLabs   │
│   (MP4)        │     │ (merge a/v)     │     │    (TTS)      │
└────────────────┘     └─────────────────┘     └───────────────┘
```

### AI Model Selection
| Task | Model | Rationale |
|------|-------|-----------|
| Commentary | Gemini 1.5 Flash | Fast, cost-effective, good for short text |
| Voice | ElevenLabs Adam | Professional sports commentator tone |

### Prompt Engineering
```typescript
// Short, energetic prompts for sports commentary
const prompt = `You are an enthusiastic sports commentator.
Generate a SHORT (2-3 sentences, max 15 seconds when spoken)
commentary. Be exciting but concise. No hashtags or emojis.`;
```

## Pack Structure and Invariants

### Page Types
1. **Cover** (required first) - Sets context with final score and dynamic subheadline
2. **Highlight** - One per goal with minute badge, headline, caption
3. **Info** - Stats summary and disciplinary

### Invariants Enforced
- `pack_id` always matches `matchInfo.id`
- First page is always `type: "cover"`
- Highlight pages have `minute` in valid range (0-130)
- All referenced images exist in `/assets`
- `created_at` is valid ISO 8601 timestamp

### Dynamic Subheadline Logic
```typescript
if (scoreDiff >= 4) → "Dominant performance as X cruise to victory"
if (scoreDiff >= 2) → "Convincing win for X"
if (scoreDiff == 0) → "A hard-fought draw at Venue"
else → "A closely contested match at Venue"
```

## Technical Decisions

### Why TypeScript?
- **Type safety**: Catches schema mismatches at compile time
- **IntelliSense**: Faster development with autocomplete
- **Industry standard**: Matches production SDKs

### Why Express + WebSocket?
- **Real-time updates**: Users see generation progress live
- **Familiar API**: RESTful patterns for story management
- **Single server**: Reduced complexity vs separate services

### Why Vanilla JS for Viewers?
- **Zero build step**: Just open HTML in browser
- **Lightweight**: ~8KB total, no framework overhead
- **Demonstrates fundamentals**: Works without React/Vue

### Validation Strategy
- **Schema validation**: AJV library validates against `story.schema.json`
- **Semantic validation**: Custom checks for image existence, page ordering
- **Fail fast**: Errors thrown before writing output file

## UX Decisions

### Instagram Stories Model
- **Familiarity**: Users already know this interaction pattern
- **5-second auto-advance**: Long enough to read, short enough to maintain pace
- **Tap zones**: Left (back) / Right (next) - intuitive mobile UX
- **Progress bars**: Clear position indicator

### Visual Hierarchy
- **Headlines**: Large, bold, immediate impact (2.5rem cover, 1.8rem highlights)
- **Minute badges**: Red accent color draws eye to timing
- **Captions**: Smaller, secondary, for detail seekers

### Animations
- **Slide up**: Content animates in from below (0.5s ease-out)
- **Pop**: Badges scale in for emphasis
- **Progress fill**: Linear animation synced to auto-advance timer

## Real-time Architecture

### WebSocket Event Flow
```
Client                          Server
  │                               │
  │──── Connect ─────────────────▶│
  │◀─── Connected ────────────────│
  │                               │
  │──── POST /api/regenerate ────▶│
  │◀─── { status: 'started' } ────│
  │                               │
  │◀─── progress (story, 20%) ────│
  │◀─── progress (images, 40%) ───│
  │◀─── progress (video, 60%) ────│
  │◀─── progress (narrated, 90%) ─│
  │◀─── complete ─────────────────│
  │                               │
```

### Broadcast Pattern
```typescript
function broadcast(type: string, data: any) {
  const message = JSON.stringify({ type, ...data });
  clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}
```

## Trade-offs Made

| Decision | Trade-off | Rationale |
|----------|-----------|-----------|
| Exclude near misses | Less drama | Keep story under 60 seconds |
| Static images only | Less engaging than video clips | Works with provided assets |
| Vanilla JS viewer | No component reusability | Simplicity for demo |
| Synchronous generation | UI blocks during process | WebSocket provides feedback |
| Local file storage | Not cloud-ready | Simplifies deployment |

## Scalability Considerations

This approach would work for:
- **Any score line** (0-0 to 10-9) - subheadline adapts dynamically
- **Any sport** - just change terminology (touchdown, try, run, etc.)
- **Multi-language** - comment extraction uses patterns, not hardcoded strings
- **Real-time updates** - generator is stateless, can regenerate on new events

## Future Improvements

### High Priority
1. **Video clips support** - Replace static images with actual highlights
2. **Player photos** - Add headshots next to goal scorer names
3. **Team colors** - Dynamic theming based on team

### Medium Priority
4. **Share button** - Social media integration
5. **Sound effects** - Goal celebration sounds
6. **Haptic feedback** - Mobile vibration for goals

### Lower Priority
7. **A/B testing** - Test different narrative styles
8. **Analytics** - Track engagement per page
9. **Offline mode** - PWA with service worker
10. **Cloud storage** - S3/GCS for generated assets
