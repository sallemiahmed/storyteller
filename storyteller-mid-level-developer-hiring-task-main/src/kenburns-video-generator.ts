/**
 * Ken Burns Video Generator - Creates MP4 with dynamic zoom & pan animations
 * Uses FFmpeg zoompan filter for the classic Ken Burns documentary effect
 */

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import puppeteer, { Browser, Page } from 'puppeteer';
import { StoryPack, StoryPage } from './types';

const DURATION_PER_PAGE = 6; // Slightly longer for Ken Burns effect
const OUTPUT_WIDTH = 320;
const OUTPUT_HEIGHT = 570;
const FPS = 30; // Higher FPS for smoother zoom/pan

// Ken Burns effect patterns - alternating zoom in/out with different focus points
const KENBURNS_EFFECTS = [
  // Zoom in from center
  { z: 'min(zoom+0.001,1.3)', x: 'iw/2-(iw/zoom/2)', y: 'ih/2-(ih/zoom/2)' },
  // Zoom out from center
  { z: 'if(eq(on,1),1.3,max(zoom-0.001,1))', x: 'iw/2-(iw/zoom/2)', y: 'ih/2-(ih/zoom/2)' },
  // Pan left to right with slight zoom
  { z: 'min(zoom+0.0005,1.15)', x: 'if(eq(on,1),0,min(x+1,iw/zoom/2))', y: 'ih/2-(ih/zoom/2)' },
  // Pan right to left with slight zoom
  { z: 'min(zoom+0.0005,1.15)', x: 'if(eq(on,1),iw,max(x-1,iw/2-iw/zoom/2))', y: 'ih/2-(ih/zoom/2)' },
  // Zoom in on upper area
  { z: 'min(zoom+0.0008,1.25)', x: 'iw/2-(iw/zoom/2)', y: 'if(eq(on,1),ih/4,ih/2-(ih/zoom/2))' },
  // Zoom in on lower area
  { z: 'min(zoom+0.0008,1.25)', x: 'iw/2-(iw/zoom/2)', y: 'if(eq(on,1),ih*3/4,ih/2-(ih/zoom/2))' },
  // Diagonal pan with zoom
  { z: 'min(zoom+0.0006,1.2)', x: 'if(eq(on,1),0,min(x+0.5,iw/zoom/2))', y: 'if(eq(on,1),0,min(y+0.5,ih/zoom/2))' },
];

export class KenBurnsVideoGenerator {
  private story: StoryPack;
  private outputDir: string;
  private tempDir: string;
  private browser: Browser | null = null;
  private page: Page | null = null;

  constructor(story: StoryPack, outputDir: string) {
    this.story = story;
    this.outputDir = outputDir;
    this.tempDir = path.join(outputDir, 'temp_kenburns');
  }

  public async generate(): Promise<string> {
    console.log('\n🎞️  Ken Burns Video Generator Starting...');
    console.log('   Creating dynamic zoom & pan animations');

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

      // Use higher resolution for Ken Burns (we'll zoom in)
      await this.page.setViewport({
        width: OUTPUT_WIDTH * 2,
        height: OUTPUT_HEIGHT * 2,
        deviceScaleFactor: 2
      });

      // Load the video frame template
      const templatePath = path.join(__dirname, '..', 'preview', 'video-frame.html');
      const templateUrl = `file://${templatePath.replace(/\\/g, '/')}`;
      await this.page.goto(templateUrl, { waitUntil: 'networkidle0' });

      // Step 1: Generate all high-res images
      console.log('   Creating high-resolution frames...');
      for (let i = 0; i < this.story.pages.length; i++) {
        const page = this.story.pages[i];
        console.log(`   - Frame ${i + 1}/${this.story.pages.length}: ${page.type}`);
        await this.createHighResFrame(page, i);
      }

      // Close browser after screenshots
      await this.browser.close();
      this.browser = null;

      // Step 2: Create Ken Burns segments with zoom/pan effects
      console.log('   Applying Ken Burns effects...');
      const segments: string[] = [];

      for (let i = 0; i < this.story.pages.length; i++) {
        const page = this.story.pages[i];
        console.log(`   - Segment ${i + 1}/${this.story.pages.length}: ${page.type}`);
        const segmentPath = await this.createKenBurnsSegment(i);
        if (segmentPath) {
          segments.push(segmentPath);
        }
      }

      if (segments.length === 0) {
        throw new Error('No segments were created');
      }

      // Step 3: Concatenate segments
      console.log('   Concatenating segments...');
      const outputPath = path.join(this.outputDir, 'story-kenburns.mp4');

      const concatFile = path.join(this.tempDir, 'concat.txt');
      const concatContent = segments.map(s => `file '${s.replace(/\\/g, '/')}'`).join('\n');
      fs.writeFileSync(concatFile, concatContent);

      const concatCmd = `ffmpeg -y -f concat -safe 0 -i "${concatFile}" -c copy "${outputPath}"`;
      execSync(concatCmd, { stdio: 'pipe' });

      this.cleanup();
      console.log(`   ✅ Ken Burns video saved: ${outputPath}`);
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

  private async createHighResFrame(pageData: StoryPage, index: number): Promise<void> {
    const framePath = path.join(this.tempDir, `frame_${index}.png`);
    const basePath = path.join(__dirname, '..').replace(/\\/g, '/');

    if (!this.page) {
      throw new Error('Browser page not initialized');
    }

    // Render the page using the template's renderPage function
    await this.page.evaluate(`
      renderPage(${JSON.stringify(pageData)}, "${basePath}");
    `);

    // Wait for images to load
    if (pageData.type === 'cover' || pageData.type === 'highlight') {
      await this.page.waitForSelector('.page-bg', { timeout: 5000 }).catch(() => {});
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // Take high-res screenshot
    await this.page.screenshot({
      path: framePath,
      type: 'png'
    });
  }

  private async createKenBurnsSegment(index: number): Promise<string | null> {
    const segmentPath = path.join(this.tempDir, `segment_${index.toString().padStart(2, '0')}.mp4`);
    const framePath = path.join(this.tempDir, `frame_${index}.png`);

    if (!fs.existsSync(framePath)) {
      console.log(`     ⚠️ Frame not found`);
      return null;
    }

    // Select Ken Burns effect pattern (cycle through patterns)
    const effect = KENBURNS_EFFECTS[index % KENBURNS_EFFECTS.length];
    const totalFrames = DURATION_PER_PAGE * FPS;

    // Build FFmpeg command with zoompan filter
    // The zoompan filter creates the Ken Burns effect
    const zoompanFilter = `zoompan=z='${effect.z}':x='${effect.x}':y='${effect.y}':d=${totalFrames}:s=${OUTPUT_WIDTH}x${OUTPUT_HEIGHT}:fps=${FPS}`;

    const cmd = `ffmpeg -y -i "${framePath}" -vf "${zoompanFilter},fade=t=in:st=0:d=0.5,fade=t=out:st=${DURATION_PER_PAGE - 0.5}:d=0.5" -c:v libx264 -preset fast -crf 22 -pix_fmt yuv420p "${segmentPath}"`;

    try {
      execSync(cmd, { stdio: 'pipe' });
      console.log(`     ✓ Ken Burns effect applied`);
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

export async function generateKenBurnsVideo(): Promise<void> {
  const storyPath = path.join(__dirname, '..', 'out', 'story.json');
  const outputDir = path.join(__dirname, '..', 'out');

  if (!fs.existsSync(storyPath)) {
    console.error('❌ story.json not found. Run "npm start" first.');
    process.exit(1);
  }

  const story: StoryPack = JSON.parse(fs.readFileSync(storyPath, 'utf-8'));
  const generator = new KenBurnsVideoGenerator(story, outputDir);

  try {
    await generator.generate();
    console.log('\n✨ Ken Burns video generation complete!');
  } catch {
    console.error('\n❌ Ken Burns video generation failed');
    process.exit(1);
  }
}

if (require.main === module) {
  generateKenBurnsVideo().catch(console.error);
}
