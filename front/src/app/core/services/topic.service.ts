import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Topic } from '../models/topic.model';

@Injectable({ providedIn: 'root' })
export class TopicService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/topics`;

  /** Tous les thèmes, avec "subscribed" = true pour ceux que l'utilisateur suit. */
  getAll(): Observable<Topic[]> {
    return this.http.get<Topic[]>(this.apiUrl);
  }

  /** Abonne l'utilisateur au thème (le back répond 204, sans contenu). */
  subscribeToTopic(topicId: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${topicId}/subscribe`, null);
  }

  /** Désabonne l'utilisateur du thème (utilisé par la page Profil). */
  unsubscribeFromTopic(topicId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${topicId}/subscribe`);
  }
}