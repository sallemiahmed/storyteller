/**
 * Narrated Video Generator
 * Combines Gemini AI commentary + ElevenLabs TTS + FFmpeg video
 */

import * as dotenv from 'dotenv';
import * as pathModule from 'path';

// Load .env from root directory
dotenv.config({ path: pathModule.join(__dirname, '..', '..', '.env') });
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';
import { GoogleGenerativeAI } from '@google/generative-ai';
import puppeteer, { Browser, Page } from 'puppeteer';
import { StoryPack, StoryPage } from './types';

const OUTPUT_WIDTH = 320;
const OUTPUT_HEIGHT = 570;
const FPS = 25;

interface NarrationSegment {
  pageIndex: number;
  text: string;
  audioPath: string;
  duration: number;
}

export class NarratedVideoGenerator {
  private story: StoryPack;
  private outputDir: string;
  private tempDir: string;
  private browser: Browser | null = null;
  private page: Page | null = null;
  private genAI: GoogleGenerativeAI;
  private elevenLabsKey: string;
  private voiceId: string;

  constructor(story: StoryPack, outputDir: string) {
    this.story = story;
    this.outputDir = outputDir;
    this.tempDir = path.join(outputDir, 'temp_narrated');

    // Validate API keys
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY not found in .env file');
    }
    if (!process.env.ELEVENLABS_API_KEY) {
      throw new Error('ELEVENLABS_API_KEY not found in .env file');
    }

    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.elevenLabsKey = process.env.ELEVENLABS_API_KEY;
    this.voiceId = process.env.ELEVENLABS_VOICE_ID || 'pNInz6obpgDQGcFmaJgB'; // Adam voice
  }

  public async generate(): Promise<string> {
    console.log('\n🎙️  Narrated Video Generator Starting...');
    console.log('   Using Gemini AI for commentary');
    console.log('   Using ElevenLabs for voice synthesis');

    if (fs.existsSync(this.tempDir)) {
      this.cleanup();
    }
    fs.mkdirSync(this.tempDir, { recursive: true });

    try {
      // Step 1: Generate commentary with Gemini
      console.log('\n📝 Generating AI commentary...');
      const narrations = await this.generateCommentary();

      // Step 2: Generate TTS audio with ElevenLabs
      console.log('\n🔊 Generating voice audio...');
      for (const narration of narrations) {
        console.log(`   - Page ${narration.pageIndex + 1}: "${narration.text.substring(0, 50)}..."`);
        await this.generateAudio(narration);
      }

      // Step 3: Initialize Puppeteer for screenshots
      console.log('\n📸 Capturing video frames...');
      this.browser = await puppeteer.launch({
        headless: true,
        executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
      });
      this.page = await this.browser.newPage();
      await this.page.setViewport({
        width: OUTPUT_WIDTH,
        height: OUTPUT_HEIGHT,
        deviceScaleFactor: 2
      });

      const templatePath = path.join(__dirname, '..', 'preview', 'video-frame.html');
      const templateUrl = `file://${templatePath.replace(/\\/g, '/')}`;
      await this.page.goto(templateUrl, { waitUntil: 'networkidle0' });

      // Step 4: Create video segments with audio
      console.log('\n🎬 Creating video segments...');
      const segments: string[] = [];

      for (const narration of narrations) {
        const segmentPath = await this.createSegmentWithAudio(narration);
        if (segmentPath) {
          segments.push(segmentPath);
        }
      }

      await this.browser.close();
      this.browser = null;

      if (segments.length === 0) {
        throw new Error('No segments were created');
      }

      // Step 5: Concatenate all segments
      console.log('\n🔗 Concatenating segments...');
      const outputPath = path.join(this.outputDir, 'story-narrated.mp4');

      const concatFile = path.join(this.tempDir, 'concat.txt');
      const concatContent = segments.map(s => `file '${s.replace(/\\/g, '/')}'`).join('\n');
      fs.writeFileSync(concatFile, concatContent);

      const concatCmd = `ffmpeg -y -f concat -safe 0 -i "${concatFile}" -c:v libx264 -c:a aac -b:a 128k "${outputPath}"`;
      execSync(concatCmd, { stdio: 'pipe' });

      this.cleanup();
      console.log(`\n   ✅ Narrated video saved: ${outputPath}`);
      return outputPath;

    } catch (error) {
      console.error('   ❌ Error:', error);
      if (this.browser) {
        await this.browser.close();
      }
      this.cleanup();
      throw error;
    }
  }

  private async generateCommentary(): Promise<NarrationSegment[]> {
    const model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const narrations: NarrationSegment[] = [];

    for (let i = 0; i < this.story.pages.length; i++) {
      const page = this.story.pages[i];
      const prompt = this.createPrompt(page, i);

      try {
        const result = await model.generateContent(prompt);
        const text = result.response.text().trim();

        narrations.push({
          pageIndex: i,
          text: text,
          audioPath: path.join(this.tempDir, `audio_${i}.mp3`),
          duration: 0 // Will be set after TTS
        });

        console.log(`   ✓ Page ${i + 1}: Generated`);
      } catch (error) {
        console.log(`   ⚠️ Page ${i + 1}: Using fallback`);
        narrations.push({
          pageIndex: i,
          text: this.getFallbackText(page),
          audioPath: path.join(this.tempDir, `audio_${i}.mp3`),
          duration: 0
        });
      }
    }

    return narrations;
  }

  private createPrompt(page: StoryPage, index: number): string {
    const basePrompt = `You are an enthusiastic sports commentator. Generate a SHORT (2-3 sentences, max 15 seconds when spoken) commentary for this football match highlight. Be exciting but concise. Do not use hashtags or emojis.`;

    if (page.type === 'cover') {
      return `${basePrompt}

Match: ${page.headline}
Context: ${page.subheadline || 'Match highlights'}

Generate an exciting opening line to introduce this match summary.`;
    } else if (page.type === 'highlight') {
      return `${basePrompt}

Event: ${page.headline}
Minute: ${page.minute}'
Details: ${page.caption || ''}
${page.explanation ? `Additional info: ${page.explanation}` : ''}

Generate exciting commentary for this goal/event.`;
    } else {
      return `${basePrompt}

Section: ${page.headline}
Content: ${page.body || ''}

Generate a brief wrap-up commentary for this information.`;
    }
  }

  private getFallbackText(page: StoryPage): string {
    if (page.type === 'cover') {
      return `Welcome to the match highlights! ${page.headline}. ${page.subheadline || 'Let\'s see the key moments.'}`;
    } else if (page.type === 'highlight') {
      return `${page.headline}! What a moment in the ${page.minute}th minute!`;
    } else {
      return `${page.headline}. That wraps up the key statistics from this match.`;
    }
  }

  private async generateAudio(narration: NarrationSegment): Promise<void> {
    return new Promise((resolve, reject) => {
      const data = JSON.stringify({
        text: narration.text,
        model_id: 'eleven_monolingual_v1',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75
        }
      });

      const options = {
        hostname: 'api.elevenlabs.io',
        path: `/v1/text-to-speech/${this.voiceId}`,
        method: 'POST',
        headers: {
          'Accept': 'audio/mpeg',
          'Content-Type': 'application/json',
          'xi-api-key': this.elevenLabsKey
        }
      };

      const req = https.request(options, (res) => {
        if (res.statusCode !== 200) {
          let errorBody = '';
          res.on('data', chunk => errorBody += chunk);
          res.on('end', () => {
            reject(new Error(`ElevenLabs API error: ${res.statusCode} - ${errorBody}`));
          });
          return;
        }

        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const buffer = Buffer.concat(chunks);
          fs.writeFileSync(narration.audioPath, buffer);

          // Get audio duration using ffprobe
          try {
            const durationStr = execSync(
              `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${narration.audioPath}"`,
              { encoding: 'utf-8' }
            ).trim();
            narration.duration = parseFloat(durationStr) || 5;
          } catch {
            narration.duration = 5;
          }

          resolve();
        });
      });

      req.on('error', reject);
      req.write(data);
      req.end();
    });
  }

  private async createSegmentWithAudio(narration: NarrationSegment): Promise<string | null> {
    const segmentPath = path.join(this.tempDir, `segment_${narration.pageIndex.toString().padStart(2, '0')}.mp4`);
    const imagePath = path.join(this.tempDir, `frame_${narration.pageIndex}.png`);
    const pageData = this.story.pages[narration.pageIndex];
    const basePath = path.join(__dirname, '..').replace(/\\/g, '/');

    if (!this.page) {
      throw new Error('Browser page not initialized');
    }

    // Render and screenshot the page
    await this.page.evaluate(`renderPage(${JSON.stringify(pageData)}, "${basePath}");`);

    if (pageData.type === 'cover' || pageData.type === 'highlight') {
      await this.page.waitForSelector('.page-bg', { timeout: 5000 }).catch(() => {});
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    await this.page.screenshot({ path: imagePath, type: 'png' });

    // Duration is audio length + 0.5s buffer
    const duration = Math.max(narration.duration + 0.5, 3);

    // Create video segment with audio
    const cmd = `ffmpeg -y -loop 1 -i "${imagePath}" -i "${narration.audioPath}" -vf "scale=${OUTPUT_WIDTH}:${OUTPUT_HEIGHT},fade=t=in:st=0:d=0.3,fade=t=out:st=${duration - 0.3}:d=0.3" -c:v libx264 -preset ultrafast -crf 23 -c:a aac -b:a 128k -t ${duration} -pix_fmt yuv420p -r ${FPS} -shortest "${segmentPath}"`;

    try {
      execSync(cmd, { stdio: 'pipe' });
      console.log(`   ✓ Segment ${narration.pageIndex + 1}: ${duration.toFixed(1)}s`);
      return segmentPath;
    } catch (err: any) {
      console.log(`   ⚠️ Segment ${narration.pageIndex + 1} failed`);
      return null;
    }
  }

  private cleanup(): void {
    try {
      if (fs.existsSync(this.tempDir)) {
        const files = fs.readdirSync(this.tempDir);
        for (const file of files) {
          fs.unlinkSync(path.join(this.tempDir, file));
        }
        fs.rmdirSync(this.tempDir);
      }
    } catch {}
  }
}

export async function generateNarratedVideo(): Promise<void> {
  const storyPath = path.join(__dirname, '..', 'out', 'story.json');
  const outputDir = path.join(__dirname, '..', 'out');

  if (!fs.existsSync(storyPath)) {
    console.error('❌ story.json not found. Run "npm start" first.');
    process.exit(1);
  }

  // Check for .env file
  const envPath = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) {
    console.error('❌ .env file not found.');
    console.error('   Copy .env.example to .env and add your API keys:');
    console.error('   - GEMINI_API_KEY');
    console.error('   - ELEVENLABS_API_KEY');
    process.exit(1);
  }

  const story: StoryPack = JSON.parse(fs.readFileSync(storyPath, 'utf-8'));
  const generator = new NarratedVideoGenerator(story, outputDir);

  try {
    await generator.generate();
    console.log('\n✨ Narrated video generation complete!');
  } catch (error: any) {
    console.error('\n❌ Narrated video generation failed:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  generateNarratedVideo().catch(console.error);
}
