import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslationService } from '../../services/translation.service';

interface SleepRecord {
  id: number;
  sleepTime: string;
  wakeTime: string;
  duration: number;
  date: string;
  quality: string;
}

interface SleepDay {
  date: string;
  label: string;
  hours: number;
  height: number;
}

@Component({
  selector: 'app-sleep',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sleep.html',
  styleUrl: './sleep.css',
})
export class Sleep {
  private readonly storageKey = 'healthy-life-sleep-records';
  private readonly validQualities = ['Excellent', 'Good', 'Average', 'Poor'];

  constructor(public translationService: TranslationService) {}

  t(key: string): string {
    return this.translationService.translate(key);
  }

  // Read the user's sleep goal from Profile; retain 8 hours as a fallback.
  get sleepGoal(): number {
    try {
      const profileRaw = localStorage.getItem('healthyLifeProfile');
      const goalsRaw = localStorage.getItem('healthyLifeGoals');
      const profile = profileRaw
        ? JSON.parse(profileRaw) as { sleepGoal?: number }
        : {};
      const goals = goalsRaw
        ? JSON.parse(goalsRaw) as { sleepGoal?: number }
        : {};

      const goal = Number(goals.sleepGoal ?? profile.sleepGoal ?? 8);
      return Number.isFinite(goal) && goal > 0 ? goal : 8;
    } catch {
      return 8;
    }
  }

  sleepTime = '23:00';
  wakeTime = '07:00';
  sleepDate = this.getToday();
  sleepQuality = 'Good';

  records: SleepRecord[] = this.loadRecords();

  editingId: number | null = null;
  formError = '';
  formMessage = '';

  getToday(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  calculateDuration(sleep: string, wake: string): number {
    if (!this.isValidTime(sleep) || !this.isValidTime(wake) || sleep === wake) {
      return 0;
    }

    const [sleepHour, sleepMinute] = sleep.split(':').map(Number);
    const [wakeHour, wakeMinute] = wake.split(':').map(Number);

    let minutes =
      wakeHour * 60 + wakeMinute - (sleepHour * 60 + sleepMinute);

    // If wake-up time is earlier, assume the user woke up the next day.
    if (minutes < 0) minutes += 24 * 60;

    return minutes / 60;
  }

  get duration(): number {
    return this.calculateDuration(this.sleepTime, this.wakeTime);
  }

  // Overall average across all saved records.
  get averageDuration(): number {
    if (!this.records.length) return 0;

    return this.records.reduce(
      (total, record) => total + record.duration,
      0
    ) / this.records.length;
  }

  get latestRecord(): SleepRecord | null {
    if (!this.records.length) return null;

    return [...this.records].sort((a, b) => {
      const dateCompare = b.date.localeCompare(a.date);
      return dateCompare !== 0 ? dateCompare : b.id - a.id;
    })[0];
  }

  get totalRecords(): number {
    return this.records.length;
  }

  get goalProgress(): number {
    if (this.sleepGoal <= 0) return 0;
    return Math.min(
      Math.max((this.averageDuration / this.sleepGoal) * 100, 0),
      100
    );
  }

  get goalStatus(): string {
    if (!this.records.length) return this.t('sleepStartTracking');

    // Use the personal Profile goal, with a one-hour tolerance.
    if (this.averageDuration < this.sleepGoal - 1) {
      return this.t('sleepBelowRange');
    }

    if (this.averageDuration > this.sleepGoal + 1) {
      return this.t('sleepAboveRange');
    }

    return this.t('sleepWithinRange');
  }

  get weeklyData(): SleepDay[] {
    const days: SleepDay[] = [];
    const today = new Date();
    const dayKeys = [
      'sleepDaySun',
      'sleepDayMon',
      'sleepDayTue',
      'sleepDayWed',
      'sleepDayThu',
      'sleepDayFri',
      'sleepDaySat',
    ];

    for (let offset = 6; offset >= 0; offset--) {
      const day = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() - offset
      );
      const date = this.formatDate(day);
      const dayRecords = this.records.filter(record => record.date === date);

      const hours = dayRecords.length
        ? dayRecords.reduce((sum, record) => sum + record.duration, 0) /
          dayRecords.length
        : 0;

      days.push({
        date,
        label: this.t(dayKeys[day.getDay()]),
        hours,
        height: Math.min((hours / 10) * 100, 100),
      });
    }

    return days;
  }

  get weeklyAverage(): number {
    const recordedDays = this.weeklyData.filter(day => day.hours > 0);
    if (!recordedDays.length) return 0;

    return recordedDays.reduce((sum, day) => sum + day.hours, 0) /
      recordedDays.length;
  }

  saveSleep(): void {
    this.formError = '';
    this.formMessage = '';

    if (!this.sleepTime || !this.wakeTime || !this.sleepDate) {
      this.formError = this.t('sleepErrorRequired');
      return;
    }

    if (
      !this.isValidTime(this.sleepTime) ||
      !this.isValidTime(this.wakeTime) ||
      !this.isValidDate(this.sleepDate)
    ) {
      this.formError = this.t('sleepErrorRequired');
      return;
    }

    if (this.sleepDate > this.getToday()) {
      this.formError = this.t('sleepErrorFuture');
      return;
    }

    const duration = this.duration;
    if (duration <= 0 || duration > 16) {
      this.formError = this.t('sleepErrorDuration');
      return;
    }

    if (!this.validQualities.includes(this.sleepQuality)) {
      this.formError = this.t('sleepErrorRequired');
      return;
    }

    const duplicate = this.records.find(record =>
      record.date === this.sleepDate && record.id !== this.editingId
    );

    if (duplicate) {
      this.formError = this.t('sleepErrorDuplicate');
      return;
    }

    let nextRecords: SleepRecord[];

    if (this.editingId !== null) {
      nextRecords = this.records.map(record =>
        record.id === this.editingId
          ? {
              ...record,
              date: this.sleepDate,
              sleepTime: this.sleepTime,
              wakeTime: this.wakeTime,
              duration,
              quality: this.sleepQuality,
            }
          : record
      );
    } else {
      const record: SleepRecord = {
        id: Date.now(),
        sleepTime: this.sleepTime,
        wakeTime: this.wakeTime,
        duration,
        date: this.sleepDate,
        quality: this.sleepQuality,
      };

      nextRecords = [...this.records, record];
    }

    nextRecords.sort((a, b) => {
      const dateCompare = b.date.localeCompare(a.date);
      return dateCompare !== 0 ? dateCompare : b.id - a.id;
    });

    // Update the UI only after LocalStorage confirms the save.
    if (!this.persistRecords(nextRecords)) {
      this.formError = this.t('sleepStorageError');
      return;
    }

    this.records = nextRecords;
    this.formMessage = this.t(
      this.editingId !== null ? 'sleepUpdated' : 'sleepSaved'
    );
    this.cancelEdit();
  }

  editRecord(record: SleepRecord): void {
    this.editingId = record.id;
    this.sleepDate = record.date;
    this.sleepTime = record.sleepTime;
    this.wakeTime = record.wakeTime;
    this.sleepQuality = record.quality;
    this.formError = '';
    this.formMessage = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEdit(): void {
    this.editingId = null;
    this.sleepDate = this.getToday();
    this.sleepTime = '23:00';
    this.wakeTime = '07:00';
    this.sleepQuality = 'Good';
  }

  deleteRecord(id: number): void {
    if (!window.confirm(this.t('sleepConfirmDelete'))) return;

    const nextRecords = this.records.filter(record => record.id !== id);

    if (!this.persistRecords(nextRecords)) {
      this.formError = this.t('sleepStorageError');
      this.formMessage = '';
      return;
    }

    this.records = nextRecords;

    if (this.editingId === id) {
      this.cancelEdit();
    }

    this.formError = '';
    this.formMessage = this.t('sleepDeleted');
  }

  formatDuration(hours: number): string {
    const totalMinutes = Math.round(hours * 60);
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return `${h}${this.t('sleepHourShort')} ${m}${this.t('sleepMinuteShort')}`;
  }

  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private isValidTime(value: string): boolean {
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return false;

    const [hours, minutes] = value.split(':').map(Number);
    return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
  }

  private isValidDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    return date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day;
  }

  private loadRecords(): SleepRecord[] {
    try {
      const saved = localStorage.getItem(this.storageKey);
      if (!saved) return [];

      const parsed: unknown = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];

      return parsed.filter((item: unknown): item is SleepRecord => {
        if (!item || typeof item !== 'object') return false;

        const record = item as Partial<SleepRecord>;

        return (
          typeof record.id === 'number' &&
          Number.isFinite(record.id) &&
          typeof record.date === 'string' &&
          this.isValidDate(record.date) &&
          typeof record.sleepTime === 'string' &&
          this.isValidTime(record.sleepTime) &&
          typeof record.wakeTime === 'string' &&
          this.isValidTime(record.wakeTime) &&
          typeof record.duration === 'number' &&
          Number.isFinite(record.duration) &&
          record.duration > 0 &&
          record.duration <= 16 &&
          typeof record.quality === 'string' &&
          this.validQualities.includes(record.quality)
        );
      }).sort((a, b) => {
        const dateCompare = b.date.localeCompare(a.date);
        return dateCompare !== 0 ? dateCompare : b.id - a.id;
      });
    } catch {
      return [];
    }
  }

  private persistRecords(records: SleepRecord[]): boolean {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(records));
      return true;
    } catch {
      return false;
    }
  }
}
