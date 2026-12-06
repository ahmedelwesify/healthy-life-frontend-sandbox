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

    fixture = TestBed.createComponent(Cardio);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(request => request.url.endsWith('/api/Cardio/today')).flush({ succeeded: true, data: { isDone: false, durationMinutes: null } });
    http.expectOne(request => request.url.endsWith('/api/Cardio/weekly')).flush({ succeeded: true, data: { days: [], totalMinutes: 0 } });
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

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
    expect(component.weekDays).toHaveLength(7);
    expect(component.weekTotalMinutes).toBe(40);
  });

  it('deletes only the server today record through the supported endpoint', () => {
    const today = component['getLocalToday']();
    component.recentActivities = [
      { id: 1, exerciseName: 'Running', duration: 40, distance: 3, calories: null, date: today },
      { id: 2, exerciseName: 'Walking', duration: 25, distance: null, calories: null, date: '2026-12-05' },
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
