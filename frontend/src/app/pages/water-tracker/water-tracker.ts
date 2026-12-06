import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslationService } from '../../services/translation.service';

interface WaterEntry {
  id: number;
  amountMl: number;
  createdAt: string;
}

interface WaterDay {
  date: string;
  totalMl: number;
}

@Component({
  selector: 'app-water-tracker',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DatePipe,
  ],
  templateUrl: './water-tracker.html',
  styleUrl: './water-tracker.css',
})
export class WaterTracker implements OnInit, OnDestroy {
  constructor(private translation: TranslationService) {}

  t(key: string): string {
    return this.translation.translate(key);
  }

  getDayLabel(dateKey: string): string {
    const date = new Date(`${dateKey}T12:00:00`);
    const locale = this.translation.language() === 'ar' ? 'ar-EG' : 'en-US';
    return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date);
  }

  // بيانات البروفايل
  weightKg = 0;

  // Daily water goal is read from Profile (liters converted to ml).
  dailyGoalMl = 2500;

  // بيانات الاستهلاك
  consumedMl = 0;
  remainingMl = 0;
  progressPercentage = 0;

  // حالة الصفحة
  isLoading = true;
  errorMessage = '';
  successMessage = '';

  // إضافة المياه
  customAmount = 250;

  readonly quickAmounts = [150, 250, 500];

  // سجل اليوم والأسبوع
  todayEntries: WaterEntry[] = [];
  weeklyHistory: WaterDay[] = [];

  // التذكيرات
  remindersEnabled = false;
  reminderIntervalMinutes = 60;

  private reminderTimer?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.loadSavedProfile();
    this.loadSavedWaterData();
    this.loadReminderSettings();

    this.isLoading = false;
    this.updateProgress();
  }

  ngOnDestroy(): void {
    this.stopReminderTimer();
  }

  /**
   * قراءة بيانات البروفايل المحفوظة حاليًا.
   * الهدف هنا تجهيز الواجهة، وليس استبدال حساب الباك إند.
   */
  private loadSavedProfile(): void {
    // Water goal is saved in liters in healthyLifeGoals / healthyLifeProfile.
    // Do not calculate it from body weight.
    try {
      const savedProfile = localStorage.getItem('healthyLifeProfile');
      const profile = savedProfile
        ? (JSON.parse(savedProfile) as {
            currentWeightKg?: number;
            waterGoal?: number;
          })
        : {};

      const savedGoals = localStorage.getItem('healthyLifeGoals');
      const goals = savedGoals
        ? (JSON.parse(savedGoals) as { waterGoal?: number })
        : {};

      const rawGoal = goals.waterGoal ?? profile.waterGoal ?? 2.5;
      const goalLiters = Number(rawGoal);

      if (!Number.isFinite(goalLiters) || goalLiters <= 0) {
        this.dailyGoalMl = 2500;
        this.errorMessage = this.t('waterErrorProfileRead');
        return;
      }

      this.weightKg = Number(profile.currentWeightKg) || 0;
      this.dailyGoalMl = Math.round(goalLiters * 1000);
    } catch {
      this.dailyGoalMl = 2500;
      this.errorMessage = this.t('waterErrorProfileRead');
    }
  }

  /**
   * تحميل بيانات المياه المحفوظة محليًا مؤقتًا.
   * سنستبدل هذا الجزء باستدعاءات API الفعلية بعد تأكيد شكل الاستجابات.
   */
  private loadSavedWaterData(): void {
    try {
      const todayKey = this.getTodayKey();

      const savedEntries = localStorage.getItem(
        `healthyLifeWaterEntries_${todayKey}`
      );

      if (savedEntries) {
        const parsed = JSON.parse(savedEntries) as WaterEntry[];

        if (Array.isArray(parsed)) {
          this.todayEntries = parsed.filter(
            (entry) =>
              Number.isFinite(Number(entry.amountMl)) &&
              Number(entry.amountMl) > 0
          );
        }
      }

      this.recalculateConsumed();
      this.loadWeeklyHistory();
    } catch {
      this.todayEntries = [];
      this.consumedMl = 0;
      this.loadWeeklyHistory();
    }
  }

  addWater(amount: number): void {
    const validAmount = Number(amount);

    if (!Number.isFinite(validAmount) || validAmount <= 0) {
      this.errorMessage = this.t('waterErrorAmount');
      return;
    }

    if (!Number.isInteger(validAmount)) {
      this.errorMessage = this.t('waterErrorWholeNumber');
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    const entry: WaterEntry = {
      id: Date.now(),
      amountMl: validAmount,
      createdAt: new Date().toISOString(),
    };

    this.todayEntries = [...this.todayEntries, entry];

    this.saveTodayEntries();
    this.recalculateConsumed();
    this.updateWeeklyTodayTotal();

    this.successMessage = this.t('waterAdded').replace('{amount}', String(validAmount));
  }

  addCustomWater(): void {
    this.addWater(this.customAmount);
  }

  deleteEntry(id: number): void {
    const previousLength = this.todayEntries.length;

    this.todayEntries = this.todayEntries.filter(
      (entry) => entry.id !== id
    );

    if (this.todayEntries.length === previousLength) {
      return;
    }

    this.saveTodayEntries();
    this.recalculateConsumed();
    this.updateWeeklyTodayTotal();

    this.successMessage = this.t('waterDeleted');
    this.errorMessage = '';
  }

  private recalculateConsumed(): void {
    this.consumedMl = this.todayEntries.reduce(
      (total, entry) => total + Number(entry.amountMl),
      0
    );

    this.updateProgress();
  }

  private updateProgress(): void {
    this.remainingMl = Math.max(
      this.dailyGoalMl - this.consumedMl,
      0
    );

    this.progressPercentage =
      this.dailyGoalMl > 0
        ? Math.min(
            Math.round((this.consumedMl / this.dailyGoalMl) * 100),
            100
          )
        : 0;
  }

  private saveTodayEntries(): void {
    localStorage.setItem(
      `healthyLifeWaterEntries_${this.getTodayKey()}`,
      JSON.stringify(this.todayEntries)
    );
  }

  private loadWeeklyHistory(): void {
    const history: WaterDay[] = [];
    const today = new Date();

    for (let offset = 6; offset >= 0; offset--) {
      const date = new Date(today);
      date.setDate(today.getDate() - offset);

      const dateKey = this.getDateKey(date);
      const saved = localStorage.getItem(
        `healthyLifeWaterEntries_${dateKey}`
      );

      let totalMl = 0;

      if (saved) {
        try {
          const entries = JSON.parse(saved) as WaterEntry[];

          if (Array.isArray(entries)) {
            totalMl = entries.reduce(
              (total, entry) => total + Number(entry.amountMl || 0),
              0
            );
          }
        } catch {
          totalMl = 0;
        }
      }

      history.push({
        date: dateKey,
        totalMl,
      });
    }

    this.weeklyHistory = history;
  }

  private updateWeeklyTodayTotal(): void {
    const todayKey = this.getTodayKey();

    const todayRecord = this.weeklyHistory.find(
      (day) => day.date === todayKey
    );

    if (todayRecord) {
      todayRecord.totalMl = this.consumedMl;
    } else {
      this.loadWeeklyHistory();
    }
  }

  get weeklyAverageMl(): number {
    if (this.weeklyHistory.length === 0) {
      return 0;
    }

    const total = this.weeklyHistory.reduce(
      (sum, day) => sum + day.totalMl,
      0
    );

    return Math.round(total / this.weeklyHistory.length);
  }

  get daysGoalReached(): number {
    return this.weeklyHistory.filter(
      (day) => this.dailyGoalMl > 0 && day.totalMl >= this.dailyGoalMl
    ).length;
  }

  getBarHeight(totalMl: number): number {
    if (this.dailyGoalMl <= 0) {
      return 0;
    }

    return Math.min(
      Math.round((totalMl / this.dailyGoalMl) * 100),
      100
    );
  }

  toggleReminders(): void {
    this.remindersEnabled = !this.remindersEnabled;
    this.saveReminderSettings();

    if (this.remindersEnabled) {
      this.startReminderTimer();
    } else {
      this.stopReminderTimer();
    }
  }

  setReminderInterval(minutes: number): void {
    const value = Number(minutes);

    if (!Number.isFinite(value) || value < 15) {
      this.errorMessage =
        this.t('waterErrorInterval');
      return;
    }

    this.reminderIntervalMinutes = value;
    this.saveReminderSettings();

    if (this.remindersEnabled) {
      this.startReminderTimer();
    }
  }

  private startReminderTimer(): void {
    this.stopReminderTimer();

    if (typeof window === 'undefined') {
      return;
    }

    this.reminderTimer = setInterval(() => {
      this.showWaterReminder();
    }, this.reminderIntervalMinutes * 60 * 1000);
  }

  private stopReminderTimer(): void {
    if (this.reminderTimer) {
      clearInterval(this.reminderTimer);
      this.reminderTimer = undefined;
    }
  }

  private showWaterReminder(): void {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return;
    }

    if (Notification.permission === 'granted') {
      new Notification(this.t('waterNotificationTitle'), {
        body: this.t('waterNotificationBody'),
      });
    } else if (Notification.permission === 'default') {
      void Notification.requestPermission();
    }
  }

  private loadReminderSettings(): void {
    try {
      const saved = localStorage.getItem('healthyLifeWaterReminders');

      if (!saved) {
        return;
      }

      const settings = JSON.parse(saved) as {
        enabled?: boolean;
        intervalMinutes?: number;
      };

      this.remindersEnabled = settings.enabled ?? false;

      const interval = Number(settings.intervalMinutes ?? 60);

      this.reminderIntervalMinutes =
        Number.isFinite(interval) && interval >= 15 ? interval : 60;

      if (this.remindersEnabled) {
        this.startReminderTimer();
      }
    } catch {
      this.remindersEnabled = false;
      this.reminderIntervalMinutes = 60;
    }
  }

  private saveReminderSettings(): void {
    localStorage.setItem(
      'healthyLifeWaterReminders',
      JSON.stringify({
        enabled: this.remindersEnabled,
        intervalMinutes: this.reminderIntervalMinutes,
      })
    );
  }

  private getTodayKey(): string {
    return this.getDateKey(new Date());
  }

  private getDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }
}