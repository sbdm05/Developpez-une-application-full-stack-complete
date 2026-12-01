import { Component, input, numberAttribute } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-post-detail',
  styleUrl: './post-detail.scss',
  templateUrl: './post-detail.html',
})
export class PostDetail {
// Paramètre ":id" de la route posts/:id, transmis par le routeur et converti en nombre
  readonly id = input.required({ transform: numberAttribute });
}
