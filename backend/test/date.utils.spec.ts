import { toDateString, addDays, eachNight, nightsBetween, eachDateInclusive } from '../src/utils/date.utils';

describe('date.utils', () => {
  it('keeps calendar dates off UTC conversion', () => {
    expect(toDateString('2026-09-09')).toBe('2026-09-09');
    expect(addDays('2026-09-09', 1)).toBe('2026-09-10');
    expect(eachNight('2026-09-09', '2026-09-12')).toEqual(['2026-09-09', '2026-09-10', '2026-09-11']);
    expect(nightsBetween('2026-09-09', '2026-09-12')).toBe(3);
    expect(eachDateInclusive('2026-09-09', '2026-09-10')).toEqual(['2026-09-09', '2026-09-10']);
  });
});
