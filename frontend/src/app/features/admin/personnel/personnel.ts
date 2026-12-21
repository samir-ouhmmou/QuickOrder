import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { AdminUtilisateurService } from '../../../services/admin/admin-utilisateur.service';

import {
  PersonnelRequest,
  PersonnelResponse,
  PersonnelRole,
} from '../../../core/Model/personnel.model';

@Component({
  selector: 'app-admin-personnel',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './personnel.html',
  styleUrl: './personnel.css',
})
export class Personnel implements OnInit {
  private service = inject(AdminUtilisateurService);

  personnel = signal<PersonnelResponse[]>([]);
  loading = signal(false);
  errorMessage = signal('');
  successMessage = signal('');

  showModal = signal(false);
  editingId = signal<number | null>(null);

  keyword = '';
  roleFilter = 'TOUS';
  readonly page = signal(0);
  readonly pageSize = 10;
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);

  roles: PersonnelRole[] = ['GERANT', 'CUISINIER', 'SERVEUR', 'CAISSIER'];

  form: PersonnelRequest = this.emptyForm();

  ngOnInit(): void {
    this.loadPersonnel();
  }

  private emptyForm(): PersonnelRequest {
    return {
      nom: '',
      prenom: '',
      email: '',
      motDePasse: '',
      role: 'SERVEUR',
    };
  }

  loadPersonnel(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.service
      .getPersonnelPage(this.page(), this.pageSize, this.keyword, this.roleFilter)
      .subscribe({
        next: (response) => {
          this.personnel.set(response.content);
          this.totalElements.set(response.totalElements);
          this.totalPages.set(response.totalPages);
          this.loading.set(false);
        },
        error: (error) => {
          console.error(error);
          this.errorMessage.set('Impossible de charger le personnel.');
          this.loading.set(false);
        },
      });
  }

  applyFilters(): void {
    this.page.set(0);
    this.loadPersonnel();
  }

  previousPage(): void {
    if (this.page() > 0) {
      this.page.update((p) => p - 1);
      this.loadPersonnel();
    }
  }

  nextPage(): void {
    if (this.page() + 1 < this.totalPages()) {
      this.page.update((p) => p + 1);
      this.loadPersonnel();
    }
  }

  get filteredPersonnel(): PersonnelResponse[] {
    return this.personnel();
  }

  get totalPersonnel(): number {
    return this.totalElements() || this.personnel().length;
  }

  get activePersonnel(): number {
    return this.personnel().filter((p) => p.actif).length;
  }

  get inactivePersonnel(): number {
    return this.personnel().filter((p) => !p.actif).length;
  }

  get gerants(): number {
    return this.personnel().filter((p) => p.role === 'GERANT').length;
  }

  openAddModal(): void {
    this.editingId.set(null);
    this.form = this.emptyForm();
    this.showModal.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  openEditModal(person: PersonnelResponse): void {
    this.editingId.set(person.id);

    this.form = {
      nom: person.nom,
      prenom: person.prenom,
      email: person.email,
      motDePasse: '',
      role: person.role,
    };

    this.showModal.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  closeModal(): void {
    this.showModal.set(false);
    this.form = this.emptyForm();
  }

  savePersonnel(): void {
    if (!this.form.nom.trim() || !this.form.prenom.trim() || !this.form.email.trim()) {
      this.errorMessage.set('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    if (this.editingId() === null && !this.form.motDePasse.trim()) {
      this.errorMessage.set('Le mot de passe est obligatoire.');
      return;
    }

    if (this.form.motDePasse && this.form.motDePasse.length < 8) {
      this.errorMessage.set('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }

    const id = this.editingId();

    const request: PersonnelRequest = {
      ...this.form,
      nom: this.form.nom.trim(),
      prenom: this.form.prenom.trim(),
      email: this.form.email.trim().toLowerCase(),
    };

    this.loading.set(true);
    this.errorMessage.set('');

    const operation =
      id === null
        ? this.service.ajouterPersonnel(request)
        : this.service.modifierPersonnel(id, request);

    operation.subscribe({
      next: () => {
        this.loading.set(false);
        this.closeModal();
        this.successMessage.set(
          id === null ? 'Employé ajouté avec succès.' : 'Informations modifiées avec succès.',
        );
        this.loadPersonnel();
      },
      error: (error) => {
        console.error(error);
        this.loading.set(false);
        this.errorMessage.set(error.error?.message || 'Une erreur est survenue.');
      },
    });
  }

  toggleStatus(person: PersonnelResponse): void {
    const nouveauStatut = !person.actif;

    const confirmation = confirm(
      `Voulez-vous ${nouveauStatut ? 'activer' : 'désactiver'} le compte de ${person.prenom} ${person.nom} ?`,
    );

    if (!confirmation) return;

    this.service.changerStatut(person.id, nouveauStatut).subscribe({
      next: () => {
        this.successMessage.set('Statut modifié avec succès.');
        this.loadPersonnel();
      },
      error: (error) => {
        console.error(error);
        this.errorMessage.set('Impossible de modifier le statut.');
      },
    });
  }

  deletePersonnel(person: PersonnelResponse): void {
    const confirmation = confirm(`Voulez-vous vraiment supprimer ${person.prenom} ${person.nom} ?`);

    if (!confirmation) return;

    this.service.supprimerPersonnel(person.id).subscribe({
      next: () => {
        this.successMessage.set('Employé supprimé avec succès.');
        this.loadPersonnel();
      },
      error: (error) => {
        console.error(error);
        this.errorMessage.set(
          error.error?.message ||
            'Suppression impossible. Cet employé possède peut-être des données associées.',
        );
      },
    });
  }

  getRoleLabel(role: PersonnelRole): string {
    const labels: Record<PersonnelRole, string> = {
      GERANT: 'Gérant',
      CUISINIER: 'Cuisinier',
      SERVEUR: 'Serveur',
      CAISSIER: 'Caissier',
    };

    return labels[role];
  }

  refresh(): void {
    this.keyword = '';
    this.roleFilter = 'TOUS';
    this.page.set(0);
    this.successMessage.set('');
    this.loadPersonnel();
  }
}
