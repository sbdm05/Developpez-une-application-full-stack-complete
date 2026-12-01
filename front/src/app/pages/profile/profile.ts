import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { UserService } from '../../core/services/user.service';
import { UpdateProfileRequest } from '../../core/models/profile.model';
import { ApiError } from '../../core/models/api-error.model';
import { PASSWORD_MESSAGE, PASSWORD_PATTERN } from '../../core/validators/password-policy';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatProgressSpinnerModule],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class Profile {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly userService = inject(UserService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly passwordMessage = PASSWORD_MESSAGE;

  // Chargement du profil
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);

  // Enregistrement
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);

  // Mêmes règles que UpdateProfileRequest côté back ; mot de passe facultatif
  protected readonly form = this.fb.group({
    username: ['', [Validators.required, Validators.maxLength(50)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    password: ['', Validators.pattern(PASSWORD_PATTERN)],
  });

  constructor() {
    this.loadProfile();
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { username, email, password } = this.form.getRawValue();
    // Mot de passe envoyé seulement s'il a été saisi (sinon, inchangé côté back)
    const request: UpdateProfileRequest = password ? { username, email, password } : { username, email };

    this.saving.set(true);
    this.saveError.set(null);

    this.userService
      .updateProfile(request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (profile) => {
          // Formulaire remis à l'état enregistré, mot de passe vidé
          this.form.reset({ username: profile.username, email: profile.email, password: '' });
          this.saving.set(false);
          this.snackBar.open('Profil mis à jour', 'OK', { duration: 3000 });
        },
        error: (error: HttpErrorResponse) => {
          this.saving.set(false);
          this.handleSaveError(error);
        },
      });
  }

  private loadProfile(): void {
    this.userService
      .getProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (profile) => {
          // Pré-remplissage : nom et e-mail ; le mot de passe reste vide
          this.form.patchValue({ username: profile.username, email: profile.email });
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set('Impossible de charger le profil. Veuillez réessayer.');
          this.loading.set(false);
        },
      });
  }

  private handleSaveError(error: HttpErrorResponse): void {
    const apiError = error.error as ApiError | null;

    // 400 : erreurs de validation du back, affichées sous chaque champ concerné
    if (error.status === 400 && apiError?.errors) {
      for (const [field, message] of Object.entries(apiError.errors)) {
        this.form.get(field)?.setErrors({ server: message });
      }
      return;
    }

    if (error.status === 0) {
      this.saveError.set('Impossible de contacter le serveur. Veuillez réessayer.');
      return;
    }

    // 409 (e-mail ou nom déjà utilisé) et autres : message du back
    this.saveError.set(apiError?.message ?? 'Une erreur est survenue. Veuillez réessayer.');
  }
}