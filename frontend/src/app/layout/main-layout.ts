import { Component, inject } from '@angular/core';

import {
RouterOutlet,
RouterLink,
RouterLinkActive
} from '@angular/router';

import { TranslationService } from '../services/translation.service';

@Component({
selector: 'app-main-layout',
standalone: true,
imports: [
RouterOutlet,
RouterLink,
RouterLinkActive
],
templateUrl: './main-layout.html',
styleUrl: './main-layout.css'
})
export class MainLayout {

readonly translation = inject(TranslationService);

isSidebarOpen = false;

toggleSidebar(): void {
this.isSidebarOpen = !this.isSidebarOpen;
}

closeSidebar(): void {
this.isSidebarOpen = false;
}
}
