import { Component, DestroyRef, OnInit, inject, input, numberAttribute, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { PostService } from '../../core/services/post.service';
import { CommentService } from '../../core/services/comment.service';
import { Post } from '../../core/models/post.model';
import { Comment } from '../../core/models/comment.model';
import { ApiError } from '../../core/models/api-error.model';
import { BackButton } from '../../shared/components/back-button/back-button';

@Component({
  selector: 'app-post-detail',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    BackButton,
  ],
  templateUrl: './post-detail.html',
  styleUrl: './post-detail.scss',
})
export class PostDetail implements OnInit {
  // Paramètre ":id" de la route posts/:id, transmis par le routeur et converti en nombre
  readonly id = input.required({ transform: numberAttribute });

  private readonly postService = inject(PostService);
  private readonly commentService = inject(CommentService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  // Article
  protected readonly post = signal<Post | null>(null);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);

  // Commentaires
  protected readonly comments = signal<Comment[]>([]);
  protected readonly commentsError = signal<string | null>(null);
  protected readonly sending = signal(false);
  protected readonly sendError = signal<string | null>(null);

  // Même règle que CreateCommentRequest côté back
  protected readonly commentForm = this.fb.group({
    content: ['', [Validators.required, Validators.maxLength(2000)]],
  });

  // Les inputs ne sont pas encore disponibles dans le constructeur : on charge dans ngOnInit
  ngOnInit(): void {
    const id = this.id();

    // /posts/abc → id = NaN : inutile d'appeler le back
    if (Number.isNaN(id)) {
      this.errorMessage.set('Article introuvable.');
      this.loading.set(false);
      return;
    }

    this.loadPost(id);
    this.loadComments(id);
  }

  protected submitComment(): void {
    if (this.commentForm.invalid) {
      this.commentForm.markAllAsTouched();
      return;
    }

    this.sending.set(true);
    this.sendError.set(null);

    this.commentService
      .create(this.id(), this.commentForm.getRawValue())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (comment) => {
          // Ajout local à la fin de la liste (ordre du plus ancien au plus récent), sans recharger
          this.comments.update((list) => [...list, comment]);
          this.commentForm.reset();
          this.sending.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.sending.set(false);
          this.handleSendError(error);
        },
      });
  }

  private loadPost(id: number): void {
    this.postService
      .getById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (post) => {
          this.post.set(post);
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            error.status === 404 ? 'Article introuvable.' : "Impossible de charger l'article. Veuillez réessayer.",
          );
          this.loading.set(false);
        },
      });
  }

  private loadComments(id: number): void {
    this.commentService
      .getByPost(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (comments) => this.comments.set(comments),
        error: () => this.commentsError.set('Impossible de charger les commentaires.'),
      });
  }

  private handleSendError(error: HttpErrorResponse): void {
    const apiError = error.error as ApiError | null;

    // 400 : message du back affiché sous la zone de saisie
    if (error.status === 400 && apiError?.errors?.['content']) {
      this.commentForm.controls.content.setErrors({ server: apiError.errors['content'] });
      return;
    }

    if (error.status === 0) {
      this.sendError.set('Impossible de contacter le serveur. Veuillez réessayer.');
      return;
    }

    this.sendError.set(apiError?.message ?? "L'envoi du commentaire a échoué. Veuillez réessayer.");
  }
}