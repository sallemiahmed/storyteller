/**
 * Express Server with WebSocket for Real-time Generation
 * Upload JSON → Generate all outputs with live progress
 */

import * as dotenv from 'dotenv';
import * as pathModule from 'path';

// Load .env from root directory
dotenv.config({ path: pathModule.join(__dirname, '..', '..', '.env') });
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { WebSocketServer, WebSocket } from 'ws';
import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import { StoryPack } from './types';
import { ImageGenerator } from './image-generator';
import { VideoGenerator } from './video-generator';

const PORT = process.env.PORT || 3000;
const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files
app.use('/preview', express.static(path.join(__dirname, '..', 'preview')));
app.use('/out', express.static(path.join(__dirname, '..', 'out')));
app.use('/data', express.static(path.join(__dirname, '..', 'data')));
app.use('/assets', express.static(path.join(__dirname, '..', 'assets')));

// Serve markdown files from root
app.get('/DECISIONS.md', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'DECISIONS.md'));
});
app.get('/AI_USAGE.md', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'AI_USAGE.md'));
});

// Multer for file upload
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Store active WebSocket connections
const clients = new Set<WebSocket>();

wss.on('connection', (ws) => {
  clients.add(ws);
  console.log('Client connected');

  ws.on('close', () => {
    clients.delete(ws);
    console.log('Client disconnected');
  });
});

// Broadcast to all connected clients
function broadcast(type: string, data: any) {
  const message = JSON.stringify({ type, ...data });
  clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Get current story
app.get('/api/story', (req, res) => {
  const storyPath = path.join(__dirname, '..', 'out', 'story.json');
  if (fs.existsSync(storyPath)) {
    const story = JSON.parse(fs.readFileSync(storyPath, 'utf-8'));
    res.json(story);
  } else {
    res.status(404).json({ error: 'No story found' });
  }
});

// Upload and generate
app.post('/api/generate', upload.single('events'), async (req, res) => {
  try {
    let eventsData: any;

    // Handle file upload or JSON body
    if (req.file) {
      eventsData = JSON.parse(req.file.buffer.toString());
    } else if (req.body.events) {
      eventsData = typeof req.body.events === 'string'
        ? JSON.parse(req.body.events)
        : req.body.events;
    } else {
      return res.status(400).json({ error: 'No events data provided' });
    }

    // Save uploaded events
    const eventsPath = path.join(__dirname, '..', 'data', 'events.json');
    fs.writeFileSync(eventsPath, JSON.stringify(eventsData, null, 2));

    broadcast('progress', { step: 'upload', message: 'Events uploaded', progress: 10 });

    // Start generation in background
    res.json({ status: 'started', message: 'Generation started' });

    // Run generation pipeline
    await runGenerationPipeline();

  } catch (error: any) {
    console.error('Generation error:', error);
    broadcast('error', { message: error.message });
    res.status(500).json({ error: error.message });
  }
});

// Generate from existing events
app.post('/api/regenerate', async (req, res) => {
  try {
    res.json({ status: 'started', message: 'Regeneration started' });
    await runGenerationPipeline();
  } catch (error: any) {
    console.error('Regeneration error:', error);
    broadcast('error', { message: error.message });
    res.status(500).json({ error: error.message });
  }
});

// Download external images to local assets folder
async function downloadImages(images: string[], assetsDir: string): Promise<string[]> {
  const localPaths: string[] = [];

  for (let i = 0; i < images.length; i++) {
    const url = images[i];

    // Skip if already a local path
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      localPaths.push(url);
      continue;
    }

    try {
      const response = await fetch(url, {
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      if (!response.ok) throw new Error(`Failed to fetch: ${response.status}`);

      const buffer = Buffer.from(await response.arrayBuffer());

      // Check if we got actual image data
      if (buffer.length < 1000) {
        throw new Error('Image too small, likely failed');
      }

      const ext = '.jpg';
      const filename = `downloaded-${i + 1}${ext}`;
      const localPath = path.join(assetsDir, filename);

      fs.writeFileSync(localPath, buffer);
      localPaths.push(`assets/${filename}`);

      console.log(`Downloaded image ${i + 1}: ${buffer.length} bytes`);
      broadcast('progress', { step: 'download', message: `Downloaded image ${i + 1}/${images.length}`, progress: 10 + Math.floor((i / images.length) * 10) });
    } catch (err: any) {
      console.error(`Failed to download image ${i + 1}:`, err.message);
      // Use fallback local image
      const fallbackImages = [
        'assets/21521989.jpg',
        'assets/21521990.jpg',
        'assets/21522003.jpg',
        'assets/21522014.jpg',
        'assets/21522057.jpg',
        'assets/21522058.jpg'
      ];
      localPaths.push(fallbackImages[i % fallbackImages.length]);
    }
  }

  return localPaths;
}

async function runGenerationPipeline() {
  const outputDir = path.join(__dirname, '..', 'out');
  const assetsDir = path.join(__dirname, '..', 'assets');

  try {
    // Step 0: Load events data
    const eventsPath = path.join(__dirname, '..', 'data', 'events.json');
    if (!fs.existsSync(eventsPath)) {
      throw new Error('No events.json found. Please upload events first.');
    }
    const matchData = JSON.parse(fs.readFileSync(eventsPath, 'utf-8'));

    // Step 1: Download external images if provided
    if (matchData.images && matchData.images.length > 0) {
      broadcast('progress', { step: 'download', message: 'Downloading images...', progress: 5 });
      const hasExternalImages = matchData.images.some((img: string) => img.startsWith('http'));

      if (hasExternalImages) {
        matchData.images = await downloadImages(matchData.images, assetsDir);
        // Save updated matchData with local paths
        fs.writeFileSync(eventsPath, JSON.stringify(matchData, null, 2));
      }
    }

    // Step 2: Generate story
    broadcast('progress', { step: 'story', message: 'Generating story...', progress: 20 });

    // Generate story using StoryGenerator class
    const { StoryGenerator } = await import('./generator');
    const generator = new StoryGenerator(matchData);
    const story = generator.generate();

    const storyPath = path.join(outputDir, 'story.json');
    fs.writeFileSync(storyPath, JSON.stringify(story, null, 2));
    broadcast('progress', { step: 'story', message: 'Story generated', progress: 30 });

    // Step 2: Generate images
    broadcast('progress', { step: 'images', message: 'Generating images...', progress: 40 });
    const imageGenerator = new ImageGenerator(story, outputDir);
    await imageGenerator.generate();
    broadcast('progress', { step: 'images', message: 'Images generated', progress: 60 });

    // Step 3: Generate video
    broadcast('progress', { step: 'video', message: 'Generating video...', progress: 55 });
    const videoGenerator = new VideoGenerator(story, outputDir);
    await videoGenerator.generate();
    broadcast('progress', { step: 'video', message: 'Video generated', progress: 65 });

    // Step 4: Generate Ken Burns video
    broadcast('progress', { step: 'kenburns', message: 'Generating Ken Burns video...', progress: 70 });
    try {
      const { KenBurnsVideoGenerator } = await import('./kenburns-video-generator');
      const kenBurnsGenerator = new KenBurnsVideoGenerator(story, outputDir);
      await kenBurnsGenerator.generate();
      broadcast('progress', { step: 'kenburns', message: 'Ken Burns video generated', progress: 80 });
    } catch (err: any) {
      broadcast('warning', { message: `Ken Burns video skipped: ${err.message}` });
    }

    // Step 5: Generate narrated video (if API keys available)
    if (process.env.GEMINI_API_KEY && process.env.ELEVENLABS_API_KEY) {
      broadcast('progress', { step: 'narrated', message: 'Generating narrated video...', progress: 90 });
      try {
        const { NarratedVideoGenerator } = await import('./narrated-video-generator');
        const narratedGenerator = new NarratedVideoGenerator(story, outputDir);
        await narratedGenerator.generate();
        broadcast('progress', { step: 'narrated', message: 'Narrated video generated', progress: 100 });
      } catch (err: any) {
        broadcast('warning', { message: `Narrated video skipped: ${err.message}` });
      }
    } else {
      broadcast('progress', { step: 'narrated', message: 'Narrated video skipped (no API keys)', progress: 95 });
    }

    broadcast('complete', {
      message: 'All generation complete!',
      outputs: {
        story: '/out/story.json',
        images: '/out/images/',
        video: '/out/story.mp4',
        kenBurnsVideo: '/out/story-kenburns.mp4',
        narratedVideo: '/out/story-narrated.mp4'
      }
    });

  } catch (error: any) {
    broadcast('error', { message: error.message });
    throw error;
  }
}

// Serve generate page at root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'preview', 'generate.html'));
});

// Start server
server.listen(PORT, () => {
  console.log(`
🚀 Storyteller Server Running!

   Upload UI:  http://localhost:${PORT}/
   API:        http://localhost:${PORT}/api/health
   WebSocket:  ws://localhost:${PORT}

   Ready to generate stories!
  `);
});
