import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { TranslationService } from '../../services/translation.service';
import { Nutrition } from './nutrition';

describe('Nutrition meal plan API', () => {
  let component: Nutrition;
  let fixture: ReturnType<typeof TestBed.createComponent<Nutrition>>;
  let http: HttpTestingController;
  let translation: TranslationService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [Nutrition],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    translation = TestBed.inject(TranslationService);
    fixture = TestBed.createComponent(Nutrition);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
    translation.setLanguage('en');
  });

  it('treats a 404 as the clean no-plan state', () => {
    fixture.detectChanges();
    const request = http.expectOne(req => req.url.endsWith('/api/nutrition/meal-plan'));
    request.flush({ message: 'not found' }, { status: 404, statusText: 'Not Found' });
    expect(component.generated).toBe(false);
    expect(component.plan).toEqual([]);
    expect(component.planError).toBe('');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(translation.translate('nutritionGeneratePlan'));
    expect(fixture.nativeElement.textContent).not.toContain(translation.translate('nutritionApiError'));
  });

  it('flattens the confirmed nested server plan, prefers returned totals, and shows its notice', () => {
    fixture.detectChanges();
    const request = http.expectOne(req => req.url.endsWith('/api/nutrition/meal-plan'));
    request.flush({ succeeded: true, message: 'ok', error: null, data: {
      targetCalories: 3299, plannedCalories: 818.5, notice: 'خطة تجريبية',
      createdAt: '2026-12-06T16:53:18', consumedCalories: 0, remainingCalories: 3299,
      proteinConsumed: 0, carbsConsumed: 0, fatConsumed: 0,
      proteinTarget: 224, carbsTarget: 395, fatTarget: 92,
      meals: [{ mealType: 'Breakfast', scheduledTime: '08:00', remindMe: false,
        totalCalories: 156, items: [{ id: 31, foodItemId: 13, foodName: 'Apple',
          quantityInGrams: 300, calories: 156, protein: 0.9, carbs: 42, fat: 0.6, isEaten: false }] }],
    } });
    expect(component.plan).toEqual([{ id: 31, meal: 'Breakfast', time: '08:00', food: 'Apple',
      quantity: 300, calories: 156, protein: 0.9, carbs: 42, fat: 0.6, eaten: false }]);
    expect(component.generated).toBe(true);
    expect(component.dailyTarget).toBe(3299);
    expect(component.proteinTarget).toBe(224);
    expect(component.consumedCalories).toBe(0);
    expect(component.caloriesRemaining).toBe(3299);
    expect(component.planNotice).toBe('خطة تجريبية');
    expect(localStorage.getItem('healthy-life-nutrition-plan-v1')).toContain('"notice":"خطة تجريبية"');
  });

  it('posts selected backend IDs without date or userId and reports 400/415 clearly', async () => {
    component.favoriteBreakfast = ['Eggs', 'Bread'];
    component.favoriteLunch = ['Chicken', 'Rice'];
    component.favoriteDinner = ['Eggs', 'Potatoes'];
    component.favoriteSnack = ['Bananas', 'Yogurt'];
    component.profile = {
      dateOfBirth: '2004-09-20', heightCm: 180, currentWeightKg: 80,
      targetWeightKg: 75, gender: 1, activityLevel: 3, goal: 1,
    };
    component.planLoading = false;
    const pending = component.generatePlan();
    await Promise.resolve();
    const getPlan = http.match(req => req.url.endsWith('/api/nutrition/meal-plan') && req.method === 'GET');
    getPlan.forEach(req => req.flush({}, { status: 404, statusText: 'Not Found' }));
    const expectedFoods = [
      { query: 'Eggs', id: 3, name: 'Eggs' }, { query: 'Bread', id: 4, name: 'Bread' },
      { query: 'Chicken', id: 2, name: 'Chicken' }, { query: 'Rice', id: 1, name: 'Rice' },
      { query: 'Eggs', id: 3, name: 'Eggs' }, { query: 'Potatoes', id: 10, name: 'Potato' },
      { query: 'Bananas', id: 12, name: 'Bananas' }, { query: 'Yogurt', id: 7, name: 'Yogurt' },
    ];
    const grouped: Record<string, typeof expectedFoods[number][]> = {};
    for (const food of expectedFoods) (grouped[food.query] ??= []).push(food);
    for (const query of Object.keys(grouped)) {
      const matching = http.match(req => req.url.endsWith('/api/FoodSearch/foods') && req.params.get('query') === query);
      expect(matching).toHaveLength(grouped[query].length);
      matching.forEach((lookup, index) => {
        const match = grouped[query][index];
        lookup.flush([{ id: match.id, name: match.name, category: 'Breakfast', caloriesPer100g: 100, proteinPer100g: 10, carbsPer100g: 10, fatPer100g: 10 }]);
      });
    }
    for (let i = 0; i < 5; i++) await Promise.resolve();
    const lateGet = http.match(req => req.url.endsWith('/api/nutrition/meal-plan') && req.method === 'GET');
    lateGet.forEach(req => req.flush({}, { status: 404, statusText: 'Not Found' }));
    const request = http.expectOne(req => req.url.endsWith('/api/nutrition/meal-plan/generate'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      breakfast: { foodItemIds: [3, 4], mealTime: '08:00:00', isReminderEnabled: false },
      lunch: { foodItemIds: [2, 1], mealTime: '14:00:00', isReminderEnabled: false },
      dinner: { foodItemIds: [3, 10], mealTime: '20:00:00', isReminderEnabled: false },
      snack: { foodItemIds: [12, 7], mealTime: '17:00:00', isReminderEnabled: false },
    });
    expect(request.request.body).not.toHaveProperty('date');
    expect(request.request.body).not.toHaveProperty('userId');
    request.flush({}, { status: 400, statusText: 'Bad Request' });
    await pending;
    expect(component.planError).toBe(translation.translate('nutritionApiValidationError'));
    expect(component.message).toBe('');
  });

  it('recalculates targets after a weight change and preserves that override after reload', () => {
    const profile = {
      dateOfBirth: '2004-09-20', heightCm: 180, currentWeightKg: 80,
      targetWeightKg: 75, gender: 1, activityLevel: 3, goal: 1,
    };
    localStorage.setItem('healthyLifeProfile', JSON.stringify(profile));
    component.loadProfile();
    component.planSummary.targetCalories = 3200;
    component.planSummary.proteinTarget = 224;
    component.planSummary.carbsTarget = 395;
    component.planSummary.fatTarget = 92;
    component.weightInput = 70;

    component.updateWeight();
    expect(component.dailyTarget).not.toBe(3200);
    expect(component.proteinTarget).toBe(112);
    expect(localStorage.getItem('healthy-life-nutrition-local-weight-targets-v1')).toBe('true');

    const reloaded = TestBed.createComponent(Nutrition).componentInstance;
    reloaded.loadProfile();
    reloaded.planSummary.targetCalories = 3200;
    reloaded.planSummary.proteinTarget = 224;
    expect(reloaded.dailyTarget).not.toBe(3200);
    expect(reloaded.proteinTarget).toBe(112);
  });

  it('sends the eaten checkbox value and rolls back when the endpoint rejects it', () => {
    component.plan = [{ id: 29, meal: 'Breakfast', time: '', food: 'Eggs', quantity: 100,
      calories: 155, protein: 13, carbs: 1.1, fat: 11, eaten: false }];
    component.toggleEaten(29, true);
    const request = http.expectOne(req => req.url.endsWith('/api/nutrition/meal-plan/items/29/eaten'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ isEaten: true });
    request.flush({}, { status: 415, statusText: 'Unsupported Media Type' });
    expect(component.plan[0].eaten).toBe(false);
    expect(component.planError).toBe(translation.translate('nutritionApiValidationError'));
  });
});
