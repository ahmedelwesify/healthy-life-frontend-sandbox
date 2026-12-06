import { TestBed } from '@angular/core/testing';

import { TranslationService } from '../../services/translation.service';
import { Sleep } from './sleep';

describe('Sleep calculations', () => {
  let translation: TranslationService;

  function create(): Sleep {
    return TestBed.createComponent(Sleep).componentInstance;
  }

  function isoDaysAgo(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() - days);
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [Sleep] });
    translation = TestBed.inject(TranslationService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('calculates duration within the same day', () => {
    const component = create();

    expect(component.calculateDuration('01:00', '07:30')).toBe(6.5);
  });

  it('calculates duration across midnight', () => {
    const component = create();

    expect(component.calculateDuration('23:00', '07:00')).toBe(8);
  });

  it('returns 0 for equal or invalid times', () => {
    const component = create();

    expect(component.calculateDuration('08:00', '08:00')).toBe(0);
    expect(component.calculateDuration('25:00', '07:00')).toBe(0);
    expect(component.calculateDuration('', '07:00')).toBe(0);
  });

  it('uses 8 hours as the default goal and reads the profile goal', () => {
    expect(create().sleepGoal).toBe(8);

    localStorage.setItem('healthyLifeGoals', JSON.stringify({ sleepGoal: 7 }));
    expect(create().sleepGoal).toBe(7);
  });

  it('falls back to 8 hours for a broken goal', () => {
    localStorage.setItem('healthyLifeGoals', JSON.stringify({ sleepGoal: -3 }));

    expect(create().sleepGoal).toBe(8);
  });

  it('saves a record, updates the stats and stores it', () => {
    const component = create();
    component.sleepDate = isoDaysAgo(0);
    component.sleepTime = '23:00';
    component.wakeTime = '07:00';

    component.saveSleep();

    expect(component.formError).toBe('');
    expect(component.totalRecords).toBe(1);
    expect(component.averageDuration).toBe(8);
    expect(component.goalProgress).toBe(100);
    const stored = JSON.parse(localStorage.getItem('healthy-life-sleep-records') ?? '[]');
    expect(stored.length).toBe(1);
  });

  it('restores saved records in a new component', () => {
    const first = create();
    first.sleepDate = isoDaysAgo(1);
    first.saveSleep();

    expect(create().totalRecords).toBe(1);
  });

  it('refuses a future date', () => {
    const component = create();
    component.sleepDate = isoDaysAgo(-2);

    component.saveSleep();

    expect(component.formError).toBe(translation.translate('sleepErrorFuture'));
    expect(component.totalRecords).toBe(0);
  });

  it('refuses a second record for the same day', () => {
    const component = create();
    component.sleepDate = isoDaysAgo(0);
    component.saveSleep();

    component.sleepTime = '22:00';
    component.saveSleep();

    expect(component.formError).toBe(translation.translate('sleepErrorDuplicate'));
    expect(component.totalRecords).toBe(1);
  });

  it('refuses a duration over 16 hours or zero', () => {
    const component = create();
    component.sleepDate = isoDaysAgo(0);
    component.sleepTime = '01:00';
    component.wakeTime = '18:00';

    component.saveSleep();

    expect(component.formError).toBe(translation.translate('sleepErrorDuration'));
  });

  it('averages several days and deletes a record', () => {
    const component = create();
    let now = 2_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now++);
    component.sleepDate = isoDaysAgo(0);
    component.sleepTime = '23:00';
    component.wakeTime = '05:00';
    component.saveSleep();
    component.sleepDate = isoDaysAgo(1);
    component.sleepTime = '23:00';
    component.wakeTime = '07:00';
    component.saveSleep();

    expect(component.averageDuration).toBe(7);

    vi.spyOn(window, 'confirm').mockReturnValue(true);
    component.deleteRecord(component.records[0].id);

    expect(component.totalRecords).toBe(1);
  });

  it('ignores invalid saved records', () => {
    localStorage.setItem(
      'healthy-life-sleep-records',
      JSON.stringify([{ id: 1, date: 'x', sleepTime: '23:00', wakeTime: '07:00', duration: 8, quality: 'Good' }]),
    );

    expect(create().totalRecords).toBe(0);
  });
});
