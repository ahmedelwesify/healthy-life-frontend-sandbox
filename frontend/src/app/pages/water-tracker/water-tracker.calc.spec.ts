import { TestBed } from '@angular/core/testing';

import { TranslationService } from '../../services/translation.service';
import { WaterTracker } from './water-tracker';

describe('WaterTracker calculations', () => {
  let translation: TranslationService;

  function create(): WaterTracker {
    const component = TestBed.createComponent(WaterTracker).componentInstance;
    component.ngOnInit();
    return component;
  }

  function dateKey(date: Date): string {
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${m}-${d}`;
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [WaterTracker] });
    translation = TestBed.inject(TranslationService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('uses 2500 ml as the default goal', () => {
    const component = create();

    expect(component.dailyGoalMl).toBe(2500);
    expect(component.consumedMl).toBe(0);
    expect(component.remainingMl).toBe(2500);
    expect(component.progressPercentage).toBe(0);
  });

  it('reads the goal in liters from the saved goals', () => {
    localStorage.setItem('healthyLifeGoals', JSON.stringify({ waterGoal: 3 }));

    const component = create();

    expect(component.dailyGoalMl).toBe(3000);
  });

  it('adds water and updates consumed, remaining and percentage', () => {
    const component = create();

    component.addWater(500);

    expect(component.consumedMl).toBe(500);
    expect(component.remainingMl).toBe(2000);
    expect(component.progressPercentage).toBe(20);
    expect(component.todayEntries.length).toBe(1);
  });

  it('caps the percentage at 100 and remaining at 0', () => {
    const component = create();

    component.addWater(2000);
    component.addWater(1000);

    expect(component.consumedMl).toBe(3000);
    expect(component.remainingMl).toBe(0);
    expect(component.progressPercentage).toBe(100);
  });

  it('rejects zero, negative and fractional amounts', () => {
    const component = create();

    component.addWater(0);
    expect(component.errorMessage).toBe(translation.translate('waterErrorAmount'));

    component.addWater(-5);
    expect(component.errorMessage).toBe(translation.translate('waterErrorAmount'));

    component.addWater(10.5);
    expect(component.errorMessage).toBe(translation.translate('waterErrorWholeNumber'));
    expect(component.consumedMl).toBe(0);
  });

  it('saves entries and restores them in a new component', () => {
    const first = create();
    first.addWater(250);
    first.addWater(150);

    const second = create();

    expect(second.consumedMl).toBe(400);
    expect(second.todayEntries.length).toBe(2);
  });

  it('deletes an entry and recalculates', () => {
    const component = create();
    let now = 1_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now++);
    component.addWater(250);
    component.addWater(500);
    const id = component.todayEntries[0].id;

    component.deleteEntry(id);

    expect(component.consumedMl).toBe(500);
    expect(component.todayEntries.length).toBe(1);
  });

  it('builds a 7 day history that includes yesterday and today', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    localStorage.setItem(
      `healthyLifeWaterEntries_${dateKey(yesterday)}`,
      JSON.stringify([{ id: 1, amountMl: 1000, createdAt: yesterday.toISOString() }]),
    );

    const component = create();
    component.addWater(500);

    expect(component.weeklyHistory.length).toBe(7);
    expect(component.weeklyHistory[5].totalMl).toBe(1000);
    expect(component.weeklyHistory[6].totalMl).toBe(500);
  });

  it('ignores broken saved data', () => {
    localStorage.setItem(`healthyLifeWaterEntries_${dateKey(new Date())}`, '{broken');

    const component = create();

    expect(component.consumedMl).toBe(0);
  });
});
