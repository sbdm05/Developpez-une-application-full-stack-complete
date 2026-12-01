import { Component, DestroyRef, OnInit, inject, input, numberAttribute, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { PostService } from '../../core/services/post.service';
import { Post } from '../../core/models/post.model';
import { BackButton } from '../../shared/components/back-button/back-button';

@Component({
  selector: 'app-post-detail',
  imports: [DatePipe, MatProgressSpinnerModule, BackButton],
  templateUrl: './post-detail.html',
  styleUrl: './post-detail.scss',
})
export class PostDetail implements OnInit {
  // Paramètre ":id" de la route posts/:id, transmis par le routeur et converti en nombre
  readonly id = input.required({ transform: numberAttribute });

  private readonly postService = inject(PostService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly post = signal<Post | null>(null);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);

  // Les inputs ne sont pas encore disponibles dans le constructeur : on charge dans ngOnInit
  ngOnInit(): void {
    const id = this.id();

    // /posts/abc → id = NaN : inutile d'appeler le back
    if (Number.isNaN(id)) {
      this.errorMessage.set('Article introuvable.');
      this.loading.set(false);
      return;
    }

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
}