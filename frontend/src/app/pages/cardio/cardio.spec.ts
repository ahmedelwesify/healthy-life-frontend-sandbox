import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Cardio } from './cardio';

describe('Cardio', () => {
  let component: Cardio;
  let fixture: ComponentFixture<Cardio>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Cardio],
    }).compileComponents();

    fixture = TestBed.createComponent(Cardio);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
