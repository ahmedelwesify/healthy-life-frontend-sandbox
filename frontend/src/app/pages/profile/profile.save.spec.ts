import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { TranslationService } from '../../services/translation.service';
import { Profile } from './profile';

describe('Profile save', () => {
  let translation: TranslationService;

  function create(): Profile {
    const component = TestBed.createComponent(Profile).componentInstance;
    component.ngOnInit();
    return component;
  }

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      'healthyLifeRegistration',
      JSON.stringify({ firstName: 'Ahmed', lastName: 'Ali', email: 'a@b.com', dateOfBirth: '2004-09-20' }),
    );
    localStorage.setItem(
      'healthyLifeProfile',
      JSON.stringify({ heightCm: 180, currentWeightKg: 80, targetWeightKg: 75, gender: 1, goal: 1, activityLevel: 3 }),
    );
    TestBed.configureTestingModule({
      imports: [Profile],
      providers: [provideRouter([])],
    });
    translation = TestBed.inject(TranslationService);
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('loads saved data and calculates BMI', () => {
    const component = create();

    expect(component.profile.heightCm).toBe(180);
    expect(component.bmi).toBe('24.7');
  });

  it('saves edits to localStorage and leaves edit mode', () => {
    const component = create();
    component.startEditing();
    component.profile.currentWeightKg = 78;
    component.profile.waterGoal = 3;
    component.profile.sleepGoal = 7;

    component.saveProfile();

    expect(component.isEditing).toBe(false);
    expect(component.messageType).toBe('success');
    expect(component.message).toBe(translation.translate('profileSaved'));
    const profile = JSON.parse(localStorage.getItem('healthyLifeProfile') ?? '{}');
    const goals = JSON.parse(localStorage.getItem('healthyLifeGoals') ?? '{}');
    expect(profile.currentWeightKg).toBe(78);
    expect(goals).toEqual({ waterGoal: 3, sleepGoal: 7 });
  });

  it('keeps the goals in sync for the water and sleep pages', () => {
    const component = create();
    component.startEditing();
    component.profile.waterGoal = 4;

    component.saveProfile();

    expect(JSON.parse(localStorage.getItem('healthyLifeGoals') ?? '{}').waterGoal).toBe(4);
  });

  it('trims names and converts numbers when saving', () => {
    const component = create();
    component.startEditing();
    component.registration.firstName = '  Omar  ';
    component.profile.heightCm = '175' as unknown as number;

    component.saveProfile();

    const registration = JSON.parse(localStorage.getItem('healthyLifeRegistration') ?? '{}');
    const profile = JSON.parse(localStorage.getItem('healthyLifeProfile') ?? '{}');
    expect(registration.firstName).toBe('Omar');
    expect(profile.heightCm).toBe(175);
  });

  it('refuses a missing first name and saves nothing', () => {
    const component = create();
    component.startEditing();
    component.registration.firstName = '   ';

    component.saveProfile();

    expect(component.messageType).toBe('error');
    expect(component.message).toBe(translation.translate('profileErrorRequired'));
    expect(component.isEditing).toBe(true);
    expect(JSON.parse(localStorage.getItem('healthyLifeRegistration') ?? '{}').firstName).toBe('Ahmed');
  });

  it('validates height, weight, water goal and sleep goal', () => {
    const component = create();
    component.startEditing();

    component.profile.heightCm = 400;
    component.saveProfile();
    expect(component.message).toBe(translation.translate('profileErrorHeight'));
    component.profile.heightCm = 180;

    component.profile.currentWeightKg = 0;
    component.saveProfile();
    expect(component.message).toBe(translation.translate('profileErrorCurrentWeight'));
    component.profile.currentWeightKg = 80;

    component.profile.waterGoal = 20;
    component.saveProfile();
    expect(component.message).toBe(translation.translate('profileErrorWaterGoal'));
    component.profile.waterGoal = 2.5;

    component.profile.sleepGoal = 0;
    component.saveProfile();
    expect(component.message).toBe(translation.translate('profileErrorSleepGoal'));
  });

  it('cancel restores the original values', () => {
    const component = create();
    component.startEditing();
    component.profile.currentWeightKg = 55;

    component.cancelEditing();

    expect(component.profile.currentWeightKg).toBe(80);
    expect(component.isEditing).toBe(false);
  });

  it('logout goes to login', () => {
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const component = create();

    component.logout();

    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
