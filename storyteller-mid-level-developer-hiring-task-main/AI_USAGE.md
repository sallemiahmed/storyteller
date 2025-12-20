# AI Usage Documentation

## AI Technologies Used in Production

This project uses AI at two levels:
1. **Development-time**: AI assistance during coding
2. **Runtime**: AI-powered features in the application

---

## Runtime AI Features

### 1. Gemini AI - Commentary Generation

**Purpose**: Generate engaging sports commentary for each story page

**Model**: `gemini-1.5-flash`

**Integration**: `src/narrated-video-generator.ts`

```typescript
const model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
const result = await model.generateContent(prompt);
```

**Prompt Strategy**:
```typescript
const prompt = `You are an enthusiastic sports commentator.
Generate a SHORT (2-3 sentences, max 15 seconds when spoken)
commentary for this football match highlight.
Be exciting but concise. Do not use hashtags or emojis.

Event: ${page.headline}
Minute: ${page.minute}'
Details: ${page.caption}`;
```

**Why Gemini Flash?**
- Fast response times (~1-2s per page)
- Cost-effective for short text generation
- Good understanding of sports context
- Reliable output quality

### 2. ElevenLabs - Text-to-Speech

**Purpose**: Convert AI-generated commentary to natural speech

**Voice**: Adam (`pNInz6obpgDQGcFmaJgB`) - professional narrator tone

**Integration**: `src/narrated-video-generator.ts`

```typescript
const options = {
  hostname: 'api.elevenlabs.io',
  path: `/v1/text-to-speech/${this.voiceId}`,
  method: 'POST',
  headers: {
    'Accept': 'audio/mpeg',
    'xi-api-key': this.elevenLabsKey
  }
};
```

**Voice Settings**:
```json
{
  "model_id": "eleven_monolingual_v1",
  "voice_settings": {
    "stability": 0.5,
    "similarity_boost": 0.75
  }
}
```

**Why ElevenLabs?**
- Natural-sounding speech
- Fast generation
- Easy API integration
- Multiple voice options

---

## Development-time AI Assistance

### 1. Project Scaffolding (~30% AI contribution)

**AI assisted with:**
- TypeScript configuration (`tsconfig.json`)
- Package.json structure and scripts
- Initial file/folder organization

**Human decisions:**
- Project architecture (generator vs validator separation)
- Which dependencies to include (AJV for validation)
- Build and run scripts

### 2. Type Definitions (~50% AI contribution)

**AI assisted with:**
- Generating TypeScript interfaces from JSON schema
- Boilerplate type exports

**Human decisions:**
- Discriminated unions for page types (`CoverPage | HighlightPage | InfoPage`)
- Which fields should be optional vs required
- Custom types like `ProcessedEvent` for internal logic

### 3. Regex Patterns (~60% AI contribution)

**AI assisted with:**
- Initial regex pattern suggestions for player name extraction
- Pattern syntax corrections

**Human decisions:**
- Final pattern design based on actual comment formats in data
- Edge case handling (names with hyphens like "Hyun-Jun")
- Fallback behavior when patterns don't match

### 4. CSS/Animations (~40% AI contribution)

**AI assisted with:**
- CSS gradient syntax examples
- Keyframe animation structure

**Human decisions:**
- Visual design (color palette, spacing, typography)
- Animation timing and easing functions
- Mobile-responsive breakpoints

### 5. Video Pipeline (~35% AI contribution)

**AI assisted with:**
- FFmpeg command syntax
- Puppeteer screenshot configuration

**Human decisions:**
- Pipeline architecture (Puppeteer + FFmpeg hybrid)
- Video specifications (resolution, FPS, duration)
- Transition effects and timing

---

## Prompts That Worked Well

### 1. Iterative Refinement
Instead of asking for complete solutions, work in small increments:
```
Bad:  "Build a complete story generator"
Good: "Generate TypeScript interfaces for this JSON structure: [paste schema]"
```

### 2. Provide Context
Including actual data samples produced better results:
```
Good: "Extract player name from this comment format:
       'Goal! Celtic 1, Kilmarnock 0. Johnny Kenny (Celtic) left footed shot...'"
```

### 3. Specific Questions Over Vague Requests
```
Bad:  "Make the viewer look good"
Good: "Create CSS for an Instagram Stories-style progress bar that fills over 5 seconds"
```

---

## Verification Steps

### Automated Checks
- **TypeScript compiler**: Catches type errors at build time
- **Schema validation**: AJV validates output against `story.schema.json`
- **Semantic validation**: Custom checks for image existence, valid minutes

### Manual Checks

| Check | Method | Result |
|-------|--------|--------|
| Story makes sense | Read generated JSON | Goals in correct order, scores accurate |
| Viewer renders correctly | Opened in Chrome, Safari, Firefox | All pages display properly |
| Navigation works | Tested tap/click/keyboard | Left/right/arrows all work |
| Mobile responsive | Chrome DevTools mobile emulation | Scales correctly |
| Auto-advance timing | Watched full story | 5-second intervals, smooth |
| AI commentary quality | Listen to narrated video | Natural, engaging tone |
| Voice sync | Watch video with audio | Audio matches page content |

### Edge Case Testing
- What if 0-0 draw? Subheadline adapts correctly
- What if no cards? Disciplinary page skipped
- What if image missing? Graceful gradient fallback
- What if AI fails? Fallback commentary used

---

## Cases Where AI Was NOT Used

### 1. Event Prioritization Logic
**Why human decision:**
This is the "product brain" of the project. Which events matter most? What makes a compelling story? These require:
- Domain knowledge of sports storytelling
- Understanding of user attention spans
- Product intuition about engagement

AI can't know that 17 free kicks should be excluded while 4 goals are essential.

### 2. Narrative Arc Design
**Why human decision:**
The decision to order pages as Cover → Goals (chronological) → Stats → Cards creates a story arc:
- Beginning (context)
- Middle (rising action with each goal)
- End (summary and tension)

This is creative direction, not code generation.

### 3. UX Timing Decisions
**Why human decision:**
- 5-second auto-advance (not 3 or 10)
- 0.5s animation duration (not 0.2 or 1.0)
- Progress bar height (3px)

These required testing and human judgment about what "feels right."

### 4. Trade-off Decisions
**Why human decision:**
- Include all 4 goals vs. only "important" ones
- Exclude near misses (post hits) to keep story concise
- Use vanilla JS over React for viewer

These involve weighing constraints, scope, and user needs.

---

## Productivity Impact

### Estimated Time Savings

| Task | With AI | Without AI | Savings |
|------|---------|------------|---------|
| TypeScript setup | 10 min | 30 min | 67% |
| Type definitions | 15 min | 45 min | 67% |
| Regex patterns | 10 min | 30 min | 67% |
| CSS animations | 20 min | 60 min | 67% |
| FFmpeg commands | 15 min | 45 min | 67% |
| **Total scaffolding** | **70 min** | **210 min** | **67%** |

### Where AI Didn't Save Time
- Product decisions: Still required deep thinking
- Debugging edge cases: Required domain knowledge
- Design polish: Required human judgment
- Testing: Still manual verification needed

---

## Cost Considerations

### Runtime API Costs (per story generation)

| Service | Usage | Estimated Cost |
|---------|-------|----------------|
| Gemini AI | ~7 prompts × ~100 tokens | ~$0.001 |
| ElevenLabs | ~500 characters × 7 pages | ~$0.02 |
| **Total per story** | | **~$0.02** |

### Free Tier Limits
- Gemini: 60 requests/minute, generous free tier
- ElevenLabs: 10,000 characters/month free

---

## Transparency Statement

This document honestly represents how AI tools were used in this project:

- **AI was a tool, not a replacement**: All strategic decisions were human-made
- **Code was reviewed and refined**: Not blindly copy-pasted
- **Testing was manual**: AI can't verify UX quality
- **Documentation is authentic**: This reflection is genuine analysis
- **Runtime AI is optional**: Core functionality works without API keys

The goal was to use AI efficiently for repetitive tasks while applying human judgment where it matters most.
