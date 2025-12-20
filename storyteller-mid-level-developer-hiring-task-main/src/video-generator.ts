/**
 * Video Generator - Creates MP4 video from story using FFmpeg + Puppeteer
 * Uses Puppeteer to screenshot HTML pages for exact CSS matching
 */

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import puppeteer, { Browser, Page } from 'puppeteer';
import { StoryPack, StoryPage } from './types';

const DURATION_PER_PAGE = 5;
const OUTPUT_WIDTH = 320;
const OUTPUT_HEIGHT = 570; // Must be divisible by 2 for h264
const FPS = 25;

export class VideoGenerator {
  private story: StoryPack;
  private outputDir: string;
  private tempDir: string;
  private browser: Browser | null = null;
  private page: Page | null = null;

  constructor(story: StoryPack, outputDir: string) {
    this.story = story;
    this.outputDir = outputDir;
    this.tempDir = path.join(outputDir, 'temp_video');
  }

  public async generate(): Promise<string> {
    console.log('\n🎬 Video Generator Starting...');
    console.log('   Using Puppeteer for exact CSS matching');

    if (fs.existsSync(this.tempDir)) {
      this.cleanup();
    }
    fs.mkdirSync(this.tempDir, { recursive: true });

    try {
      // Initialize Puppeteer
      console.log('   Launching browser...');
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

      // Load the video frame template
      const templatePath = path.join(__dirname, '..', 'preview', 'video-frame.html');
      const templateUrl = `file://${templatePath.replace(/\\/g, '/')}`;
      await this.page.goto(templateUrl, { waitUntil: 'networkidle0' });

      // Step 1: Generate all overlay PNGs using Puppeteer screenshots
      console.log('   Creating overlay images...');
      for (let i = 0; i < this.story.pages.length; i++) {
        const page = this.story.pages[i];
        console.log(`   - Overlay ${i + 1}/${this.story.pages.length}: ${page.type}`);
        await this.createOverlayImage(page, i);
      }

      // Close browser after screenshots
      await this.browser.close();
      this.browser = null;

      // Step 2: Create video segments
      console.log('   Creating video segments...');
      const segments: string[] = [];

      for (let i = 0; i < this.story.pages.length; i++) {
        const page = this.story.pages[i];
        console.log(`   - Segment ${i + 1}/${this.story.pages.length}: ${page.type}`);
        const segmentPath = await this.createPageSegment(i);
        if (segmentPath) {
          segments.push(segmentPath);
        }
      }

      if (segments.length === 0) {
        throw new Error('No segments were created');
      }

      // Step 3: Concatenate segments
      console.log('   Concatenating segments...');
      const outputPath = path.join(this.outputDir, 'story.mp4');

      const concatFile = path.join(this.tempDir, 'concat.txt');
      const concatContent = segments.map(s => `file '${s.replace(/\\/g, '/')}'`).join('\n');
      fs.writeFileSync(concatFile, concatContent);

      const concatCmd = `ffmpeg -y -f concat -safe 0 -i "${concatFile}" -c copy "${outputPath}"`;
      execSync(concatCmd, { stdio: 'pipe' });

      this.cleanup();
      console.log(`   ✅ Video saved: ${outputPath}`);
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

  private async createOverlayImage(pageData: StoryPage, index: number): Promise<void> {
    const overlayPath = path.join(this.tempDir, `overlay_${index}.png`);
    const basePath = path.join(__dirname, '..').replace(/\\/g, '/');

    if (!this.page) {
      throw new Error('Browser page not initialized');
    }

    // Render the page using the template's renderPage function
    await this.page.evaluate(`
      renderPage(${JSON.stringify(pageData)}, "${basePath}");
    `);

    // Wait for images to load (only for cover and highlight pages which have images)
    if (pageData.type === 'cover' || pageData.type === 'highlight') {
      await this.page.waitForSelector('.page-bg', { timeout: 5000 }).catch(() => {});
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // Take screenshot (at 2x resolution due to deviceScaleFactor)
    await this.page.screenshot({
      path: overlayPath,
      type: 'png'
    });
  }

  private async createPageSegment(index: number): Promise<string | null> {
    const segmentPath = path.join(this.tempDir, `segment_${index.toString().padStart(2, '0')}.mp4`);
    const overlayPath = path.join(this.tempDir, `overlay_${index}.png`);

    if (!fs.existsSync(overlayPath)) {
      console.log(`     ⚠️ Overlay not found`);
      return null;
    }

    // Scale the 2x screenshot down to output size
    const cmd = `ffmpeg -y -loop 1 -i "${overlayPath}" -vf "scale=${OUTPUT_WIDTH}:${OUTPUT_HEIGHT},fade=t=in:st=0:d=0.3,fade=t=out:st=${DURATION_PER_PAGE - 0.3}:d=0.3" -c:v libx264 -preset ultrafast -crf 23 -t ${DURATION_PER_PAGE} -pix_fmt yuv420p -r ${FPS} "${segmentPath}"`;

    try {
      execSync(cmd, { stdio: 'pipe' });
      console.log(`     ✓ Created`);
      return segmentPath;
    } catch (err: any) {
      console.log(`     ⚠️ Failed: ${err.stderr?.toString() || err.message}`);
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

export async function generateVideo(): Promise<void> {
  const storyPath = path.join(__dirname, '..', 'out', 'story.json');
  const outputDir = path.join(__dirname, '..', 'out');

  if (!fs.existsSync(storyPath)) {
    console.error('❌ story.json not found. Run "npm start" first.');
    process.exit(1);
  }

  const story: StoryPack = JSON.parse(fs.readFileSync(storyPath, 'utf-8'));
  const generator = new VideoGenerator(story, outputDir);

  try {
    await generator.generate();
    console.log('\n✨ Video generation complete!');
  } catch {
    console.error('\n❌ Video generation failed');
    process.exit(1);
  }
}

if (require.main === module) {
  generateVideo().catch(console.error);
}
