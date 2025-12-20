# Project Structure

## Directory Layout

```
storyteller/
├── package.json                    # Root package with delegated scripts
├── setup.js                        # Server startup with progress bar
├── README.md                       # Project overview
├── PROJECT_STRUCTURE.md            # This file
│
└── storyteller-mid-level-developer-hiring-task-main/
    ├── package.json                # Main project dependencies
    ├── tsconfig.json               # TypeScript configuration
    ├── .env                        # API keys (not in git)
    ├── .env.example                # API key template
    ├── README.md                   # Detailed documentation
    ├── DECISIONS.md                # Architecture decisions
    ├── AI_USAGE.md                 # AI usage documentation
    │
    ├── src/                        # TypeScript source files
    │   ├── types.ts                # Type definitions
    │   ├── index.ts                # CLI entry point
    │   ├── generator.ts            # Story generation logic
    │   ├── validator.ts            # Schema validation
    │   ├── server.ts               # Express + WebSocket server
    │   ├── image-generator.ts      # Puppeteer screenshots
    │   ├── video-generator.ts      # FFmpeg video pipeline
    │   ├── kenburns-video-generator.ts  # Ken Burns effect
    │   └── narrated-video-generator.ts  # AI narration
    │
    ├── dist/                       # Compiled JavaScript (generated)
    │
    ├── preview/                    # HTML viewer files
    │   ├── generate.html           # Main web UI
    │   ├── index.html              # Static story viewer
    │   ├── index-static.html       # Minimal static viewer
    │   ├── index-kenburns.html     # Ken Burns viewer
    │   ├── video-frame.html        # Template for video frames
    │   └── viewer.html             # Markdown file viewer
    │
    ├── data/                       # Input data
    │   ├── match_events.json       # Sample match data
    │   ├── events.json             # Uploaded events (generated)
    │   └── events_schema.md        # Input schema docs
    │
    ├── assets/                     # Match images
    │   ├── *.jpg                   # Match photos
    │   └── README.md               # Assets documentation
    │
    ├── out/                        # Generated outputs
    │   ├── story.json              # Generated story
    │   ├── story.mp4               # Basic video
    │   ├── story-kenburns.mp4      # Ken Burns video
    │   ├── story-narrated.mp4      # AI-narrated video
    │   └── images/                 # PNG screenshots
    │
    ├── schema/                     # JSON schemas
    │   ├── pack.schema.json        # Story output schema
    │   └── README.md               # Schema documentation
    │
    └── templates/                  # Documentation templates
        ├── DECISIONS.md
        ├── AI_USAGE.md
        └── EVALS.md
```

## Source Files

### Core Generation

| File | Purpose |
|------|---------|
| `types.ts` | TypeScript interfaces for input/output data |
| `generator.ts` | Main story generation logic - events to pages |
| `validator.ts` | AJV schema validation + semantic checks |
| `index.ts` | CLI entry point for story generation |

### Server

| File | Purpose |
|------|---------|
| `server.ts` | Express HTTP server + WebSocket for real-time updates |

### Media Generation

| File | Purpose |
|------|---------|
| `image-generator.ts` | Puppeteer-based PNG screenshot generation |
| `video-generator.ts` | FFmpeg-based MP4 video creation |
| `kenburns-video-generator.ts` | Ken Burns zoom/pan effect video |
| `narrated-video-generator.ts` | AI commentary + TTS video |

## HTML Viewers

| File | Purpose |
|------|---------|
| `generate.html` | Main web UI - upload, generate, preview |
| `index.html` | Instagram Stories-style interactive viewer |
| `index-kenburns.html` | Viewer with Ken Burns image animations |
| `video-frame.html` | Template used for video frame rendering |
| `viewer.html` | Markdown documentation viewer |

## Data Flow

```
1. INPUT
   data/match_events.json
   └── Raw match events from API

2. PROCESSING
   src/generator.ts
   └── Filter events → Create pages → Build story

3. VALIDATION
   src/validator.ts
   └── Schema check → Semantic validation

4. OUTPUT
   out/story.json
   └── Structured story pack

5. MEDIA GENERATION
   out/images/*.png  ← image-generator.ts
   out/story.mp4     ← video-generator.ts
   out/story-*.mp4   ← specialized generators

6. PREVIEW
   preview/*.html
   └── Interactive web viewers
```

## NPM Scripts

### From Root Directory

| Script | Description |
|--------|-------------|
| `npm run server` | Start server with auto-install |
| `npm run build` | Compile TypeScript |
| `npm run start` | Generate story from events |
| `npm run video` | Generate MP4 video |
| `npm run images` | Generate PNG images |
| `npm run video:narrated` | Generate AI-narrated video |

### From Subdirectory

Same scripts available, plus:

| Script | Description |
|--------|-------------|
| `npm run dev` | Run with ts-node (no build) |
| `npm run validate` | Validate story.json |
| `npm run serve` | Static file server on :8080 |
| `npm run all` | Generate story + video + images |

## Environment Variables

```env
# Required for narrated video
GEMINI_API_KEY=your-google-ai-key
ELEVENLABS_API_KEY=your-elevenlabs-key

# Optional
ELEVENLABS_VOICE_ID=pNInz6obpgDQGcFmaJgB
PORT=3000
```

## Build Artifacts

Files generated during build/run (not in git):

```
dist/                 # Compiled JS from TypeScript
node_modules/         # Dependencies
out/                  # Generated story and media
data/events.json      # Uploaded events
```
