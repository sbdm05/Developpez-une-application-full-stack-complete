import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Post, SortOrder } from '../models/post.model';

@Injectable({ providedIn: 'root' })
export class PostService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  /** Articles des thèmes suivis par l'utilisateur, triés par date (desc = plus récents d'abord). */
  getFeed(sort: SortOrder): Observable<Post[]> {
    return this.http.get<Post[]>(`${this.apiUrl}/feed`, { params: { sort } });
  }
}