import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WaterTracker } from './water-tracker';

describe('WaterTracker', () => {
  let component: WaterTracker;
  let fixture: ComponentFixture<WaterTracker>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WaterTracker],
    }).compileComponents();

    fixture = TestBed.createComponent(WaterTracker);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
