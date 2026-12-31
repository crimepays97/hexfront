import { describe, expect, it } from 'vitest';
import { DRAFT_MS, DRAFT_REVEAL_MS, DRAFT_ROUNDS, draftPick, draftTimeout, newDraft } from '../public/tug-draft.js';

describe('the reveal of a draft round', () => {
  it('stays at least 4 s and the time of the next round starts after it', () => {
    expect(DRAFT_REVEAL_MS).toBeGreaterThanOrEqual(4000);
    let d = newDraft(5, null, 0);
    expect(d.until).toBe(DRAFT_MS); // the first round has no reveal before it
    d = draftPick(draftPick(d, 0, 0, 0, 100)!, 1, 0, 1, 200)!;
    expect(d.until - 200).toBe(DRAFT_REVEAL_MS + DRAFT_MS);
    expect(draftTimeout(d, 200 + DRAFT_MS)).toBeNull();
    expect(draftTimeout(d, d.until)!.picks).toHaveLength(2);
  });
  it('leaves no time behind the last round', () => {
    let d = newDraft(5, null, 0);
    for (let i = 0; i < DRAFT_ROUNDS; i++) d = draftTimeout(d, d.until)!;
    expect(d.done).toBe(true);
    expect(d.until).toBe(0);
  });
});
