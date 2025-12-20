# Storyteller - Match Highlights Generator

Transform raw sports match events into engaging Instagram Stories-style experiences with AI-powered narration.

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat&logo=node.js&logoColor=white)
![FFmpeg](https://img.shields.io/badge/FFmpeg-007808?style=flat&logo=ffmpeg&logoColor=white)
![Puppeteer](https://img.shields.io/badge/Puppeteer-40B5A4?style=flat&logo=puppeteer&logoColor=white)

**Live Demo:** [https://storyteller-production-ee32.up.railway.app/](https://storyteller-production-ee32.up.railway.app/)

## Features

### Core Generation
- **Story Generator** - Transforms match events JSON into structured story pages
- **Smart Event Filtering** - Prioritizes goals & cards, excludes noise like corners and fouls
- **Dynamic Headlines** - Subheadlines adapt based on score differential
- **Schema Validation** - AJV validation ensures output correctness

### Visual Outputs
- **Static Preview** - Instagram Stories-style viewer with tap navigation
- **Ken Burns Edition** - Dynamic zoom & pan animations on images
- **Image Export** - Puppeteer generates high-quality PNG screenshots
- **Video Export** - FFmpeg pipeline creates shareable MP4 videos

### AI-Powered Features
- **Narrated Video** - Gemini AI generates commentary, ElevenLabs converts to speech
- **Automatic voice-over** - Professional sports commentary style

### Real-time Server
- **WebSocket Support** - Live progress updates during generation
- **Express API** - RESTful endpoints for story management
- **Web UI** - Upload JSON and watch generation in real-time

## Quick Start

### Prerequisites
- Node.js 18+
- FFmpeg installed and in PATH
- (Optional) API keys for narrated videos:
  - `GEMINI_API_KEY` - Google Gemini AI
  - `ELEVENLABS_API_KEY` - ElevenLabs TTS

### Installation

```bash
# Clone the repository
git clone https://github.com/sallemiahmed/storyteller.git
cd storyteller

# Install dependencies and start server
npm run server
```

The server will automatically install dependencies if needed and show a progress bar.

### Access the Application

Open http://localhost:3000 in your browser to access the generator UI.

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run server` | Start the web server with live generation |
| `npm run build` | Compile TypeScript to JavaScript |
| `npm run start` | Generate story from match_events.json |
| `npm run video` | Generate MP4 video from story |
| `npm run images` | Generate PNG images from story |
| `npm run video:narrated` | Generate AI-narrated video |
| `npm run serve` | Serve static files on port 8080 |

## Project Structure

```
storyteller/
├── src/                    # TypeScript source files
│   ├── generator.ts        # Core story generation logic
│   ├── server.ts          # Express + WebSocket server
│   ├── video-generator.ts # FFmpeg video pipeline
│   ├── image-generator.ts # Puppeteer screenshots
│   ├── narrated-video-generator.ts # AI narration
│   ├── kenburns-video-generator.ts # Ken Burns effect
│   ├── validator.ts       # Schema validation
│   └── types.ts           # TypeScript definitions
├── preview/               # HTML viewers
│   ├── generate.html      # Main web UI
│   ├── index.html         # Static story viewer
│   ├── index-kenburns.html # Ken Burns viewer
│   └── viewer.html        # Markdown viewer
├── data/                  # Input JSON files
├── assets/               # Match images
├── out/                  # Generated outputs
└── schema/               # JSON schemas
```

## Output Formats

### Story JSON (`out/story.json`)
```json
{
  "pack_id": "match-id",
  "title": "Team A vs Team B - Match Highlights",
  "pages": [
    { "type": "cover", "headline": "Team A 3 - 1 Team B", "image": "..." },
    { "type": "highlight", "minute": 23, "headline": "Goal!", "caption": "..." },
    { "type": "info", "headline": "Match Stats", "body": "..." }
  ]
}
```

### Generated Files
- `out/story.json` - Story data
- `out/story.mp4` - Basic video
- `out/story-kenburns.mp4` - Ken Burns video
- `out/story-narrated.mp4` - AI-narrated video
- `out/images/` - Individual page PNGs

## Configuration

Create a `.env` file for AI features:

```env
# Required for narrated video
GEMINI_API_KEY=your-gemini-api-key
ELEVENLABS_API_KEY=your-elevenlabs-api-key
ELEVENLABS_VOICE_ID=pNInz6obpgDQGcFmaJgB  # Optional, defaults to Adam
```

## Tech Stack

- **TypeScript** - Type-safe development
- **Express.js** - Web server and API
- **WebSocket (ws)** - Real-time updates
- **Puppeteer** - Browser automation for screenshots
- **FFmpeg** - Video encoding and processing
- **Gemini AI** - Commentary generation
- **ElevenLabs** - Text-to-speech synthesis
- **AJV** - JSON schema validation
- **Canvas** - Image processing

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Health check |
| `/api/story` | GET | Get current story JSON |
| `/api/generate` | POST | Upload events and generate |
| `/api/regenerate` | POST | Regenerate from existing events |

## WebSocket Events

| Event | Description |
|-------|-------------|
| `progress` | Generation progress update |
| `complete` | All generation finished |
| `error` | Error occurred |
| `warning` | Non-fatal warning |

## License

ISC

## Links

- [Live Demo](https://storyteller-lovat.vercel.app/)
- [GitHub Repository](https://github.com/sallemiahmed/storyteller)
- [Design Decisions](./DECISIONS.md)
- [AI Usage Documentation](./AI_USAGE.md)
