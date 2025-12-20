# Design Decisions

## Architecture

### Technology Choice: TypeScript + Vanilla JS
- **TypeScript for Generator**: Strong typing ensures correctness, easier to maintain
- **Vanilla JS for Viewer**: Zero build step, instant preview, lightweight
- **Rationale**: Balance between developer experience and user simplicity

## Story Generation Strategy

### Content Selection Philosophy
The goal was to create a **compelling narrative**, not just dump all events. Key decisions:

1. **Cover Page First**: Immediate context with final score and tone-setting subheadline
2. **All Goals Included**: Goals are the "hero moments" - users care most about these
3. **Stats Summary**: Provides context beyond just goals
4. **Disciplinary Info**: Adds narrative depth when cards were issued

### What I Excluded
- Minor fouls (too noisy)
- Every corner kick (repetitive)
- Routine substitutions (unless impactful)
- Technical minutiae (offside calls, routine saves)

**Rationale**: Instagram stories work because they're concise and impactful. Too much detail kills engagement.

### Event Ordering
Goals are presented in **chronological order** (not reverse):
- Builds narrative tension
- Mirrors how the match unfolded
- Users can follow the story progression

## Visual Design

### Story Viewer Approach
Modeled after **Instagram/Snapchat Stories** because:
- Users are already familiar with this interface
- Proven engagement pattern (tap to navigate)
- Auto-advancing creates flow
- Mobile-first design

### Key UX Decisions
1. **5-second auto-advance**: Long enough to read, short enough to maintain pace
2. **Tap zones**: Natural navigation (left = back, right = next)
3. **Progress bars**: Clear indication of position in story
4. **Smooth transitions**: Professional feel without being distracting
5. **Keyboard support**: Arrow keys for desktop testing

### Visual Hierarchy
- **Headlines**: Large, bold, immediate impact
- **Captions**: Supporting detail
- **Badges**: Minute markers and explanations for quick scanning

## Technical Decisions

### Image Assignment
Images weren't mapped to specific events in the data, so I:
- Assigned them in rotation to goal highlights
- Used gradient backgrounds for non-goal pages
- **Rationale**: Maintains visual consistency, every page feels polished

### Validation Approach
Implemented JSON Schema validation to ensure output correctness:
- Catches structure errors early
- Documents the contract
- Future-proofs for schema changes

### Error Handling
- Graceful fallbacks for missing images
- Clear error messages in viewer
- **Rationale**: Storyteller powers live sports apps - reliability is critical

## Product Thinking

### What Makes a Good Story?
1. **Clear beginning, middle, end** (cover → highlights → summary)
2. **Emotional arc** (goals create excitement)
3. **Context** (stats provide depth)
4. **Brevity** (7 pages is digestible, not overwhelming)

### Scalability Considerations
This approach works for:
- Any score line (0-0 to 10-9)
- Any sport (just adjust terminology)
- Different narrative styles (dominant win vs close match)

The subheadline generation adapts based on score differential, making each story feel custom.

## Future Enhancements
If I had more time, I would add:
1. **Player images**: More visual interest
2. **Video clips**: True highlights (this is called "Storyteller" after all!)
3. **Share functionality**: Social media integration
4. **Analytics tracking**: Which pages get most engagement
5. **Customization**: Team colors, branding
6. **A/B testing**: Different narrative styles

## Testing Strategy
- Manual testing across score scenarios
- Schema validation for correctness
- Cross-browser compatibility (Chrome, Safari, Firefox)
- Mobile responsiveness

## Conclusion
Every decision was made with two questions in mind:
1. Would this improve the user experience?
2. Does this reflect how Storyteller's SDK would need to work in production?

The result is a production-grade foundation that balances technical excellence with product intuition.
