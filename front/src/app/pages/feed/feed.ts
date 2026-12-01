import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { PostService } from '../../core/services/post.service';
import { Post, SortOrder } from '../../core/models/post.model';
import { PostCard } from '../../shared/components/post-card/post-card';

@Component({
  selector: 'app-feed',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule, PostCard],
  templateUrl: './feed.html',
  styleUrl: './feed.scss',
})
export class Feed {
  private readonly postService = inject(PostService);
  private readonly destroyRef = inject(DestroyRef);

  // Ordre d'affichage : du plus récent au plus ancien par défaut
  protected readonly sort = signal<SortOrder>('desc');

  protected readonly posts = signal<Post[]>([]);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);

  constructor() {
    this.loadFeed();
  }

  protected toggleSort(): void {
    this.sort.update((current) => (current === 'desc' ? 'asc' : 'desc'));
    this.loadFeed();
  }

  private loadFeed(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.postService
      .getFeed(this.sort())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (posts) => {
          this.posts.set(posts);
          this.loading.set(false);
        },
        error: () => {
          // Un 401 est déjà géré par l'intercepteur (déconnexion + /login)
          this.errorMessage.set('Impossible de charger les articles. Veuillez réessayer.');
          this.loading.set(false);
        },
      });
  }
}