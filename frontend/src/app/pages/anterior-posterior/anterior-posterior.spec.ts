import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AnteriorPosterior } from './anterior-posterior';

describe('AnteriorPosterior', () => {
  let component: AnteriorPosterior;
  let fixture: ComponentFixture<AnteriorPosterior>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AnteriorPosterior],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(AnteriorPosterior);
    component = fixture.componentInstance;

    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});