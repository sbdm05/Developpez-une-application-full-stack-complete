import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CreatePostRequest, Post, SortOrder } from '../models/post.model';

@Injectable({ providedIn: 'root' })
export class PostService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  /** Articles des thèmes suivis par l'utilisateur, triés par date (desc = plus récents d'abord). */
  getFeed(sort: SortOrder): Observable<Post[]> {
    return this.http.get<Post[]>(`${this.apiUrl}/feed`, { params: { sort } });
  }
 /** Un article par son id (404 si inexistant). */
  getById(id: number): Observable<Post> {
    return this.http.get<Post>(`${this.apiUrl}/posts/${id}`);
  }

   /** Crée un article ; le back renvoie 201 et l'article créé (avec son id). */
  create(request: CreatePostRequest): Observable<Post> {
    return this.http.post<Post>(`${this.apiUrl}/posts`, request);
  }
}