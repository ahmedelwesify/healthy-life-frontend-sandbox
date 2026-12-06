import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Workouts } from './workouts';

describe('Workouts', () => {
  let component: Workouts;
  let fixture: ComponentFixture<Workouts>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Workouts],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Workouts);
    component = fixture.componentInstance;

    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});