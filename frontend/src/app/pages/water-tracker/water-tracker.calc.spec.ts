import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { TranslationService } from '../../services/translation.service';
import { WaterTracker } from './water-tracker';

describe('WaterTracker calculations and API integration', () => {
  let translation: TranslationService;
  let httpTesting: HttpTestingController;
  const baseUrl = 'https://healthyplatform-api-mohamed-btawh9crdjbgh6cs.spaincentral-01.azurewebsites.net';

  async function create(today: object = [], weekly: object = []): Promise<WaterTracker> {
    const component = TestBed.createComponent(WaterTracker).componentInstance;
    component.ngOnInit();
    httpTesting.expectOne(`${baseUrl}/api/Water/today`).flush(today);
    httpTesting.expectOne(`${baseUrl}/api/Water/weekly`).flush(weekly);
    return component;
  }

  beforeEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [WaterTracker],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    translation = TestBed.inject(TranslationService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('uses 2500 ml as the default goal', async () => {
    const component = await create();
    expect(component.dailyGoalMl).toBe(2500);
    expect(component.consumedMl).toBe(0);
    expect(component.remainingMl).toBe(2500);
    expect(component.progressPercentage).toBe(0);
  });

  it('reads the goal in liters from the saved goals', async () => {
    localStorage.setItem('healthyLifeGoals', JSON.stringify({ waterGoal: 3 }));
    const component = await create();
    expect(component.dailyGoalMl).toBe(3000);
  });

  it('normalizes an enveloped today response and weekly records', async () => {
    const today = { succeeded: true, data: { entries: [{ id: 7, amountMl: 500, createdAt: '2026-12-06T10:00:00Z' }] } };
    const weekly = { data: [{ date: '2026-12-06', totalMl: 500 }] };
    const component = await create(today, weekly);
    expect(component.todayEntries).toEqual([{ id: 7, amountMl: 500, createdAt: '2026-12-06T10:00:00Z' }]);
    expect(component.consumedMl).toBe(500);
    expect(component.weeklyHistory.at(-1)?.totalMl).toBe(500);
  });

  it('rejects amounts outside 50-2000 ml or non-integers', async () => {
    const component = await create();
    component.addWater(49);
    expect(component.errorMessage).toBe(translation.translate('waterApiAmountError'));
    component.addWater(2001);
    expect(component.errorMessage).toBe(translation.translate('waterApiAmountError'));
    component.addWater(100.5);
    expect(component.errorMessage).toBe(translation.translate('waterApiAmountError'));
    httpTesting.expectNone(`${baseUrl}/api/Water`);
  });

  it('posts the exact AddWaterDto and reloads after success', async () => {
    const component = await create();
    component.addWater(500);
    const request = httpTesting.expectOne(`${baseUrl}/api/Water`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ amountMl: 500 });
    request.flush({ succeeded: true, data: null });
    httpTesting.match(`${baseUrl}/api/Water/today`).forEach((req) => req.flush([{ id: 8, amountMl: 500, createdAt: '2026-12-06T10:00:00Z' }]));
    httpTesting.match(`${baseUrl}/api/Water/weekly`).forEach((req) => req.flush([{ date: '2026-12-06', totalMl: 500 }]));
    expect(component.todayEntries.length).toBe(1);
    expect(component.consumedMl).toBe(500);
  });

  it('deletes a backend entry by id', async () => {
    const component = await create([{ id: 17, amountMl: 250, createdAt: '2026-12-06T10:00:00Z' }], []);
    component.deleteEntry(17);
    const request = httpTesting.expectOne(`${baseUrl}/api/Water/17`);
    expect(request.request.method).toBe('DELETE');
    request.flush({ succeeded: true, data: null });
    httpTesting.expectOne(`${baseUrl}/api/Water/today`).flush([]);
    httpTesting.expectOne(`${baseUrl}/api/Water/weekly`).flush([]);
    await Promise.resolve();
    expect(component.todayEntries).toEqual([]);
  });

  it('shows API envelope failures instead of success', async () => {
    const component = await create();
    component.addWater(250);
    httpTesting.expectOne(`${baseUrl}/api/Water`).flush({ succeeded: false, message: 'not saved' });
    expect(component.errorMessage).toBe(translation.translate('waterApiError'));
    expect(component.successMessage).toBe('');
  });

  it('shows an API error instead of pretending a save worked', async () => {
    const component = await create();
    component.addWater(250);
    httpTesting.expectOne(`${baseUrl}/api/Water`).flush({}, { status: 500, statusText: 'Server Error' });
    expect(component.errorMessage).toBe(translation.translate('waterApiError'));
    expect(component.todayEntries).toEqual([]);
  });

  it('does not duplicate the same error when both reads fail alike', async () => {
    const component = TestBed.createComponent(WaterTracker).componentInstance;
    component.ngOnInit();
    httpTesting.expectOne(`${baseUrl}/api/Water/today`).flush({}, { status: 401, statusText: 'Unauthorized' });
    httpTesting.expectOne(`${baseUrl}/api/Water/weekly`).flush({}, { status: 401, statusText: 'Unauthorized' });
    const message = translation.translate('waterApiAuthError');
    expect(component.errorMessage).toBe(message);
  });

  it('shows a read error for unrecognized server response shapes', async () => {
    const component = await create({ succeeded: true, data: { somethingElse: 3 } }, []);
    expect(component.errorMessage).toContain(translation.translate('waterApiReadError'));
  });
});
