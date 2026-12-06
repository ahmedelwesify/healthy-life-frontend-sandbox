import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { TranslationService } from '../../services/translation.service';
import { Nutrition } from './nutrition';

describe('Nutrition FoodSearch API', () => {
  let component: Nutrition;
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
    component = TestBed.createComponent(Nutrition).componentInstance;
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
    translation.setLanguage('en');
  });

  it('requires at least two characters before searching', async () => {
    component.searchQuery = 'a';
    await component.searchFoods();
    expect(component.errorMessage).toBe(translation.translate('nutSearchMin'));
    http.expectNone(() => true);
  });

  it('searches backend foods for the selected meal and maps integer IDs and macros', async () => {
    component.searchQuery = 'eggs';
    component.selectedMeal = 'Breakfast';
    const pending = component.searchFoods();
    const request = http.expectOne(req => req.url.endsWith('/api/FoodSearch/foods'));
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('query')).toBe('eggs');
    expect(request.request.params.get('category')).toBe('breakfast');
    request.flush([{ id: 3, name: 'Eggs', category: 'Breakfast', caloriesPer100g: 155, proteinPer100g: 13, carbsPer100g: 1.1, fatPer100g: 11 }]);
    await pending;
    expect(component.foods).toEqual([{
      id: 3, name: 'Eggs', brand: '', image: null,
      nutrients: { calories: 155, protein: 13, carbs: 1.1, fat: 11, fiber: null, sugar: null },
    }]);
    expect(component.errorMessage).toBe('');
  });

  it('shows the localized validation error for 400 and 415', async () => {
    component.searchQuery = 'eggs';
    const pending = component.searchFoods();
    http.expectOne(req => req.url.endsWith('/api/FoodSearch/foods')).flush({}, { status: 415, statusText: 'Unsupported Media Type' });
    await pending;
    expect(component.errorMessage).toBe(translation.translate('nutritionApiValidationError'));
  });

  it('shows a localized API error for network failures', async () => {
    component.searchQuery = 'eggs';
    const pending = component.searchFoods();
    http.expectOne(req => req.url.endsWith('/api/FoodSearch/foods')).flush({}, { status: 0, statusText: 'Network error' });
    await pending;
    expect(component.errorMessage).toBe(translation.translate('nutritionApiError'));
  });
});
