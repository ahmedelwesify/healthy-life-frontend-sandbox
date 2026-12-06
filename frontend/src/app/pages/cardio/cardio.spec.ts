import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Cardio } from './cardio';

describe('Cardio', () => {
  let component: Cardio;
  let fixture: ComponentFixture<Cardio>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Cardio],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    localStorage.clear();
    fixture = TestBed.createComponent(Cardio);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(request => request.url.endsWith('/api/Cardio/today')).flush({ succeeded: true, data: { isDone: false, durationMinutes: null } });
    http.expectOne(request => request.url.endsWith('/api/Cardio/weekly')).flush({ succeeded: true, data: { days: [], totalMinutes: 0 } });
    await fixture.whenStable();
  });

  afterEach(() => { http.verify(); localStorage.clear(); });

  it('parses the empty today and weekly envelopes', () => {
    expect(component.todayDone).toBe(false);
    expect(component.todayDurationMinutes).toBeNull();
    expect(component.weekDays).toEqual([]);
    expect(component.weekTotalMinutes).toBe(0);
  });

  it('writes only the backend-supported duration DTO', () => {
    component.selectedExercise = component.exercises[0];
    component.activityDuration = 40;
    component.activityDistance = 3.5;
    component.activityDate = component['getLocalToday']();
    component.saveActivity();
    const request = http.expectOne(request => request.url.endsWith('/api/Cardio/today') && request.method === 'PUT');
    expect(request.request.body).toEqual({ durationMinutes: 40 });
    request.flush({ succeeded: true, data: null });
    http.expectOne(request => request.url.endsWith('/api/Cardio/today')).flush({ succeeded: true, data: { isDone: true, durationMinutes: 40 } });
    http.expectOne(request => request.url.endsWith('/api/Cardio/weekly')).flush({ succeeded: true, data: { days: [
      { date: '2026-11-30', durationMinutes: null }, { date: '2026-12-01', durationMinutes: null },
      { date: '2026-12-02', durationMinutes: null }, { date: '2026-12-03', durationMinutes: null },
      { date: '2026-12-04', durationMinutes: null }, { date: '2026-12-05', durationMinutes: null },
      { date: '2026-12-06', durationMinutes: 40 },
    ], totalMinutes: 40 } });
    expect(component.todayDone).toBe(true);
    expect(component.todayDurationMinutes).toBe(40);
    expect(component.recentActivities[0].distance).toBe(3.5);
    expect(component.recentActivities[0].intensity).toBe('Low Impact');
    expect(component.weekDays).toHaveLength(7);
    expect(component.weekTotalMinutes).toBe(40);
  });

  it('keeps multiple local sessions for one day and PUTs their summed duration', () => {
    const today = component['getLocalToday']();
    component['todayState'] = { isDone: true, durationMinutes: 30 };
    component.recentActivities = [{ id: 1, exerciseName: 'Treadmill Walking', intensity: 'Low Impact', duration: 30, distance: 3.8, calories: null, date: today }];
    localStorage.setItem('healthyLifeCardioActivities', JSON.stringify(component.recentActivities));
    component.selectedExercise = component.exercises[1];
    component.activityDuration = 20;
    component.activityDate = today;
    component.saveActivity();
    const request = http.expectOne(request => request.url.endsWith('/api/Cardio/today') && request.method === 'PUT');
    expect(request.request.body).toEqual({ durationMinutes: 50 });
    expect(component.recentActivities).toHaveLength(2);
    request.flush({ succeeded: true, data: null });
    http.expectOne(request => request.url.endsWith('/api/Cardio/today') && request.method === 'GET')
      .flush({ succeeded: true, data: { isDone: true, durationMinutes: 50 } });
    http.expectOne(request => request.url.endsWith('/api/Cardio/weekly') && request.method === 'GET')
      .flush({ succeeded: true, data: { days: [], totalMinutes: 50 } });
    const reloaded = JSON.parse(localStorage.getItem('healthyLifeCardioActivities') ?? '[]');
    expect(reloaded).toHaveLength(2);
    expect(reloaded.map((activity: { duration: number }) => activity.duration).sort()).toEqual([20, 30]);
    component.recentActivities = [];
    component['loadActivities']();
    expect(component.recentActivities).toHaveLength(2);
    expect(component.weekTotalMinutes).toBe(50);
  });

  it('rejects a daily total above the API limit without losing existing history', () => {
    const today = component['getLocalToday']();
    component['todayState'] = { isDone: true, durationMinutes: 290 };
    component.recentActivities = [{ id: 1, exerciseName: 'Treadmill Walking', intensity: 'Low Impact', duration: 290, distance: null, calories: null, date: today }];
    component.selectedExercise = component.exercises[0];
    component.activityDuration = 20;
    component.activityDate = today;
    component.saveActivity();
    expect(component.recentActivities).toHaveLength(1);
    expect(component.activityMessage).toBeTruthy();
    http.expectNone(request => request.method === 'PUT');
  });

  it('deletes only the server today record through the supported endpoint', () => {
    const today = component['getLocalToday']();
    component.recentActivities = [
      { id: 1, exerciseName: 'Running', intensity: 'High Intensity', duration: 40, distance: 3, calories: null, date: today },
      { id: 2, exerciseName: 'Walking', intensity: 'Low Impact', duration: 25, distance: null, calories: null, date: '2026-12-05' },
    ];
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    component.deleteTodayActivity();
    const request = http.expectOne(request => request.url.endsWith('/api/Cardio/today') && request.method === 'DELETE');
    expect(request.request.body).toBeNull();
    request.flush({ succeeded: true, data: null });
    expect(component.recentActivities.map(activity => activity.id)).toEqual([2]);
    http.expectOne(request => request.url.endsWith('/api/Cardio/today') && request.method === 'GET')
      .flush({ succeeded: true, data: { isDone: false, durationMinutes: null } });
    http.expectOne(request => request.url.endsWith('/api/Cardio/weekly') && request.method === 'GET')
      .flush({ succeeded: true, data: { days: [], totalMinutes: 0 } });
  });

  it('shows not tracked without a saved weight and a local estimate when weight exists', () => {
    component.selectedExercise = component.exercises[2];
    component.activityDuration = 30;
    expect(component['estimateCalories']('Moderate', 30)).toBeNull();
    localStorage.setItem('healthyLifeProfile', JSON.stringify({ currentWeightKg: 80 }));
    expect(component['estimateCalories']('Moderate', 30)).toBe(210);
    expect(component['estimateCalories']('Low Impact', 30, 3.8, 'Treadmill Walking')).toBe(286);
    expect(component['estimateCalories']('Moderate', 30, 3.8, 'Outdoor Walking')).toBe(294);
    expect(component['estimateCalories']('High Intensity', 30, 3.8, 'Treadmill Running')).toBe(286);
    expect(component['estimateCalories']('Low Impact', 30, 3.8, 'Treadmill Walking')).toBe(Math.round(0.0175 * 6.8 * 80 * 30));
    localStorage.setItem('healthyLifeProfile', JSON.stringify({ currentWeightKg: 110 }));
    expect(component['estimateCalories']('Low Impact', 30, 3.8, 'Treadmill Walking')).toBe(393);
    expect(component.translation.translate('cardioCaloriesNotTracked')).not.toBe('cardioCaloriesNotTracked');
    expect(component.translation.translate('cardioCaloriesEstimate')).not.toBe('cardioCaloriesEstimate');
  });

  it('uses separate non-walking MET values and pace bands only for walking/running', () => {
    localStorage.setItem('healthyLifeProfile', JSON.stringify({ currentWeightKg: 110 }));
    expect(component['estimateCalories']('Low Impact', 30, 5.7, 'Treadmill Walking')).toBe(635);
    expect(component['estimateCalories']('Moderate', 30, 3, 'Swimming')).toBe(335);
    expect(component['estimateCalories']('Low Impact', 30, 3, 'Treadmill Walking')).toBe(277);
    expect(component['estimateCalories']('Moderate', 30, 3, 'Stationary Cycling')).toBe(462);
    expect(component['estimateCalories']('Moderate', 30, 3, 'Rowing Machine')).toBe(404);
    expect(component['estimateCalories']('Moderate', 30, 3, 'Elliptical Machine')).toBe(289);
    expect(component['estimateCalories']('Moderate', 30, 3, 'Mystery Session')).toBe(289);
  });

  it('renders no repeated local-only labels under local-only metrics and in history', () => {
    const html = fixture.nativeElement.textContent as string;
    expect(html).not.toContain(component.translation.translate('cardioLocalOnly'));
    expect(html).not.toContain(component.translation.translate('cardioCaloriesEstimate'));
    expect(html).not.toContain(component.translation.translate('cardioCaloriesNotTracked'));
  });

  it('shows a clear message when the API rejects a duration with HTTP 400', () => {
    component.selectedExercise = component.exercises[0];
    component.activityDuration = 30;
    component.activityDate = component['getLocalToday']();
    component.saveActivity();
    http.expectOne(request => request.url.endsWith('/api/Cardio/today') && request.method === 'PUT')
      .flush({ succeeded: false, message: 'invalid' }, { status: 400, statusText: 'Bad Request' });
    expect(component.activityMessage).toBe(component.translation.translate('cardioApiValidationError'));
  });

  it('rejects duration outside the supported API bounds', () => {
    component.selectedExercise = component.exercises[0];
    component.activityDuration = 4;
    component.saveActivity();
    expect(component.activityMessage).toBeTruthy();
    http.expectNone(request => request.method === 'PUT');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
