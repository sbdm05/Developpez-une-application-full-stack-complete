import { Component, inject } from '@angular/core';
import { switchMap } from 'rxjs';
import { TopicService } from '../../core/services/topic.service';

@Component({
  selector: 'app-topics',
  imports: [],
  templateUrl: './topics.html',
  styleUrl: './topics.scss',
})
export class Topics {
  constructor() {
    const topicService = inject(TopicService);

    // 1. Liste des thèmes avec leur état d'abonnement
    topicService.getAll().subscribe((topics) => console.log('avant', topics));

    // 2. Abonnement au thème 2, puis relecture de la liste
    topicService
      .unsubscribeFromTopic(2)
      .pipe(switchMap(() => topicService.getAll()))
      .subscribe((topics) => console.log('après abonnement', topics));
  }
}