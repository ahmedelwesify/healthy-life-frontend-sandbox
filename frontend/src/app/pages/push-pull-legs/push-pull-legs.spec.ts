import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PushPullLegs } from './push-pull-legs';

describe('PushPullLegs', () => {
  let component: PushPullLegs;
  let fixture: ComponentFixture<PushPullLegs>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PushPullLegs],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(PushPullLegs);
    component = fixture.componentInstance;

    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});