import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Profile, UpdateProfileRequest } from '../models/profile.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/me`;

  /** Profil de l'utilisateur connecté, avec ses abonnements. */
  getProfile(): Observable<Profile> {
    return this.http.get<Profile>(this.apiUrl);
  }

  /** Met à jour le profil ; le back renvoie le profil à jour (409 si e-mail ou nom déjà pris). */
  updateProfile(request: UpdateProfileRequest): Observable<Profile> {
    return this.http.put<Profile>(this.apiUrl, request);
  }
}