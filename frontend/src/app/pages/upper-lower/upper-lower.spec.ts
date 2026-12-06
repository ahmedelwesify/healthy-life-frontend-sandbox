import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { UpperLower } from './upper-lower';

describe('UpperLower', () => {
  let component: UpperLower;
  let fixture: ComponentFixture<UpperLower>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UpperLower],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(UpperLower);
    component = fixture.componentInstance;

    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});