import {
  CreateArticleRequest,
  Article,
  ArticleListResponse
} from '../../types/article'
import { apiRequest } from '../api'

export const createArticle = async (
  articleData: CreateArticleRequest
): Promise<Article> => {
  console.log(
    '=====status : ======================================',
    articleData.status
  )
  return apiRequest<Article>('/api/v1/kb/articles', {
    method: 'POST',
    body: JSON.stringify(articleData)
  })
}

export const getArticles = async (): Promise<ArticleListResponse> => {
  return apiRequest<ArticleListResponse>('/api/v1/kb/articles', {
    method: 'GET'
  })
}

export const updateArticle = async (
  id: string,
  articleData: CreateArticleRequest
): Promise<Article> => {
  return apiRequest<Article>(`/api/v1/kb/articles/${id}`, {
    method: 'PUT',
    body: JSON.stringify(articleData)
  })
}
