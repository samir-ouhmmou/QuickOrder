import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ClientProfilDto, ClientProfilService } from '../../../services/client/client-profil.service';
import { I18nService } from '../../../services/i18n.service';

@Component({
  selector: 'app-client-profil',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './profil.html',
  styleUrl: './profil.css',
})
export class ProfilClient implements OnInit {
  private readonly profilService = inject(ClientProfilService);
  private readonly formBuilder = inject(FormBuilder);
  readonly i18n = inject(I18nService);

  readonly profil = signal<ClientProfilDto | null>(null);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly profilForm = this.formBuilder.nonNullable.group({
    nom: ['', [Validators.required, Validators.maxLength(100)]],
    prenom: ['', [Validators.required, Validators.maxLength(100)]],
  });

  ngOnInit(): void {
    this.profilService.getProfil().subscribe({
      next: (profil) => {
        this.profil.set(profil);
        this.profilForm.setValue({ nom: profil.nom, prenom: profil.prenom });
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Erreur lors du chargement du profil client.', error);
        this.errorMessage.set(
          error.status === 401
            ? 'Votre session a expiré. Reconnectez-vous pour consulter votre profil.'
            : 'Impossible de charger votre profil. Veuillez réessayer plus tard.',
        );
        this.loading.set(false);
      },
    });
  }

  modifierProfil(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
    if (this.profilForm.invalid) {
      this.profilForm.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.profilService.modifierProfil(this.profilForm.getRawValue()).subscribe({
      next: (profil) => {
        this.profil.set(profil);
        this.profilForm.setValue({ nom: profil.nom, prenom: profil.prenom });
        this.successMessage.set('Votre profil a été mis à jour.');
        this.saving.set(false);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Erreur lors de la modification du profil client.', error);
        this.errorMessage.set(
          error.status === 401
            ? 'Votre session a expiré. Reconnectez-vous pour modifier votre profil.'
            : 'Impossible de modifier votre profil. Veuillez vérifier les informations et réessayer.',
        );
        this.saving.set(false);
      },
    });
  }
}
