import { TestBed } from '@angular/core/testing';
import { I18nService } from './i18n.service';

describe('I18nService', () => {
  let service: I18nService;

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.dir = 'ltr';
    document.documentElement.lang = 'fr';
    TestBed.configureTestingModule({});
    service = TestBed.inject(I18nService);
  });

  it('defaults to French and switches cleanly to Moroccan Darija in Arabic script with RTL', () => {
    expect(service.lang()).toBe('fr');
    expect(document.documentElement.dir).toBe('ltr');
    expect(service.t('nav.login')).toBe('Se connecter');
    expect(service.t('home.aboutEyebrow')).toBe('Notre histoire');
    expect(service.statusLabel('PRETE')).toBe('Prête');
    expect(service.modeLabel('A_DOMICILE')).toBe('Livraison à domicile');

    service.setLang('ar');
    expect(service.lang()).toBe('ar');
    expect(service.isArabic()).toBe(true);
    expect(document.documentElement.lang).toBe('ary');
    expect(document.documentElement.dir).toBe('rtl');
    expect(localStorage.getItem('quickorder_lang')).toBe('ar');
    expect(service.t('nav.login')).toBe('دخل');
    expect(service.t('nav.logout')).toBe('خرج');
    expect(service.t('home.aboutEyebrow')).toBe('الحكاية ديالنا');
    expect(service.statusLabel('PRETE')).toBe('واجد');
    expect(service.modeLabel('A_DOMICILE')).toBe('ليفريزون للدار');
  });

  it('toggles between fr and ar', () => {
    service.toggleLang();
    expect(service.lang()).toBe('ar');
    service.toggleLang();
    expect(service.lang()).toBe('fr');
    expect(document.documentElement.dir).toBe('ltr');
  });
});
