import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Auth } from '../../../../services/auth/auth';
import {
  CommandeService,
  CommandeTrackingEventDto,
  ModeCommande,
} from '../../../../services/commande.service';
import { I18nService, TranslationKey } from '../../../../services/i18n.service';

interface TrackingStep {
  key: 'RECUE' | 'EN_PREPARATION' | 'PRETE' | 'TERMINEE';
  labelKey: TranslationKey;
  descriptionKey: TranslationKey;
}

@Component({
  selector: 'app-suivi-commande',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './suivi.html',
  styleUrl: './suivi.css',
})
export class SuiviCommande implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(Auth);
  readonly i18n = inject(I18nService);
  private readonly commandeService = inject(CommandeService);
  private readonly platformId = inject(PLATFORM_ID);

  private streamController: AbortController | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private notifiedReady = false;

  readonly steps: TrackingStep[] = [
    { key: 'RECUE', labelKey: 'tracking.stepRecue', descriptionKey: 'tracking.stepRecueDesc' },
    {
      key: 'EN_PREPARATION',
      labelKey: 'tracking.stepPrep',
      descriptionKey: 'tracking.stepPrepDesc',
    },
    { key: 'PRETE', labelKey: 'tracking.stepPrete', descriptionKey: 'tracking.stepPreteDesc' },
    { key: 'TERMINEE', labelKey: 'tracking.stepTerminee', descriptionKey: 'tracking.stepTermineeDesc' },
  ];

  readonly suivi = signal<CommandeTrackingEventDto | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly connectionMode = signal<'live' | 'polling' | 'closed'>('live');
  readonly notificationsSupported = signal(false);
  readonly notificationsEnabled = signal(false);

  readonly activeStepIndex = computed(() => {
    const etape = this.suivi()?.etapeClient;
    if (!etape || etape === 'ANNULEE') return -1;
    return this.steps.findIndex((s) => s.key === etape);
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isSafeInteger(id) || id <= 0) {
      this.loading.set(false);
      this.errorMessage.set('Identifiant de commande invalide.');
      return;
    }

    if (!this.auth.getToken()) {
      this.loading.set(false);
      void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }

    if (isPlatformBrowser(this.platformId) && 'Notification' in window) {
      this.notificationsSupported.set(true);
      this.notificationsEnabled.set(Notification.permission === 'granted');
    }

    this.chargerInstantane(id, () => this.demarrerFluxTempsReel(id));
  }

  ngOnDestroy(): void {
    this.arreterSuivi();
  }

  actualiser(): void {
    const id = this.suivi()?.commandeId ?? Number(this.route.snapshot.paramMap.get('id'));
    if (Number.isSafeInteger(id) && id > 0) {
      this.errorMessage.set('');
      this.chargerInstantane(id);
    }
  }

  async activerNotifications(): Promise<void> {
    if (!isPlatformBrowser(this.platformId) || !('Notification' in window)) return;
    const permission = await Notification.requestPermission();
    this.notificationsEnabled.set(permission === 'granted');
  }

  isStepDone(index: number): boolean {
    return this.activeStepIndex() > index;
  }

  isStepCurrent(index: number): boolean {
    return this.activeStepIndex() === index;
  }

  libelleMode(mode: ModeCommande | null): string {
    return this.i18n.modeLabel(mode);
  }

  formatPrix(prix: number | null): string {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(prix ?? 0);
  }

  formatDate(dateIso: string | null): string {
    if (!dateIso) return '—';
    const date = new Date(dateIso);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('fr-MA', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  }

  private chargerInstantane(id: number, onSuccess?: () => void): void {
    this.commandeService.getSuiviCommande(id).subscribe({
      next: (event) => {
        this.appliquerEvent(event);
        this.loading.set(false);
        this.errorMessage.set('');
        onSuccess?.();
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        if (error.status === 404) {
          this.errorMessage.set('Commande introuvable ou accès non autorisé.');
        } else if (error.status === 401) {
          this.errorMessage.set('Votre session a expiré. Reconnectez-vous pour suivre votre commande.');
        } else if (error.status === 0) {
          this.errorMessage.set('Serveur momentanément injoignable. Nouvelle tentative automatique…');
        } else {
          this.errorMessage.set('Impossible de charger le suivi de cette commande.');
        }
      },
    });
  }

  private demarrerFluxTempsReel(id: number): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (this.suivi()?.estTerminee) {
      this.connectionMode.set('closed');
      return;
    }

    const token = this.auth.getToken();
    if (!token) return;

    this.arreterSuivi();
    this.streamController = new AbortController();
    this.connectionMode.set('live');

    void this.commandeService.subscribeSuiviStream(
      id,
      token,
      this.streamController.signal,
      (event) => {
        this.appliquerEvent(event);
        this.connectionMode.set(event.estTerminee ? 'closed' : 'live');
        if (event.estTerminee) {
          this.arreterSuivi();
        }
      },
      () => {
        // Repli réseau automatique vers le rafraîchissement périodique
        this.demarrerPolling(id);
      },
    );
  }

  private demarrerPolling(id: number): void {
    if (this.pollTimer || this.suivi()?.estTerminee) return;
    this.connectionMode.set('polling');
    this.pollTimer = setInterval(() => {
      if (this.suivi()?.estTerminee) {
        this.arreterSuivi();
        this.connectionMode.set('closed');
        return;
      }
      this.chargerInstantane(id);
    }, 8000);
  }

  private appliquerEvent(event: CommandeTrackingEventDto): void {
    this.suivi.set(event);
    if (event.estPrete && !this.notifiedReady) {
      this.notifiedReady = true;
      this.envoyerNotificationNavigateur(event.messageNotification);
    }
  }

  private envoyerNotificationNavigateur(message: string): void {
    if (
      !isPlatformBrowser(this.platformId) ||
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return;
    }
    try {
      new Notification('Dar Dmana · QuickOrder', { body: message });
    } catch {
      // Ignorer si les notifications système sont bloquées
    }
  }

  private arreterSuivi(): void {
    if (this.streamController) {
      this.streamController.abort();
      this.streamController = null;
    }
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }
}
