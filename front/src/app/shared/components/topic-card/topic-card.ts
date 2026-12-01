import { Component, input } from '@angular/core';
import { Topic } from '../../../core/models/topic.model';

@Component({
  imports: [],
  selector: 'app-topic-card',
  styleUrl: './topic-card.scss',
  templateUrl: './topic-card.html',
})
export class TopicCard {
  // Thème à afficher ; le bouton est fourni par la page (projection de contenu)
  readonly topic = input.required<Topic>();
}
