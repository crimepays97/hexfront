import { describe, expect, it, vi } from 'vitest';
import { BULK, HOLD, buyOrder, cardOfKey, createHold, keyLabel, refundOf } from '../public/tug-buy.js';
import { newTugMatch } from '../public/tug-match.js';
import { rtPreview } from '../public/rt.js';

describe('tug: buying many', () => {
  it('number keys follow the cards on the bar', () => {
    const cards = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k'];
    expect([cardOfKey('Digit1', cards), cardOfKey('Numpad2', cards), cardOfKey('Digit0', cards), cardOfKey('Minus', cards)]).toEqual(['a', 'b', 'j', 'k']);
    expect(cardOfKey('KeyA', cards)).toBeNull();
    expect([keyLabel(0, 'de'), keyLabel(9, 'de'), keyLabel(10, 'de'), keyLabel(10, 'en')]).toEqual(['1', '0', 'ß', '-']);
  });
  it('five at once takes as many as the money allows', () => {
    const { b, act } = newTugMatch({ bot: [] });
    b.money[0] = 40; // two cards of 18
    expect(act(0, buyOrder('uzi', false, true))).toBeNull();
    expect(rtPreview(b, 0).queue[0].uzi).toBe(2);
    expect(rtPreview(b, 0).money[0]).toBe(4);
    expect(act(0, buyOrder('uzi', true, true))).toBeNull(); // takes back the two there are
    expect(rtPreview(b, 0).queue[0].uzi).toBeUndefined();
    b.money[0] = 500;
    act(0, buyOrder('uzi', false, true));
    expect(rtPreview(b, 0).queue[0].uzi).toBe(BULK);
  });
  it('returns 30 %', () => {
    expect([refundOf(18), refundOf(300)]).toEqual([5.4, 90]);
  });
  it('repeats while held and stops on release', () => {
    vi.useFakeTimers();
    const hold = createHold(), fire = vi.fn();
    hold.start('x', fire);
    vi.advanceTimersByTime(HOLD.wait - 1);
    expect(fire).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1 + 2 * HOLD.every);
    expect(fire).toHaveBeenCalledTimes(3);
    hold.stop('other'); hold.stop('x');
    vi.advanceTimersByTime(1000);
    expect(fire).toHaveBeenCalledTimes(3);
    vi.useRealTimers();
  });
});
