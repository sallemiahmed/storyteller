# Storyteller

Transform raw sports match events into engaging Instagram Stories-style experiences with AI-powered narration.

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat&logo=node.js&logoColor=white)
![FFmpeg](https://img.shields.io/badge/FFmpeg-007808?style=flat&logo=ffmpeg&logoColor=white)

**Live Demo:** [https://storyteller-production-ee32.up.railway.app/](https://storyteller-production-ee32.up.railway.app/)

## Quick Start

```bash
# Clone the repository
git clone https://github.com/sallemiahmed/storyteller.git
cd storyteller

# Start the server (auto-installs dependencies)
npm run server
```

Open http://localhost:3000 to access the generator.

## Features

- **Story Generation** - Transform match events to Instagram Stories format
- **Video Export** - FFmpeg-powered MP4 generation
- **AI Narration** - Gemini AI commentary + ElevenLabs voice synthesis
- **Ken Burns Effect** - Dynamic zoom & pan animations
- **Real-time Progress** - WebSocket live updates
- **Schema Validation** - AJV-powered output validation

## Documentation

- [Full README](./storyteller-mid-level-developer-hiring-task-main/README.md)
- [Architecture Decisions](./storyteller-mid-level-developer-hiring-task-main/DECISIONS.md)
- [AI Usage](./storyteller-mid-level-developer-hiring-task-main/AI_USAGE.md)

## Tech Stack

TypeScript | Express | WebSocket | Puppeteer | FFmpeg | Gemini AI | ElevenLabs

## License

ISC
