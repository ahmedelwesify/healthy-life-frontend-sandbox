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

  it('posts selected backend IDs without date or userId and reports 400/415 clearly', () => {
    component.profile = {
      dateOfBirth: '2004-09-20', heightCm: 180, currentWeightKg: 80,
      targetWeightKg: 75, gender: 1, activityLevel: 3, goal: 1,
    };
    const food = { id: 7, name: 'Chicken', brand: '', image: null,
      nutrients: { calories: 165, protein: 31, carbs: 0, fat: 4, fiber: null, sugar: null } };
    component.selectedFood = food;
    component.selectedMeal = 'Breakfast'; component.addFoodToLog();
    component.selectedMeal = 'Lunch'; component.addFoodToLog();
    component.selectedMeal = 'Dinner'; component.addFoodToLog();

    component.generatePlan();
    const request = http.expectOne(req => req.url.endsWith('/api/nutrition/meal-plan/generate'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      breakfast: { foodItemIds: [7] },
      lunch: { foodItemIds: [7] },
      dinner: { foodItemIds: [7] },
    });
    expect(request.request.body).not.toHaveProperty('date');
    expect(request.request.body).not.toHaveProperty('userId');
    request.flush({}, { status: 400, statusText: 'Bad Request' });
    expect(component.planError).toBe(translation.translate('nutritionApiValidationError'));
    expect(component.message).toBe('');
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
