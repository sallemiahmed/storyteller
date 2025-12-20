# AI Usage Documentation

## Tools Used
- **Claude Sonnet 4.5** (via Claude.ai interface)
- **Model**: Claude's latest model with code generation capabilities

## How AI Helped

### 1. Initial Setup & Boilerplate (30% AI, 70% Human)
**What AI Did:**
- Generated TypeScript configuration
- Created package.json structure
- Set up project directories

**What I Did:**
- Reviewed and adjusted configurations for this specific project
- Made decisions about project structure
- Added custom npm scripts

**Why This Approach:**
Boilerplate is repetitive and error-prone. AI ensures consistency while I focus on architecture decisions.

### 2. Type Definitions (60% AI, 40% Human)
**What AI Did:**
- Generated initial type interfaces from JSON schema
- Created helper types for events

**What I Did:**
- Refined types based on actual data structure
- Added discriminated unions for page types
- Fixed schema mismatch issues (pack_id vs story_id)

**Why This Approach:**
AI excels at converting schemas to types but needs human validation against real data.

### 3. Core Generator Logic (20% AI, 80% Human)
**What AI Did:**
- Suggested regex patterns for player name extraction
- Helped with array filtering syntax

**What I Did:**
- Designed the narrative selection algorithm
- Implemented the scoring and categorization logic
- Created the subheadline generation based on score differential
- Decided which events to include/exclude

**Why This Approach:**
This is the "brain" of the project - the product decisions are uniquely human. AI helped with syntax, but strategy was mine.

### 4. Story Viewer UI (40% AI, 60% Human)
**What AI Did:**
- Generated initial HTML structure
- Provided CSS gradient examples
- Suggested animation keyframe syntax

**What I Did:**
- Designed the Instagram-like UX
- Implemented tap-zone navigation
- Created the progress bar logic
- Tuned animations and transitions
- Added keyboard and touch support

**Why This Approach:**
UI/UX design requires taste and user empathy. AI provided technical scaffolding; I provided the experience design.

### 5. Validation & Error Handling (50% AI, 50% Human)
**What AI Did:**
- Suggested AJV library
- Generated basic validation structure

**What I Did:**
- Debugged schema validation issues
- Added graceful error handling
- Implemented fallback behaviors

**Why This Approach:**
Debugging often requires iterative problem-solving where AI and human work together.

## Techniques That Worked Well

### 1. Iterative Refinement
Instead of asking AI to "build the whole thing," I:
- Broke the project into logical components
- Got AI assistance on one component at a time
- Tested each piece before moving on

**Result**: Higher quality, easier debugging

### 2. Specific, Contextual Prompts
Bad prompt: "Make a story generator"
Good prompt: "Create a TypeScript class that extracts goal events from this JSON structure and formats them with player names extracted from the comment field"

**Result**: More useful, targeted code

### 3. Code Review Loop
I treated AI output as a "junior developer's first draft":
1. AI generates code
2. I review for correctness and style
3. I refactor or request improvements
4. Repeat until polished

**Result**: Production-quality code with human oversight

### 4. Documentation Assistance
AI helped structure my thinking in this doc and DECISIONS.md, but all strategic decisions and product insights are mine.

## Where I Chose NOT to Use AI

1. **Product Strategy**: What makes a good story? Which events matter?
2. **Narrative Design**: How to present the score? What tone to use?
3. **UX Decisions**: Navigation patterns, timing, visual hierarchy
4. **Architecture**: Overall project structure and component boundaries

**Rationale**: These are the differentiating factors that show product intuition and senior-level thinking.

## Productivity Impact

### Time Comparison (Estimated)
- **With AI**: ~4-5 hours total
- **Without AI**: ~8-10 hours (2x slower)

### Where AI Saved Time
- TypeScript setup: 30 minutes → 5 minutes
- Boilerplate generation: 1 hour → 15 minutes
- Syntax lookup: Continuous small saves
- Initial HTML/CSS structure: 1 hour → 20 minutes

### Where AI Didn't Help Much
- Product decisions: Still required deep thinking
- Debugging edge cases: Required domain knowledge
- Design polish: Required human taste

## Learnings

### What Worked
- Using AI for scaffolding and structure
- Treating AI as a pair programmer, not a replacement
- Maintaining human oversight on all decisions

### What Didn't Work
- Asking for complex, multi-step solutions in one prompt
- Accepting AI code without reviewing
- Using AI for creative/strategic decisions

## Transparency

This document itself was written by me with AI assistance:
- I outlined the structure and key points
- AI helped format and expand certain sections
- I reviewed and edited for accuracy

**Final output**: Collaborative, but strategically directed by human intent.

## Recommendation

For coding tasks like this:
1. **Use AI for**: Boilerplate, syntax, common patterns, documentation structure
2. **Use Human for**: Strategy, product decisions, architecture, user experience
3. **Use Both for**: Debugging, refactoring, validation

The key is knowing which tool (AI or human) is better for each specific task.
