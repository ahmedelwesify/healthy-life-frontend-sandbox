import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Sleep } from './sleep';

describe('Sleep', () => {
  let component: Sleep;
  let fixture: ComponentFixture<Sleep>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Sleep],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Sleep);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(request => request.url.endsWith('/api/Sleep')).flush({ succeeded: true, data: [] });
    http.expectOne(request => request.url.endsWith('/api/Sleep/summary')).flush({ succeeded: true, data: { averageSleepMinutes: 0, dailySleepGoalMinutes: 480, recordsCount: 0, goalPercent: 0, status: 'NoData' } });
    http.expectOne(request => request.url.endsWith('/api/Sleep/weekly')).flush({ succeeded: true, data: { averageMinutes: null, days: [] } });
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
