import { describe, expect, it } from 'vitest';
import {
  addYearToGiftDateText,
  enhanceGiftReceivedDateYears,
  findGiftReceivedDate,
  parseGiftReceivedDate,
} from './gift-date';

const now = new Date(2026, 6, 26, 12);

describe('gift received dates', () => {
  it('adds the current year to a Japanese month and day', () => {
    expect(addYearToGiftDateText('7月26日に受け取ったギフト', now)).toBe(
      '2026年7月26日に受け取ったギフト',
    );
  });

  it('uses the previous year when the month and day would be in the future', () => {
    expect(parseGiftReceivedDate('12月31日', now)).toEqual(
      new Date(2025, 11, 31),
    );
  });

  it('supports English month-first and day-first dates', () => {
    expect(addYearToGiftDateText('Gift received Jul 26', now)).toBe(
      'Gift received Jul 26, 2026',
    );
    expect(parseGiftReceivedDate('Gift received 25 Jul', now)).toEqual(
      new Date(2026, 6, 25),
    );
  });

  it('does not duplicate an existing year', () => {
    expect(addYearToGiftDateText('2024年7月26日', now)).toBe('2024年7月26日');
  });

  it('enhances the received date inside a real gift control without removing its sender link', () => {
    const root = document.createElement('div');
    root.innerHTML = `
      <section class="pending_gift" data-testid="gift-card">
        <div class="gift_controls">
          <p>7月26日に<a href="/profiles/123">inka</a>から提供</p>
        </div>
      </section>
    `;
    const gift = root.querySelector<HTMLElement>('.pending_gift')!;
    const sender = root.querySelector<HTMLAnchorElement>('.gift_controls a')!;

    enhanceGiftReceivedDateYears(root, now);

    expect(root.querySelector('.gift_controls p')).toHaveTextContent(
      '2026年7月26日にinkaから提供',
    );
    expect(sender).toHaveAttribute('href', '/profiles/123');
    expect(findGiftReceivedDate(gift, now)).toEqual(new Date(2026, 6, 26));
  });
});
