/**
 * Storyteller Match Events Generator
 *
 * CLI tool that transforms raw match events into an engaging story format.
 *
 * Usage: npm start
 * Output: out/story.json
 */

import * as fs from 'fs';
import * as path from 'path';
import { MatchData } from './types';
import { StoryGenerator } from './generator';
import { StoryValidator } from './validator';

// Configuration
const INPUT_PATH = path.join(__dirname, '..', 'data', 'match_events.json');
const OUTPUT_PATH = path.join(__dirname, '..', 'out', 'story.json');

function main(): void {
  console.log('🏟️  Storyteller Match Events Generator');
  console.log('=' .repeat(50));

  // Step 1: Load match data
  console.log('\n📂 Loading match events...');
  if (!fs.existsSync(INPUT_PATH)) {
    console.error(`❌ Input file not found: ${INPUT_PATH}`);
    process.exit(1);
  }

  const rawData = fs.readFileSync(INPUT_PATH, 'utf-8');
  const matchData: MatchData = JSON.parse(rawData);

  const eventCount = matchData.messages[0]?.message?.length || 0;
  console.log(`   Found ${eventCount} events`);
  console.log(`   Match: ${matchData.matchInfo.description}`);

  // Step 2: Generate story
  console.log('\n⚙️  Generating story...');
  const generator = new StoryGenerator(matchData);
  const story = generator.generate();

  console.log(`   Generated ${story.pages.length} pages:`);
  for (const page of story.pages) {
    if (page.type === 'cover') {
      console.log(`   - Cover: ${page.headline}`);
    } else if (page.type === 'highlight') {
      console.log(`   - ${page.minute}' Highlight: ${page.headline}`);
    } else {
      console.log(`   - Info: ${page.headline}`);
    }
  }

  // Step 3: Validate
  console.log('\n✅ Validating...');
  const validator = new StoryValidator();

  const schemaResult = validator.validate(story);
  if (!schemaResult.valid) {
    console.error('❌ Schema validation failed:');
    schemaResult.errors.forEach(err => console.error(`   - ${err}`));
    process.exit(1);
  }
  console.log('   Schema validation: PASSED');

  const semanticResult = validator.validateSemantics(story);
  if (!semanticResult.valid) {
    console.warn('⚠️  Semantic validation warnings:');
    semanticResult.errors.forEach(err => console.warn(`   - ${err}`));
  } else {
    console.log('   Semantic validation: PASSED');
  }

  // Step 4: Write output
  console.log('\n💾 Writing output...');

  // Ensure output directory exists
  const outDir = path.dirname(OUTPUT_PATH);
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(story, null, 2));
  console.log(`   Saved to: ${OUTPUT_PATH}`);

  // Summary
  console.log('\n' + '=' .repeat(50));
  console.log('📊 Summary:');
  console.log(`   Final Score: ${story.metrics?.final_score.home} - ${story.metrics?.final_score.away}`);
  console.log(`   Total Goals: ${story.metrics?.total_goals}`);
  console.log(`   Yellow Cards: ${story.metrics?.yellow_cards}`);
  console.log(`   Total Pages: ${story.pages.length}`);
  console.log('\n✨ Story generation complete!');
  console.log('   View in browser: npm run serve → http://localhost:8080/preview/');
}

// Run
main();
