import { Component, inject } from '@angular/core';
import { PostService } from '../../core/services/post.service';

@Component({
  selector: 'app-feed',
  imports: [],
  templateUrl: './feed.html',
  styleUrl: './feed.scss',
})
export class Feed {
  constructor() {
    const postService = inject(PostService);
    postService.getFeed('desc').subscribe((posts) => console.log('desc', posts));
    postService.getFeed('asc').subscribe((posts) => console.log('asc', posts));
  }
}