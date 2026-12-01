import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, of } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { PostService } from '../../core/services/post.service';
import { TopicService } from '../../core/services/topic.service';
import { ApiError } from '../../core/models/api-error.model';
import { BackButton } from '../../shared/components/back-button/back-button';

@Component({
  selector: 'app-post-create',
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, BackButton],
  templateUrl: './post-create.html',
  styleUrl: './post-create.scss',
})
export class PostCreate {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly postService = inject(PostService);
  private readonly router = inject(Router);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly topicsError = signal(false);

  // Tous les thèmes, pour la liste déroulante (liste vide + message si le chargement échoue)
  protected readonly topics = toSignal(
    inject(TopicService)
      .getAll()
      .pipe(
        catchError(() => {
          this.topicsError.set(true);
          return of([]);
        }),
      ),
    { initialValue: [] },
  );

  // Mêmes règles que CreatePostRequest côté back
  protected readonly form = this.fb.group({
    topicId: this.fb.control<number | null>(null, Validators.required),
    title: ['', [Validators.required, Validators.maxLength(255)]],
    content: ['', [Validators.required, Validators.maxLength(10000)]],
  });

  protected submit(): void {
    const { topicId, title, content } = this.form.getRawValue();

    if (this.form.invalid || topicId === null) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.postService.create({ topicId, title, content }).subscribe({
      // Redirection vers le détail du nouvel article
      next: (post) => this.router.navigate(['/posts', post.id]),
      error: (error: HttpErrorResponse) => {
        this.submitting.set(false);
        this.handleError(error);
      },
    });
  }

  private handleError(error: HttpErrorResponse): void {
    const apiError = error.error as ApiError | null;

    // 400 : erreurs de validation du back, affichées sous chaque champ concerné
    if (error.status === 400 && apiError?.errors) {
      for (const [field, message] of Object.entries(apiError.errors)) {
        this.form.get(field)?.setErrors({ server: message });
      }
      return;
    }

    if (error.status === 0) {
      this.errorMessage.set('Impossible de contacter le serveur. Veuillez réessayer.');
      return;
    }

    // 404 (thème introuvable) et autres : message du back
    this.errorMessage.set(apiError?.message ?? 'Une erreur est survenue. Veuillez réessayer.');
  }
}