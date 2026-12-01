import { Component, inject } from '@angular/core';
import { UserService } from '../../core/services/user.service';
import { switchMap } from 'rxjs';

@Component({
  imports: [],
  selector: 'app-profile',
  styleUrl: './profile.scss',
  templateUrl: './profile.html',
})
export class Profile {
}
