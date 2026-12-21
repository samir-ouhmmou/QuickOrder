import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../services/auth/auth';
import { I18nService } from '../../services/i18n.service';

const memesMotsDePasse = (group: AbstractControl): ValidationErrors | null =>
  group.get('motDePasse')?.value === group.get('confirmation')?.value ? null : { differents: true };

@Component({
  selector: 'app-inscription',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './inscription.html',
  styleUrl: '../login/login.css',
})
export class Inscription {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(Auth);
  readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  // Mêmes règles que le backend (InscriptionRequestDto).
  readonly form = this.fb.nonNullable.group(
    {
      prenom: ['', [Validators.required, Validators.maxLength(100)]],
      nom: ['', [Validators.required, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
      motDePasse: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirmation: ['', [Validators.required]],
    },
    { validators: memesMotsDePasse },
  );

  readonly loading = signal(false);
  readonly showPassword = signal(false);
  readonly message = signal<string | null>(null);
  readonly emailDejaUtilise = signal(false);

  invalid(field: 'prenom' | 'nom' | 'email' | 'motDePasse' | 'confirmation'): boolean {
    const control = this.form.controls[field];
    const touched = control.dirty || control.touched;
    if (field === 'confirmation') {
      return touched && (control.invalid || this.form.hasError('differents'));
    }
    return touched && control.invalid;
  }

  togglePassword(): void {
    this.showPassword.update((value) => !value);
  }

  submit(): void {
    this.message.set(null);
    this.emailDejaUtilise.set(false);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { prenom, nom, email, motDePasse } = this.form.getRawValue();
    this.loading.set(true);
    this.auth.inscrire({ prenom, nom, email, motDePasse }).subscribe({
      next: (compte) => {
        this.loading.set(false);
        void this.router.navigate(['/login'], { queryParams: { inscrit: 1, email: compte.email } });
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        if (error.status === 409) {
          this.emailDejaUtilise.set(true);
          this.message.set('Un compte existe déjà avec cet email.');
        } else if (error.status === 400 && typeof error.error?.message === 'string') {
          this.message.set(error.error.message);
        } else if (error.status === 0) {
          this.message.set('Impossible de joindre le serveur. Vérifiez que le backend est démarré.');
        } else {
          this.message.set("L'inscription est momentanément indisponible. Réessayez plus tard.");
        }
      },
    });
  }
}
