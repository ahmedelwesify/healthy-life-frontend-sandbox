import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Analytics } from './analytics';

function dateKey(offsetDays: number): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - offsetDays);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function food(name: string, calories: number, protein: number, carbs: number, fat: number, loggedAt: string) {
  return {
    id: `food-${name}-${loggedAt}`,
    foodId: `f-${name}`,
    name,
    brand: 'test',
    image: null,
    quantity: 1,
    meal: 'Lunch',
    nutrients: { calories, protein, carbs, fat, fiber: null, sugar: null },
    loggedAt,
  };
}

describe('Analytics', () => {
  let fixture: ComponentFixture<Analytics>;
  let component: Analytics;

  function create(): void {
    fixture = TestBed.createComponent(Analytics);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [Analytics],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create', () => {
    create();

    expect(component).toBeTruthy();
  });

  it('shows empty summaries when nothing has been logged', () => {
    create();

    expect(component.days.length).toBe(7);
    expect(component.summary.daysWithMeals).toBe(0);
    expect(component.summary.avgCalories).toBe(0);
    expect(component.summary.waterAvgMl).toBe(0);
    expect(component.summary.sleepAvgHours).toBeNull();
    expect(component.summary.daysTracked).toBe(0);
    expect(component.calorieSegments.length).toBe(0);
    expect(component.hasMacroData).toBe(false);
  });

  it('aggregates the entries logged for each day', () => {
    localStorage.setItem(
      'healthy-life-nutrition-log-v1',
      JSON.stringify([
        food('Rice', 500, 10, 90, 5, dateKey(0)),
        food('Chicken', 300, 40, 0, 8, dateKey(0)),
        food('Old meal', 900, 20, 60, 20, dateKey(10)),
      ])
    );

    localStorage.setItem(
      `healthyLifeWaterEntries_${dateKey(0)}`,
      JSON.stringify([
        { id: 1, amountMl: 1200, createdAt: '09:00' },
        { id: 2, amountMl: 800, createdAt: '13:00' },
      ])
    );

    localStorage.setItem(
      'healthy-life-sleep-records',
      JSON.stringify([
        { id: 1, sleepTime: '23:00', wakeTime: '06:30', duration: 7.5, date: dateKey(0), quality: 'good' },
      ])
    );

    localStorage.setItem(
      'healthyLifeCardioActivities',
      JSON.stringify([{ id: 1, exerciseName: 'Run', duration: 30, distance: 4, calories: 300, date: dateKey(0) }])
    );

    localStorage.setItem('healthyLifeGoals', JSON.stringify({ waterGoal: 2, sleepGoal: 8 }));

    create();

    const today = component.days[component.days.length - 1];

    expect(today.calories).toBe(800);
    expect(today.mealsLogged).toBe(2);
    expect(today.waterMl).toBe(2000);
    expect(today.sleepHours).toBe(7.5);
    expect(today.cardioMinutes).toBe(30);
    expect(today.habitsLogged).toBe(4);

    expect(component.summary.avgCalories).toBe(800);
    expect(component.summary.daysWithMeals).toBe(1);
    expect(component.summary.waterGoalDays).toBe(1);
    expect(component.summary.waterGoalPct).toBe(14);
    expect(component.summary.sleepNights).toBe(1);
    expect(component.summary.cardioTotalMinutes).toBe(30);
    expect(component.summary.daysTracked).toBe(1);
    expect(component.hasMacroData).toBe(true);
  });

  it('excludes entries older than the selected range', () => {
    localStorage.setItem(
      'healthy-life-nutrition-log-v1',
      JSON.stringify([food('Old meal', 900, 20, 60, 20, dateKey(10))])
    );

    create();

    expect(component.summary.daysWithMeals).toBe(0);
    expect(component.summary.highestCalories).toBe(0);
  });

  it('switches between the 7 and 30 day ranges', () => {
    localStorage.setItem(
      'healthy-life-nutrition-log-v1',
      JSON.stringify([food('Meal', 600, 20, 60, 20, dateKey(20))])
    );

    create();

    expect(component.rangeDays).toBe(7);
    expect(component.days.length).toBe(7);
    expect(component.summary.daysWithMeals).toBe(0);

    component.setRange(30);

    expect(component.days.length).toBe(30);
    expect(component.summary.daysWithMeals).toBe(1);

    component.setRange(7);

    expect(component.days.length).toBe(7);
  });

  it('leaves a gap in the calorie line for days without meals', () => {
    localStorage.setItem(
      'healthy-life-nutrition-log-v1',
      JSON.stringify([
        food('Meal', 600, 20, 60, 20, dateKey(4)),
        food('Meal', 700, 20, 60, 20, dateKey(0)),
      ])
    );

    create();

    expect(component.calorieSegments.length).toBe(2);
    expect(component.calorieSegments[0].line.startsWith('M')).toBe(true);
    expect(component.calorieSegments[0].area).toBe('');
    expect(component.calorieDots.length).toBe(2);
    expect(component.calorieGrid.length).toBe(5);
  });

  it('builds one connected segment when every day has meals', () => {
    const log = [0, 1, 2, 3, 4, 5, 6].map(offset =>
      food(`Meal ${offset}`, 500 + offset * 10, 20, 60, 20, dateKey(offset))
    );

    localStorage.setItem('healthy-life-nutrition-log-v1', JSON.stringify(log));

    create();

    expect(component.calorieSegments.length).toBe(1);
    expect(component.calorieSegments[0].area.length).toBeGreaterThan(0);
    expect(component.calorieDots.length).toBe(7);
  });

  it('compares the selected period with the one before it', () => {
    const log = [
      food('This week', 1000, 20, 60, 20, dateKey(0)),
      food('Last week', 500, 20, 60, 20, dateKey(8)),
    ];

    localStorage.setItem('healthy-life-nutrition-log-v1', JSON.stringify(log));

    create();

    expect(component.summary.avgCalories).toBe(1000);
    expect(component.previousSummary.avgCalories).toBe(500);
    expect(component.calorieChangePct).toBe(100);
    expect(component.formatPercent(component.calorieChangePct)).toBe('+100%');
  });

  it('records the profile weight once per day', () => {
    localStorage.setItem('healthyLifeProfile', JSON.stringify({ currentWeightKg: 82.4 }));

    create();

    const stored = JSON.parse(localStorage.getItem('healthy-life-weight-history-v1') ?? '[]');

    expect(stored.length).toBe(1);
    expect(stored[0].weightKg).toBe(82.4);
    expect(component.currentWeightKg).toBe(82.4);
    expect(component.weightChangeKg).toBeNull();
    expect(component.weightPoints.length).toBe(1);
  });

  it('charts weight when two days are recorded', () => {
    localStorage.setItem('healthyLifeProfile', JSON.stringify({ currentWeightKg: 80 }));
    localStorage.setItem(
      'healthy-life-weight-history-v1',
      JSON.stringify([
        { date: dateKey(5), weightKg: 82.5 },
        { date: dateKey(2), weightKg: 81.4 },
      ])
    );

    create();

    expect(component.weightPoints.length).toBe(3);
    expect(component.weightChangeKg).toBe(-2.5);
    expect(component.weightSegments.length).toBe(1);
    expect(component.weightGrid.length).toBe(5);
    expect(component.weightMax).toBeGreaterThan(component.weightMin);
  });

  it('does not duplicate today\'s weight snapshot', () => {
    localStorage.setItem('healthyLifeProfile', JSON.stringify({ currentWeightKg: 80 }));

    create();
    create();

    const stored = JSON.parse(localStorage.getItem('healthy-life-weight-history-v1') ?? '[]');

    expect(stored.length).toBe(1);
  });

  it('counts habit levels per day', () => {
    localStorage.setItem(
      `healthyLifeWaterEntries_${dateKey(1)}`,
      JSON.stringify([{ id: 1, amountMl: 500, createdAt: '10:00' }])
    );

    create();

    const yesterday = component.days[component.days.length - 2];

    expect(component.habitLevel(yesterday)).toBe(1);
    expect(component.habitLevel(component.days[0])).toBe(0);
  });

  it('keeps the water scale above both the goal and the biggest day', () => {
    localStorage.setItem('healthyLifeGoals', JSON.stringify({ waterGoal: 2 }));
    localStorage.setItem(
      `healthyLifeWaterEntries_${dateKey(0)}`,
      JSON.stringify([{ id: 1, amountMl: 3000, createdAt: '10:00' }])
    );

    create();

    expect(component.waterMax).toBeGreaterThanOrEqual(3000);
    expect(component.waterGoalBottom).toBeGreaterThan(0);
    expect(component.waterGoalBottom).toBeLessThanOrEqual(100);
    expect(component.waterBarHeight(component.days[6])).toBeGreaterThan(0);
  });

  it('uses a narrower chart viewBox on small screens', () => {
    create();

    const wide = component.chart.width;

    component.isCompact = true;

    expect(component.chart.width).toBeLessThan(wide);
    expect(component.chart.height).toBeGreaterThan(0);
  });

  it('handles malformed storage without throwing', () => {
    localStorage.setItem('healthy-life-nutrition-log-v1', 'not-json');
    localStorage.setItem('healthy-life-sleep-records', '{"a":1}');
    localStorage.setItem('healthyLifeCardioActivities', 'null');

    create();

    expect(component.days.length).toBe(7);
    expect(component.summary.daysWithMeals).toBe(0);
  });
});
