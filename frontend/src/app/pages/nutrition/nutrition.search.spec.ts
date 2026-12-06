import { TestBed } from '@angular/core/testing';

import { TranslationService } from '../../services/translation.service';
import { Nutrition } from './nutrition';

describe('Nutrition food search messages', () => {
  let component: Nutrition;
  let translation: TranslationService;

  const product = {
    code: '1',
    product_name: 'Oats',
    brands: 'Test',
    nutriments: {
      'energy-kcal_100g': 370,
      proteins_100g: 13,
      carbohydrates_100g: 60,
      fat_100g: 7,
    },
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [Nutrition] });
    translation = TestBed.inject(TranslationService);
    component = TestBed.createComponent(Nutrition).componentInstance;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('asks for at least 2 characters', async () => {
    component.searchQuery = 'a';

    await component.searchFoods();

    expect(component.errorMessage).toBe(translation.translate('nutSearchMin'));
  });

  it('shows the offline message when the network fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    component.searchQuery = 'oats';

    await component.searchFoods();

    expect(component.errorMessage).toBe(translation.translate('nutSearchOffline'));
    expect(component.isLoading).toBe(false);
    vi.unstubAllGlobals();
  });

  it('shows the server message when the service answers with an error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) }));
    component.searchQuery = 'oats';

    await component.searchFoods();

    expect(component.errorMessage).toBe(translation.translate('nutSearchServer'));
    vi.unstubAllGlobals();
  });

  it('shows the timeout message when the request is aborted', async () => {
    const abort = Object.assign(new Error('aborted'), { name: 'AbortError' });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abort));
    component.searchQuery = 'oats';

    await component.searchFoods();

    expect(component.errorMessage).toBe(translation.translate('nutSearchTimeout'));
    vi.unstubAllGlobals();
  });

  it('shows the no-results message for an empty answer', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ products: [] }) }));
    component.searchQuery = 'zzzz';

    await component.searchFoods();

    expect(component.errorMessage).toBe(translation.translate('nutSearchNone'));
    vi.unstubAllGlobals();
  });

  it('lists foods with complete data and no error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ products: [product] }) }));
    component.searchQuery = 'oats';

    await component.searchFoods();

    expect(component.foods.length).toBe(1);
    expect(component.errorMessage).toBe('');
    vi.unstubAllGlobals();
  });

  it('shows Arabic messages in Arabic mode', async () => {
    translation.setLanguage('ar');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    component.searchQuery = 'oats';

    await component.searchFoods();

    expect(component.errorMessage).toBe('تعذّر الوصول إلى قاعدة بيانات الأطعمة. تأكد من اتصال الإنترنت وحاول مرة أخرى.');
    vi.unstubAllGlobals();
    translation.setLanguage('en');
  });

  it('asks to choose a food before adding to the log', () => {
    component.addFoodToLog();

    expect(component.errorMessage).toBe(translation.translate('nutPickFood'));
  });
});
