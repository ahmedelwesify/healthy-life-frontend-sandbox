import { Component, inject, OnInit } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslationService } from '../../services/translation.service';

interface CardioExercise {
id: number;
name: string;
category: 'Indoor' | 'Outdoor' | 'Bodyweight';
type: 'Low Impact' | 'Moderate' | 'High Intensity';
description: string;
target: string;
difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
duration: string;
image: string;
}

interface CardioActivity {
id: number;
exerciseName: string;
duration: number;
distance: number | null;
calories: number | null;
date: string;
}

@Component({
selector: 'app-cardio',
standalone: true,
imports: [FormsModule, DecimalPipe],
templateUrl: './cardio.html',
styleUrl: './cardio.css',
})
export class Cardio implements OnInit {
readonly translation = inject(TranslationService);

private readonly activitiesStorageKey = 'healthyLifeCardioActivities';

ngOnInit(): void {
  this.loadActivities();
}

private loadActivities(): void {
  try {
    const savedActivities = localStorage.getItem(this.activitiesStorageKey);
    if (!savedActivities) {
      this.recentActivities = [];
      return;
    }

    const parsed: unknown = JSON.parse(savedActivities);
    if (!Array.isArray(parsed)) {
      this.recentActivities = [];
      return;
    }

    this.recentActivities = parsed
      .filter((item): item is CardioActivity => {
        return !!item &&
          typeof item.id === 'number' &&
          typeof item.exerciseName === 'string' &&
          typeof item.duration === 'number' &&
          (item.distance === null || typeof item.distance === 'number') &&
          (item.calories === null || typeof item.calories === 'number') &&
          typeof item.date === 'string';
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  } catch {
    this.recentActivities = [];
    this.activityMessage = this.translation.translate('cardioErrorLoad');
  }
}

private persistActivities(): boolean {
  try {
    localStorage.setItem(
      this.activitiesStorageKey,
      JSON.stringify(this.recentActivities)
    );
    return true;
  } catch {
    this.activityMessage = this.translation.translate('cardioErrorSave');
    return false;
  }
}

translateExerciseName(name: string): string {
  const keys: Record<string, string> = {
    'Treadmill Walking': 'cardioTreadmillWalking', 'Treadmill Running': 'cardioTreadmillRunning',
    'Incline Walking': 'cardioInclineWalking', 'Stationary Cycling': 'cardioStationaryCycling',
    'Elliptical Machine': 'cardioEllipticalMachine', 'Rowing Machine': 'cardioRowingMachine',
    'Stair Climber': 'cardioStairClimber', 'Jump Rope': 'cardioJumpRope',
    'Outdoor Walking': 'cardioOutdoorWalking', 'Outdoor Running': 'cardioOutdoorRunning',
    'Jogging': 'cardioJogging', 'Outdoor Cycling': 'cardioOutdoorCycling',
    'Swimming': 'cardioSwimming', 'Hiking': 'cardioHiking', 'Outdoor Sprinting': 'cardioOutdoorSprinting',
    'Jumping Jacks': 'cardioJumpingJacks', 'Burpees': 'cardioBurpees',
    'Mountain Climbers': 'cardioMountainClimbers', 'High Knees': 'cardioHighKnees',
    'Butt Kicks': 'cardioButtKicks', 'Jump Squats': 'cardioJumpSquats',
    'Skater Jumps': 'cardioSkaterJumps', 'Shadow Boxing': 'cardioShadowBoxing',
    'Bear Crawl': 'cardioBearCrawl'
  };
  const key = keys[name];
  return key ? this.translation.translate(key) : name;
}

translateValue(value: string): string {
  const keys: Record<string, string> = {
    'All': 'cardioAll', 'Indoor': 'cardioIndoor', 'Outdoor': 'cardioOutdoor',
    'Bodyweight': 'cardioBodyweight', 'Low Impact': 'cardioLowImpact',
    'Moderate': 'cardioModerate', 'High Intensity': 'cardioHighIntensity',
    'Beginner': 'cardioBeginner', 'Intermediate': 'cardioIntermediate', 'Advanced': 'cardioAdvanced',
    'Cardiovascular Endurance': 'cardioTargetEndurance',
    'Cardiovascular Fitness & Lower Body': 'cardioTargetFitnessLower',
    'Cardiovascular Fitness & Legs': 'cardioTargetFitnessLegs',
    'Full Body & Cardiovascular Fitness': 'cardioTargetFullBodyFitness',
    'Glutes & Legs': 'cardioTargetGlutesLegs', 'Legs & Cardiovascular Endurance': 'cardioTargetLegsEndurance',
    'Legs & Cardiovascular Fitness': 'cardioTargetLegsFitness', 'Full Body': 'cardioTargetFullBody',
    'Core & Full Body': 'cardioTargetCoreFull', 'Legs & Core': 'cardioTargetLegsCore',
    'Hamstrings & Cardiovascular Fitness': 'cardioTargetHamstringsFitness',
    'Quadriceps & Glutes': 'cardioTargetQuadsGlutes',
    'Upper Body & Cardiovascular Fitness': 'cardioTargetUpperBodyFitness'
  };
  const key = keys[value];
  return key ? this.translation.translate(key) : value;
}

translateDescription(description: string): string {
  const keys: Record<string, string> = {
    'Walk at a comfortable pace using a treadmill.':'cardioDescTreadmillWalking',
    'Run at a steady or challenging pace on a treadmill.':'cardioDescTreadmillRunning',
    'Walk on an inclined treadmill to increase workout intensity.':'cardioDescInclineWalking',
    'Cycle using a stationary bike at a controlled pace.':'cardioDescStationaryCycling',
    'Use an elliptical machine for a low-impact full-body workout.':'cardioDescElliptical',
    'Perform continuous rowing movements using a rowing machine.':'cardioDescRowing',
    'Climb continuous steps using a stair climbing machine.':'cardioDescStairClimber',
    'Jump continuously using a skipping rope.':'cardioDescJumpRope',
    'Walk outdoors at a comfortable and consistent pace.':'cardioDescOutdoorWalking',
    'Run outdoors while maintaining a steady pace.':'cardioDescOutdoorRunning',
    'Perform light continuous running at a comfortable pace.':'cardioDescJogging',
    'Ride a bicycle outdoors at a consistent pace.':'cardioDescOutdoorCycling',
    'Swim continuously using a comfortable swimming style.':'cardioDescSwimming',
    'Walk along outdoor trails with varying terrain and elevation.':'cardioDescHiking',
    'Perform short bursts of fast running with recovery periods.':'cardioDescSprinting',
    'Perform repeated jumps while moving your arms and legs.':'cardioDescJumpingJacks',
    'Combine squats, plank positions, and jumps in one movement.':'cardioDescBurpees',
    'Alternate driving your knees toward your chest from a plank position.':'cardioDescMountainClimbers',
    'Run in place while lifting your knees toward hip level.':'cardioDescHighKnees',
    'Jog in place while bringing your heels toward your glutes.':'cardioDescButtKicks',
    'Perform squats followed by controlled vertical jumps.':'cardioDescJumpSquats',
    'Jump laterally from one leg to the other with controlled landings.':'cardioDescSkaterJumps',
    'Practice boxing movements and punches without a partner.':'cardioDescShadowBoxing',
    'Move forward and backward while maintaining a bear crawl position.':'cardioDescBearCrawl'
  };
  const key = keys[description];
  return key ? this.translation.translate(key) : description;
}


// Category Filters
readonly categories: string[] = [
'All',
'Indoor',
'Outdoor',
'Bodyweight',
];

readonly intensityFilters: string[] = [
'All',
'Low Impact',
'Moderate',
'High Intensity',
];

selectedCategory = 'All';
selectedIntensity = 'All';
searchTerm = '';

// Selected Exercise
selectedExercise: CardioExercise | null = null;

// Activity Recording Fields
activityDuration = 30;
activityDistance: number | null = null;
activityDate = new Date().toISOString().slice(0, 10);
activityMessage = '';

// User activity history is loaded from LocalStorage.
recentActivities: CardioActivity[] = [];

// Activity Summary
get totalCalories(): number {
return this.recentActivities.reduce(
(total, activity) => total + (activity.calories ?? 0),
0
);
}

get totalDuration(): number {
return this.recentActivities.reduce(
(total, activity) => total + activity.duration,
0
);
}

get totalDistance(): number {
return this.recentActivities.reduce(
(total, activity) => total + (activity.distance ?? 0),
0
);
}

get totalActivities(): number {
return this.recentActivities.length;
}

// Cardio Exercises Library
readonly exercises: CardioExercise[] = [


// Indoor Exercises
{
  id: 1,
  name: 'Treadmill Walking',
  category: 'Indoor',
  type: 'Low Impact',
  description: 'Walk at a comfortable pace using a treadmill.',
  target: 'Cardiovascular Endurance',
  difficulty: 'Beginner',
  duration: '20–40 min',
  image: 'assets/exercises/Walking_Treadmill.jpg',
},
{
  id: 2,
  name: 'Treadmill Running',
  category: 'Indoor',
  type: 'High Intensity',
  description: 'Run at a steady or challenging pace on a treadmill.',
  target: 'Cardiovascular Endurance',
  difficulty: 'Intermediate',
  duration: '15–30 min',
  image: 'assets/exercises/Running_Treadmill.jpg',
},
{
  id: 3,
  name: 'Incline Walking',
  category: 'Indoor',
  type: 'Moderate',
  description: 'Walk on an inclined treadmill to increase workout intensity.',
  target: 'Cardiovascular Fitness & Lower Body',
  difficulty: 'Beginner',
  duration: '15–30 min',
  image: '',
},
{
  id: 4,
  name: 'Stationary Cycling',
  category: 'Indoor',
  type: 'Low Impact',
  description: 'Cycle using a stationary bike at a controlled pace.',
  target: 'Cardiovascular Fitness & Legs',
  difficulty: 'Beginner',
  duration: '20–40 min',
  image: 'assets/exercises/Bicycling_Stationary.jpg',
},
{
  id: 5,
  name: 'Elliptical Machine',
  category: 'Indoor',
  type: 'Moderate',
  description: 'Use an elliptical machine for a low-impact full-body workout.',
  target: 'Full Body & Cardiovascular Fitness',
  difficulty: 'Beginner',
  duration: '20–30 min',
  image: 'assets/exercises/Elliptical_Trainer.jpg',
},
{
  id: 6,
  name: 'Rowing Machine',
  category: 'Indoor',
  type: 'High Intensity',
  description: 'Perform continuous rowing movements using a rowing machine.',
  target: 'Full Body & Cardiovascular Fitness',
  difficulty: 'Intermediate',
  duration: '10–25 min',
  image: 'assets/exercises/Rowing_Stationary.jpg',
},
{
  id: 7,
  name: 'Stair Climber',
  category: 'Indoor',
  type: 'High Intensity',
  description: 'Climb continuous steps using a stair climbing machine.',
  target: 'Glutes & Legs',
  difficulty: 'Intermediate',
  duration: '10–20 min',
  image: 'assets/exercises/Stairmaster.jpg',
},
{
  id: 8,
  name: 'Jump Rope',
  category: 'Indoor',
  type: 'High Intensity',
  description: 'Jump continuously using a skipping rope.',
  target: 'Full Body & Cardiovascular Fitness',
  difficulty: 'Intermediate',
  duration: '5–20 min',
  image: 'assets/exercises/Rope_Jumping.jpg',
},

// Outdoor Exercises
{
  id: 9,
  name: 'Outdoor Walking',
  category: 'Outdoor',
  type: 'Low Impact',
  description: 'Walk outdoors at a comfortable and consistent pace.',
  target: 'Cardiovascular Endurance',
  difficulty: 'Beginner',
  duration: '20–60 min',
  image: 'assets/exercises/Outdoor_Walking.jpg',
},
{
  id: 10,
  name: 'Outdoor Running',
  category: 'Outdoor',
  type: 'High Intensity',
  description: 'Run outdoors while maintaining a steady pace.',
  target: 'Cardiovascular Endurance',
  difficulty: 'Intermediate',
  duration: '15–40 min',
  image: 'assets/exercises/Trail_Running_Walking.jpg',
},
{
  id: 11,
  name: 'Jogging',
  category: 'Outdoor',
  type: 'Moderate',
  description: 'Perform light continuous running at a comfortable pace.',
  target: 'Cardiovascular Endurance',
  difficulty: 'Beginner',
  duration: '15–30 min',
  image: 'assets/exercises/Jogging.jpg',
},
{
  id: 12,
  name: 'Outdoor Cycling',
  category: 'Outdoor',
  type: 'Moderate',
  description: 'Ride a bicycle outdoors at a consistent pace.',
  target: 'Cardiovascular Fitness & Legs',
  difficulty: 'Beginner',
  duration: '20–60 min',
  image: 'assets/exercises/Outdoor_Cycling.jpg',
},
{
  id: 13,
  name: 'Swimming',
  category: 'Outdoor',
  type: 'Moderate',
  description: 'Swim continuously using a comfortable swimming style.',
  target: 'Full Body & Cardiovascular Fitness',
  difficulty: 'Intermediate',
  duration: '15–40 min',
  image: 'assets/exercises/Swimming.jpg',
},
{
  id: 14,
  name: 'Hiking',
  category: 'Outdoor',
  type: 'Moderate',
  description: 'Walk along outdoor trails with varying terrain and elevation.',
  target: 'Legs & Cardiovascular Endurance',
  difficulty: 'Intermediate',
  duration: '30–90 min',
  image: 'assets/exercises/Hiking.jpg',
},
{
  id: 15,
  name: 'Outdoor Sprinting',
  category: 'Outdoor',
  type: 'High Intensity',
  description: 'Perform short bursts of fast running with recovery periods.',
  target: 'Legs & Cardiovascular Fitness',
  difficulty: 'Advanced',
  duration: '10–20 min',
  image: 'assets/exercises/Outdoor_Sprinting.jpg',
},

// Bodyweight Exercises
{
  id: 16,
  name: 'Jumping Jacks',
  category: 'Bodyweight',
  type: 'Moderate',
  description: 'Perform repeated jumps while moving your arms and legs.',
  target: 'Full Body',
  difficulty: 'Beginner',
  duration: '5–15 min',
  image: 'assets/exercises/Jumping_Jacks.jpg',
},
{
  id: 17,
  name: 'Burpees',
  category: 'Bodyweight',
  type: 'High Intensity',
  description: 'Combine squats, plank positions, and jumps in one movement.',
  target: 'Full Body',
  difficulty: 'Advanced',
  duration: '5–15 min',
  image: 'assets/exercises/Burpees.jpg',
},
{
  id: 18,
  name: 'Mountain Climbers',
  category: 'Bodyweight',
  type: 'High Intensity',
  description: 'Alternate driving your knees toward your chest from a plank position.',
  target: 'Core & Full Body',
  difficulty: 'Intermediate',
  duration: '5–15 min',
  image: 'assets/exercises/Mountain_Climbers.jpg',
},
{
  id: 19,
  name: 'High Knees',
  category: 'Bodyweight',
  type: 'High Intensity',
  description: 'Run in place while lifting your knees toward hip level.',
  target: 'Legs & Core',
  difficulty: 'Intermediate',
  duration: '5–10 min',
  image: '',
},
{
  id: 20,
  name: 'Butt Kicks',
  category: 'Bodyweight',
  type: 'Moderate',
  description: 'Jog in place while bringing your heels toward your glutes.',
  target: 'Hamstrings & Cardiovascular Fitness',
  difficulty: 'Beginner',
  duration: '5–10 min',
  image: '',
},
{
  id: 21,
  name: 'Jump Squats',
  category: 'Bodyweight',
  type: 'High Intensity',
  description: 'Perform squats followed by controlled vertical jumps.',
  target: 'Quadriceps & Glutes',
  difficulty: 'Advanced',
  duration: '5–10 min',
  image: 'assets/exercises/Freehand_Jump_Squat.jpg',
},
{
  id: 22,
  name: 'Skater Jumps',
  category: 'Bodyweight',
  type: 'High Intensity',
  description: 'Jump laterally from one leg to the other with controlled landings.',
  target: 'Glutes & Legs',
  difficulty: 'Intermediate',
  duration: '5–15 min',
  image: '',
},
{
  id: 23,
  name: 'Shadow Boxing',
  category: 'Bodyweight',
  type: 'Moderate',
  description: 'Practice boxing movements and punches without a partner.',
  target: 'Upper Body & Cardiovascular Fitness',
  difficulty: 'Beginner',
  duration: '10–20 min',
  image: 'assets/exercises/Shadow_Boxing.jpg',
},
{
  id: 24,
  name: 'Bear Crawl',
  category: 'Bodyweight',
  type: 'Moderate',
  description: 'Move forward and backward while maintaining a bear crawl position.',
  target: 'Core & Full Body',
  difficulty: 'Intermediate',
  duration: '5–10 min',
  image: 'assets/exercises/Bear_Crawl.jpg',
},


];

// Filter Exercises
get filteredExercises(): CardioExercise[] {
return this.exercises.filter((exercise) => {


  const matchesCategory =
    this.selectedCategory === 'All' ||
    exercise.category === this.selectedCategory;

  const matchesIntensity =
    this.selectedIntensity === 'All' ||
    exercise.type === this.selectedIntensity;

  const term = this.searchTerm.trim().toLowerCase();
  const matchesSearch =
    exercise.name.toLowerCase().includes(term) ||
    this.translateExerciseName(exercise.name).toLowerCase().includes(term);

  return matchesCategory && matchesIntensity && matchesSearch;
});


}

// Filter Selection
selectCategory(category: string): void {
this.selectedCategory = category;
}

selectIntensity(intensity: string): void {
this.selectedIntensity = intensity;
}

// Search
searchExercises(value: string): void {
this.searchTerm = value;
}

// Exercise Details
viewExercise(exercise: CardioExercise): void {
this.selectedExercise = exercise;
this.activityMessage = '';
this.activityDuration = 30;
this.activityDistance = null;
this.activityDate = new Date().toISOString().slice(0, 10);
}

closeExerciseDetails(): void {
this.selectedExercise = null;
}

// Save Activity (temporary frontend-only implementation)
saveActivity(): void {
  if (!this.selectedExercise) {
    return;
  }

  if (!Number.isFinite(this.activityDuration) || this.activityDuration <= 0) {
    this.activityMessage = this.translation.translate('cardioErrorDuration');
    return;
  }

  if (!this.activityDate) {
    this.activityMessage = this.translation.translate('cardioErrorDate');
    return;
  }

  if (
    this.activityDistance !== null &&
    (!Number.isFinite(this.activityDistance) || this.activityDistance < 0)
  ) {
    this.activityMessage = this.translation.translate('cardioErrorDistance');
    return;
  }

  const newActivity: CardioActivity = {
    id: Date.now(),
    exerciseName: this.selectedExercise.name,
    duration: this.activityDuration,
    distance: this.activityDistance,
    calories: null,
    date: this.activityDate,
  };

  const previousActivities = this.recentActivities;
  this.recentActivities = [newActivity, ...this.recentActivities];

  if (!this.persistActivities()) {
    this.recentActivities = previousActivities;
    return;
  }

  this.activityMessage = '';
  this.selectedExercise = null;
  this.activityDuration = 30;
  this.activityDistance = null;
  this.activityDate = new Date().toISOString().slice(0, 10);
}

// Activity Form
updateDuration(value: number): void {
this.activityDuration = Math.max(1, Number(value) || 1);
}

updateDistance(value: number): void {
this.activityDistance =
value > 0 ? Number(value) : null;
}

// Reset Filters
resetFilters(): void {
this.selectedCategory = 'All';
this.selectedIntensity = 'All';
this.searchTerm = '';
}
}
