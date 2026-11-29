import { Component, effect, inject } from '@angular/core';
import { PostService } from '../../core/services/post.service';
import { PostCard } from '../../shared/components/post-card/post-card';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-feed',
  imports: [PostCard],
  templateUrl: './feed.html',
  styleUrl: './feed.scss',
})
export class Feed {
  // Provisoire : liste chargée une fois, triée du plus récent au plus ancien
  protected readonly posts = toSignal(inject(PostService).getFeed('desc'), { initialValue: [] });
constructor() {
    // Debug : s'exécute au départ, puis à chaque changement de posts
    effect(() => console.log('posts', this.posts()));
  }
  
}