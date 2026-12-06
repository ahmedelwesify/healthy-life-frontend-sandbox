
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslationService } from '../../services/translation.service';

interface RegistrationData {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
}

interface ProfileData {
  dateOfBirth: string;
  gender: number | '';
  heightCm: number | null;
  currentWeightKg: number | null;
  targetWeightKg: number | null;
  activityLevel: number | '';
  goal: number | '';
  waterGoal: number;
  sleepGoal: number;
  profileImage: string;
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile implements OnInit {
  private readonly registrationKey = 'healthyLifeRegistration';
  private readonly profileKey = 'healthyLifeProfile';
  private readonly goalsKey = 'healthyLifeGoals';

  isEditing = false;
  message = '';
  messageType: 'success' | 'error' = 'success';

  registration: RegistrationData = {};
  profile: ProfileData = this.getDefaultProfile();

  private originalRegistration: RegistrationData = {};
  private originalProfile: ProfileData = this.getDefaultProfile();

  get genderOptions() {
    return [
      { label: this.t('profileMale'), value: 1 },
      { label: this.t('profileFemale'), value: 2 },
    ];
  }

  get activityLevels() {
    return [
      { label: this.t('profileActivitySedentary'), value: 1 },
      { label: this.t('profileActivityLight'), value: 2 },
      { label: this.t('profileActivityModerate'), value: 3 },
      { label: this.t('profileActivityVery'), value: 4 },
      { label: this.t('profileActivityExtra'), value: 5 },
    ];
  }

  get goals() {
    return [
      { label: this.t('profileGoalLose'), value: 1 },
      { label: this.t('profileGoalMaintain'), value: 2 },
      { label: this.t('profileGoalGain'), value: 3 },
    ];
  }

  constructor(private router: Router, private translation: TranslationService) {}

  t(key: string): string {
    return this.translation.translate(key);
  }

  ngOnInit(): void {
    this.loadData();
    this.saveOriginalData();
  }

  get fullName(): string {
    return `${this.registration.firstName ?? ''} ${this.registration.lastName ?? ''}`
      .trim();
  }

  get initials(): string {
    const name = this.fullName;

    if (!name) {
      return 'U';
    }

    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase();
  }

  get genderLabel(): string {
    const value = Number(this.profile.gender);
    return value === 1 ? this.t('profileMale') : value === 2 ? this.t('profileFemale') : this.t('profileNotAdded');
  }

  get activityLevelLabel(): string {
    const keys: Record<number, string> = {
      1: 'profileActivitySedentary',
      2: 'profileActivityLight',
      3: 'profileActivityModerate',
      4: 'profileActivityVery',
      5: 'profileActivityExtra',
    };
    return keys[Number(this.profile.activityLevel)]
      ? this.t(keys[Number(this.profile.activityLevel)])
      : this.t('profileNotAdded');
  }

  get goalLabel(): string {
    const keys: Record<number, string> = {
      1: 'profileGoalLose',
      2: 'profileGoalMaintain',
      3: 'profileGoalGain',
    };
    return keys[Number(this.profile.goal)]
      ? this.t(keys[Number(this.profile.goal)])
      : this.t('profileNotAdded');
  }

  get bmi(): string {
    const height = Number(this.profile.heightCm);
    const weight = Number(this.profile.currentWeightKg);

    if (!height || !weight || height <= 0 || weight <= 0) {
      return this.t('profileBmiUnavailable');
    }

    const heightInMeters = height / 100;
    return (weight / (heightInMeters * heightInMeters)).toFixed(1);
  }

  private getDefaultProfile(): ProfileData {
    return {
      dateOfBirth: '',
      gender: '',
      heightCm: null,
      currentWeightKg: null,
      targetWeightKg: null,
      activityLevel: '',
      goal: '',
      waterGoal: 2.5,
      sleepGoal: 8,
      profileImage: '',
    };
  }

  private loadData(): void {
    try {
      const registrationData = localStorage.getItem(this.registrationKey);

      if (registrationData) {
        this.registration = {
          ...JSON.parse(registrationData),
        };
      }

      const savedProfile = localStorage.getItem(this.profileKey);

      if (savedProfile) {
        const parsed = JSON.parse(savedProfile);

        this.profile = {
          ...this.getDefaultProfile(),
          ...parsed,

          // Support the field names used by older profile versions.
          heightCm: parsed.heightCm ?? parsed.height ?? null,
          currentWeightKg:
            parsed.currentWeightKg ?? parsed.weight ?? null,
          targetWeightKg: parsed.targetWeightKg ?? null,
        };

        if (
          this.profile.dateOfBirth &&
          !this.registration.dateOfBirth
        ) {
          this.registration.dateOfBirth = this.profile.dateOfBirth;
        }
      }

      const savedGoals = localStorage.getItem(this.goalsKey);

      if (savedGoals) {
        const goals = JSON.parse(savedGoals);

        this.profile.waterGoal =
          goals.waterGoal ?? this.profile.waterGoal;

        this.profile.sleepGoal =
          goals.sleepGoal ?? this.profile.sleepGoal;

      }
    } catch {
      this.setMessage(
        this.t('profileErrorLoad'),
        'error'
      );
    }
  }

  private saveOriginalData(): void {
    this.originalRegistration = { ...this.registration };
    this.originalProfile = { ...this.profile };
  }

  startEditing(): void {
    this.saveOriginalData();
    this.isEditing = true;
    this.message = '';
  }

  cancelEditing(): void {
    this.registration = { ...this.originalRegistration };
    this.profile = { ...this.originalProfile };
    this.isEditing = false;
    this.message = '';
  }

  saveProfile(): void {
    if (
      !this.registration.firstName?.trim() ||
      !this.registration.lastName?.trim() ||
      !this.registration.email?.trim()
    ) {
      this.setMessage(
        this.t('profileErrorRequired'),
        'error'
      );
      return;
    }

    if (
      this.profile.heightCm !== null &&
      (Number(this.profile.heightCm) <= 0 ||
        Number(this.profile.heightCm) > 300)
    ) {
      this.setMessage(this.t('profileErrorHeight'), 'error');
      return;
    }

    if (
      this.profile.currentWeightKg !== null &&
      (Number(this.profile.currentWeightKg) <= 0 ||
        Number(this.profile.currentWeightKg) > 500)
    ) {
      this.setMessage(this.t('profileErrorCurrentWeight'), 'error');
      return;
    }

    if (
      this.profile.targetWeightKg !== null &&
      (Number(this.profile.targetWeightKg) <= 0 ||
        Number(this.profile.targetWeightKg) > 500)
    ) {
      this.setMessage(this.t('profileErrorTargetWeight'), 'error');
      return;
    }

    if (
      !Number.isFinite(Number(this.profile.waterGoal)) ||
      Number(this.profile.waterGoal) < 0.5 ||
      Number(this.profile.waterGoal) > 10
    ) {
      this.setMessage(this.t('profileErrorWaterGoal'), 'error');
      return;
    }

    if (
      !Number.isFinite(Number(this.profile.sleepGoal)) ||
      Number(this.profile.sleepGoal) < 1 ||
      Number(this.profile.sleepGoal) > 24
    ) {
      this.setMessage(this.t('profileErrorSleepGoal'), 'error');
      return;
    }


    try {
      this.profile.waterGoal = Number(this.profile.waterGoal);
      this.profile.sleepGoal = Number(this.profile.sleepGoal);

      this.registration.firstName =
        this.registration.firstName.trim();

      this.registration.lastName =
        this.registration.lastName.trim();

      this.registration.email =
        this.registration.email.trim();

      this.profile.heightCm =
        this.profile.heightCm === null ||
        this.profile.heightCm === ('' as unknown as number)
          ? null
          : Number(this.profile.heightCm);

      this.profile.currentWeightKg =
        this.profile.currentWeightKg === null ||
        this.profile.currentWeightKg === ('' as unknown as number)
          ? null
          : Number(this.profile.currentWeightKg);

      this.profile.targetWeightKg =
        this.profile.targetWeightKg === null ||
        this.profile.targetWeightKg === ('' as unknown as number)
          ? null
          : Number(this.profile.targetWeightKg);

      this.profile.gender =
        this.profile.gender === ''
          ? ''
          : Number(this.profile.gender);

      this.profile.activityLevel =
        this.profile.activityLevel === ''
          ? ''
          : Number(this.profile.activityLevel);

      this.profile.goal =
        this.profile.goal === ''
          ? ''
          : Number(this.profile.goal);

      this.profile.dateOfBirth =
        this.registration.dateOfBirth ?? this.profile.dateOfBirth;

      localStorage.setItem(
        this.registrationKey,
        JSON.stringify(this.registration)
      );

      localStorage.setItem(
        this.profileKey,
        JSON.stringify(this.profile)
      );

      localStorage.setItem(
        this.goalsKey,
        JSON.stringify({
          waterGoal: this.profile.waterGoal,
          sleepGoal: this.profile.sleepGoal,
        })
      );

      this.saveOriginalData();
      this.isEditing = false;

      this.setMessage(this.t('profileSaved'), 'success');
    } catch {
      this.setMessage(
        this.t('profileErrorSave'),
        'error'
      );
    }
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      this.setMessage(this.t('profileErrorImageType'), 'error');
      input.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      this.setMessage(
        this.t('profileErrorImageSize'),
        'error'
      );
      input.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      this.profile.profileImage = String(reader.result ?? '');
      this.setMessage(
        this.t('profileImageSelected'),
        'success'
      );
    };

    reader.onerror = () => {
      this.setMessage(this.t('profileErrorImageRead'), 'error');
    };

    reader.readAsDataURL(file);
    input.value = '';
  }

  removeImage(): void {
    this.profile.profileImage = '';
    this.setMessage(
      this.t('profileImageRemoved'),
      'success'
    );
  }

  logout(): void {
    // This navigates to Login. Connect your authentication service
    // here when real backend logout is implemented.
    this.router.navigate(['/login']);
  }

  private setMessage(
    message: string,
    type: 'success' | 'error'
  ): void {
    this.message = message;
    this.messageType = type;
  }
}

