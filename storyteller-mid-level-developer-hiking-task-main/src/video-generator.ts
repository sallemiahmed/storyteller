/**
 * Video Generator - Creates MP4 video from story using FFmpeg
 *
 * Generates a highlight video with:
 * - Ken Burns zoom effect
 * - Fade transitions
 * - Text overlays
 */

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { StoryPack, StoryPage } from './types';

const DURATION_PER_PAGE = 5; // seconds
const OUTPUT_WIDTH = 720;
const OUTPUT_HEIGHT = 1280;
const FPS = 25;
const FONT_PATH = "C\\\\:/Windows/Fonts/arial.ttf";

export class VideoGenerator {
  private story: StoryPack;
  private outputDir: string;
  private tempDir: string;

  constructor(story: StoryPack, outputDir: string) {
    this.story = story;
    this.outputDir = outputDir;
    this.tempDir = path.join(outputDir, 'temp_video');
  }

  /**
   * Generate the complete video
   */
  public async generate(): Promise<string> {
    console.log('\n🎬 Video Generator Starting...');

    // Create temp directory
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }

    try {
      // Step 1: Generate individual page videos
      console.log('   Creating page segments...');
      const segments: string[] = [];

      for (let i = 0; i < this.story.pages.length; i++) {
        const page = this.story.pages[i];
        console.log(`   - Page ${i + 1}/${this.story.pages.length}: ${page.type}`);
        const segmentPath = await this.createPageSegment(page, i);
        if (segmentPath) {
          segments.push(segmentPath);
        }
      }

      if (segments.length === 0) {
        throw new Error('No segments were created');
      }

      // Step 2: Create concat file
      console.log('   Concatenating segments...');
      const concatFile = path.join(this.tempDir, 'concat.txt');
      const concatContent = segments.map(s => `file '${s.replace(/\\/g, '/')}'`).join('\n');
      fs.writeFileSync(concatFile, concatContent);

      // Step 3: Concatenate all segments
      const outputPath = path.join(this.outputDir, 'story.mp4');

      const concatCmd = `ffmpeg -y -f concat -safe 0 -i "${concatFile}" -c:v libx264 -preset fast -crf 23 -pix_fmt yuv420p "${outputPath}"`;

      execSync(concatCmd, { stdio: 'pipe' });

      // Cleanup temp files
      this.cleanup();

      console.log(`   ✅ Video saved: ${outputPath}`);
      return outputPath;

    } catch (error) {
      console.error('   ❌ Video generation failed:', error);
      this.cleanup();
      throw error;
    }
  }

  /**
   * Create a video segment for a single page
   */
  private async createPageSegment(page: StoryPage, index: number): Promise<string | null> {
    const segmentPath = path.join(this.tempDir, `segment_${index.toString().padStart(2, '0')}.mp4`);

    // Get image path
    let inputImage: string | null = null;

    if ('image' in page && page.image) {
      inputImage = path.join(__dirname, '..', page.image);
      if (!fs.existsSync(inputImage)) {
        console.log(`     ⚠️ Image not found: ${page.image}`);
        inputImage = null;
      }
    }

    // If no image, create a gradient background
    if (!inputImage) {
      inputImage = await this.createGradientImage(index);
    }

    // Get text overlay
    const textFilter = this.getTextFilter(page);

    // Build filter chain
    const filters = [
      `scale=${OUTPUT_WIDTH}:${OUTPUT_HEIGHT}:force_original_aspect_ratio=increase`,
      `crop=${OUTPUT_WIDTH}:${OUTPUT_HEIGHT}`,
      textFilter,
      `fade=t=in:st=0:d=0.5`,
      `fade=t=out:st=${DURATION_PER_PAGE - 0.5}:d=0.5`
    ].filter(f => f).join(',');

    const cmd = `ffmpeg -y -loop 1 -i "${inputImage}" -vf "${filters}" -c:v libx264 -preset fast -crf 23 -t ${DURATION_PER_PAGE} -pix_fmt yuv420p -r ${FPS} "${segmentPath}"`;

    try {
      execSync(cmd, { stdio: 'pipe' });
      return segmentPath;
    } catch (error: any) {
      console.log(`     ❌ Failed, trying without text...`);
      return this.createSimpleSegment(inputImage, segmentPath);
    }
  }

  /**
   * Create simple segment without text (fallback)
   */
  private createSimpleSegment(inputImage: string, segmentPath: string): string | null {
    const filters = [
      `scale=${OUTPUT_WIDTH}:${OUTPUT_HEIGHT}:force_original_aspect_ratio=increase`,
      `crop=${OUTPUT_WIDTH}:${OUTPUT_HEIGHT}`,
      `fade=t=in:st=0:d=0.5`,
      `fade=t=out:st=${DURATION_PER_PAGE - 0.5}:d=0.5`
    ].join(',');

    const cmd = `ffmpeg -y -loop 1 -i "${inputImage}" -vf "${filters}" -c:v libx264 -preset fast -crf 23 -t ${DURATION_PER_PAGE} -pix_fmt yuv420p -r ${FPS} "${segmentPath}"`;

    try {
      execSync(cmd, { stdio: 'pipe' });
      return segmentPath;
    } catch (error) {
      return null;
    }
  }

  /**
   * Get text filter for a page
   */
  private getTextFilter(page: StoryPage): string {
    const escapeText = (text: string) => {
      return text
        .replace(/\\/g, '')
        .replace(/:/g, '\\:')
        .replace(/'/g, '')
        .replace(/"/g, '')
        .replace(/⚽/g, '')
        .replace(/,/g, '')
        .trim();
    };

    if (page.type === 'cover') {
      const headline = escapeText(page.headline);
      return `drawtext=text='${headline}':fontfile='${FONT_PATH}':fontcolor=white:fontsize=56:x=(w-text_w)/2:y=(h-text_h)/2-50:shadowcolor=black:shadowx=3:shadowy=3`;
    } else if (page.type === 'highlight') {
      const minute = page.minute;
      const headline = escapeText(page.headline);
      // Two text overlays: minute badge and headline
      return [
        `drawtext=text='${minute}\\'':fontfile='${FONT_PATH}':fontcolor=white:fontsize=42:x=(w-text_w)/2:y=(h/2)-150:box=1:boxcolor=#e94560:boxborderw=12`,
        `drawtext=text='${headline}':fontfile='${FONT_PATH}':fontcolor=white:fontsize=40:x=(w-text_w)/2:y=(h/2):shadowcolor=black:shadowx=2:shadowy=2`
      ].join(',');
    } else if (page.type === 'info') {
      const headline = escapeText(page.headline);
      return `drawtext=text='${headline}':fontfile='${FONT_PATH}':fontcolor=white:fontsize=52:x=(w-text_w)/2:y=(h/2):shadowcolor=black:shadowx=2:shadowy=2`;
    }
    return '';
  }

  /**
   * Create gradient background image
   */
  private async createGradientImage(index: number): Promise<string> {
    const gradientPath = path.join(this.tempDir, `gradient_${index}.png`);

    const cmd = `ffmpeg -y -f lavfi -i "color=c=#16213e:s=${OUTPUT_WIDTH}x${OUTPUT_HEIGHT}:d=1" -frames:v 1 "${gradientPath}"`;

    execSync(cmd, { stdio: 'pipe' });
    return gradientPath;
  }

  /**
   * Cleanup temp files
   */
  private cleanup(): void {
    try {
      if (fs.existsSync(this.tempDir)) {
        const files = fs.readdirSync(this.tempDir);
        for (const file of files) {
          fs.unlinkSync(path.join(this.tempDir, file));
        }
        fs.rmdirSync(this.tempDir);
      }
    } catch (e) {
      // Ignore cleanup errors
    }
  }
}

/**
 * CLI entry point for video generation
 */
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
  } catch (error) {
    console.error('\n❌ Video generation failed');
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  generateVideo().catch(console.error);
}
