import { Component, inject } from '@angular/core';
import { PostService } from '../../core/services/post.service';
import { CommentService } from '../../core/services/comment.service';
import { switchMap } from 'rxjs';

@Component({
  imports: [],
  selector: 'app-post-detail',
  styleUrl: './post-detail.scss',
  templateUrl: './post-detail.html',
})
export class PostDetail {

}
