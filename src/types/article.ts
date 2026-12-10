// export interface Article {
//   title: string
//   category: string
//   content: string[]
// }

export interface Article {
  id: string;
  title: string;
  bodyMd: string;
  category: string;
  visibility: 'PUBLIC' | 'PRIVATE' | 'INTERNAL';
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  authorId: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ArticleListResponse {
  content: Article[];
  empty: boolean;
  first: boolean;
  last: boolean;
  number: number;
  numberOfElements: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface CreateArticleRequest {
  title: string;
  bodyMd: string;
  category: string;
  visibility: Article['visibility'];
  status: string
}

