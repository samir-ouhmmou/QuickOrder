import { Component, computed, inject } from '@angular/core';
import { I18nService } from '../../../../services/i18n.service';

interface Chef {
  name: string;
  role: string;
  bio: string;
  photo: string;
}

@Component({
  selector: 'app-chefs',
  templateUrl: './chefs.html',
  styleUrl: './chefs.css',
})
export class Chefs {
  readonly i18n = inject(I18nService);

  readonly chefs = computed<Chef[]>(() => [
    {
      name: this.i18n.t('home.chef1Name'),
      role: this.i18n.t('home.chef1Role'),
      bio: this.i18n.t('home.chef1Bio'),
      photo: '/images/samirxtaoufik.jpg',
    },
    {
      name: this.i18n.t('home.chef2Name'),
      role: this.i18n.t('home.chef2Role'),
      bio: this.i18n.t('home.chef2Bio'),
      photo: '/images/athman.jpg',
    },
  ]);
}
