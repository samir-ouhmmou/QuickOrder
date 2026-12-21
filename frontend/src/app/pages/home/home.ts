import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../services/i18n.service';
import { Hero } from './sections/hero/hero';
import { Chefs } from './sections/chefs/chefs';

interface Service {
  number: string;
  title: string;
  description: string;
}

interface GalleryImage {
  src: string;
  alt: string;
  title: string;
}

interface Testimonial {
  quote: string;
  occasion: string;
}

@Component({
  selector: 'app-home',
  imports: [Hero, Chefs, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  readonly i18n = inject(I18nService);

  readonly services = computed<Service[]>(() => [
    {
      number: '01',
      title: this.i18n.t('home.service1Title'),
      description: this.i18n.t('home.service1Desc'),
    },
    {
      number: '02',
      title: this.i18n.t('home.service2Title'),
      description: this.i18n.t('home.service2Desc'),
    },
    {
      number: '03',
      title: this.i18n.t('home.service3Title'),
      description: this.i18n.t('home.service3Desc'),
    },
  ]);

  readonly gallery = computed<GalleryImage[]>(() => [
    { src: '/images/plats/tajine.avif', alt: this.i18n.t('home.gallery1'), title: this.i18n.t('home.gallery1') },
    { src: '/images/plats/pastilla.avif', alt: this.i18n.t('home.gallery2'), title: this.i18n.t('home.gallery2') },
    { src: '/images/plats/conscous.avif', alt: this.i18n.t('home.gallery3'), title: this.i18n.t('home.gallery3') },
    { src: '/images/plats/na3na3.avif', alt: this.i18n.t('home.gallery4'), title: this.i18n.t('home.gallery4') },
  ]);

  readonly testimonials = computed<Testimonial[]>(() => [
    {
      quote: this.i18n.t('home.testi1Quote'),
      occasion: this.i18n.t('home.testi1Occasion'),
    },
    {
      quote: this.i18n.t('home.testi2Quote'),
      occasion: this.i18n.t('home.testi2Occasion'),
    },
    {
      quote: this.i18n.t('home.testi3Quote'),
      occasion: this.i18n.t('home.testi3Occasion'),
    },
  ]);
}
