import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TopicService } from '../../core/services/topic.service';
import { Topic } from '../../core/models/topic.model';
import { TopicCard } from '../../shared/components/topic-card/topic-card';

@Component({
  selector: 'app-topics',
  imports: [MatButtonModule, MatProgressSpinnerModule, TopicCard],
  templateUrl: './topics.html',
  styleUrl: './topics.scss',
})
export class Topics {
  private readonly topicService = inject(TopicService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly topics = signal<Topic[]>([]);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);

  // Abonnement en cours : id du thème dont le bouton est désactivé pendant la requête
  protected readonly pendingId = signal<number | null>(null);
  // Échec d'un abonnement (la liste reste affichée)
  protected readonly actionError = signal<string | null>(null);

  constructor() {
    this.loadTopics();
  }

  protected subscribeTo(topic: Topic): void {
    this.pendingId.set(topic.id);
    this.actionError.set(null);

    this.topicService
      .subscribeToTopic(topic.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          // Mise à jour locale : seul ce thème passe à "Déjà abonné", sans recharger la liste
          this.topics.update((list) =>
            list.map((t) => (t.id === topic.id ? { ...t, subscribed: true } : t)),
          );
          this.pendingId.set(null);
        },
        error: () => {
          this.actionError.set(`L'abonnement au thème « ${topic.name} » a échoué. Veuillez réessayer.`);
          this.pendingId.set(null);
        },
      });
  }

  private loadTopics(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.topicService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (topics) => {
          this.topics.set(topics);
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set('Impossible de charger les thèmes. Veuillez réessayer.');
          this.loading.set(false);
        },
      });
  }
}