/**
 * Image Generator - Creates PNG images from story using Puppeteer
 * Generates high-quality screenshots of each story page
 */

import * as fs from 'fs';
import * as path from 'path';
import puppeteer, { Browser, Page } from 'puppeteer';
import { StoryPack, StoryPage } from './types';

const OUTPUT_WIDTH = 320;
const OUTPUT_HEIGHT = 570;

export class ImageGenerator {
  private story: StoryPack;
  private outputDir: string;
  private browser: Browser | null = null;
  private page: Page | null = null;

  constructor(story: StoryPack, outputDir: string) {
    this.story = story;
    this.outputDir = outputDir;
  }

  public async generate(): Promise<string[]> {
    console.log('\n🖼️  Image Generator Starting...');
    console.log('   Using Puppeteer for high-quality screenshots');

    const imagesDir = path.join(this.outputDir, 'images');
    if (!fs.existsSync(imagesDir)) {
      fs.mkdirSync(imagesDir, { recursive: true });
    }

    const generatedImages: string[] = [];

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
        deviceScaleFactor: 2 // 2x resolution for crisp images
      });

      // Load the video frame template (same CSS as static version)
      const templatePath = path.join(__dirname, '..', 'preview', 'video-frame.html');
      const templateUrl = `file://${templatePath.replace(/\\/g, '/')}`;
      await this.page.goto(templateUrl, { waitUntil: 'networkidle0' });

      // Generate images for each page
      console.log('   Creating images...');
      for (let i = 0; i < this.story.pages.length; i++) {
        const pageData = this.story.pages[i];
        const pageNum = (i + 1).toString().padStart(2, '0');
        const filename = `page-${pageNum}-${pageData.type}.png`;
        const imagePath = path.join(imagesDir, filename);

        console.log(`   - Image ${i + 1}/${this.story.pages.length}: ${filename}`);
        await this.createImage(pageData, imagePath);
        generatedImages.push(imagePath);
      }

      // Close browser
      await this.browser.close();
      this.browser = null;

      console.log(`   ✅ Images saved to: ${imagesDir}`);
      return generatedImages;

    } catch (error) {
      console.error('   ❌ Error:', error);
      if (this.browser) {
        await this.browser.close();
      }
      throw error;
    }
  }

  private async createImage(pageData: StoryPage, outputPath: string): Promise<void> {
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
      path: outputPath,
      type: 'png'
    });
  }
}

export async function generateImages(): Promise<void> {
  const storyPath = path.join(__dirname, '..', 'out', 'story.json');
  const outputDir = path.join(__dirname, '..', 'out');

  if (!fs.existsSync(storyPath)) {
    console.error('❌ story.json not found. Run "npm start" first.');
    process.exit(1);
  }

  const story: StoryPack = JSON.parse(fs.readFileSync(storyPath, 'utf-8'));
  const generator = new ImageGenerator(story, outputDir);

  try {
    const images = await generator.generate();
    console.log(`\n✨ Image generation complete! Created ${images.length} images.`);
  } catch {
    console.error('\n❌ Image generation failed');
    process.exit(1);
  }
}

if (require.main === module) {
  generateImages().catch(console.error);
}
