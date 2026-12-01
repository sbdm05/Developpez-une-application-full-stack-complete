import { Component, inject } from '@angular/core';
import { switchMap } from 'rxjs';
import { TopicService } from '../../core/services/topic.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { TopicCard } from '../../shared/components/topic-card/topic-card';

@Component({
  selector: 'app-topics',
  imports: [TopicCard],
  templateUrl: './topics.html',
  styleUrl: './topics.scss',
})
export class Topics {
// Provisoire : liste chargée une fois, sans abonnement
  protected readonly topics = toSignal(inject(TopicService).getAll(), { initialValue: [] });
}