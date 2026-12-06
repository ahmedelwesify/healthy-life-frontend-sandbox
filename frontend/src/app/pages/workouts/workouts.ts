import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslationService } from '../../services/translation.service';

@Component({
  selector: 'app-workouts',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './workouts.html',
  styleUrl: './workouts.css',
})
export class Workouts {
  readonly translation = inject(TranslationService);
}
