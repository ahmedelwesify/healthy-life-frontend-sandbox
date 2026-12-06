import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ArnoldSplit } from './arnold-split';

describe('ArnoldSplit', () => {
  let component: ArnoldSplit;
  let fixture: ComponentFixture<ArnoldSplit>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArnoldSplit],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ArnoldSplit);
    component = fixture.componentInstance;

    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});