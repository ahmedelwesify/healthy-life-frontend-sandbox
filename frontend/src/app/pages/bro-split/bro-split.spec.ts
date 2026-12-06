import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { BroSplit } from './bro-split';

describe('BroSplit', () => {
  let component: BroSplit;
  let fixture: ComponentFixture<BroSplit>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BroSplit],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(BroSplit);
    component = fixture.componentInstance;

    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});