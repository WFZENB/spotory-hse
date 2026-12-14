import { CURRENT_USER } from '../data/user.js';
import { createPost, getPosts, updatePostLike } from '../api/posts-api.js';
import { normalizePostFromApi } from '../lib/post-assets.js';

function clonePosts(posts) {
  return posts.map((post) => {
    const normalized = normalizePostFromApi(post);
    return {
      ...normalized,
      tags: (normalized.tags ?? []).map((tag) => ({ ...tag })),
    };
  });
}

export class PostsStore {
  #posts = [];

  #query = '';

  #listeners = new Set();

  #isLoading = false;

  #isSaving = false;

  #error = null;

  #saveError = null;

  subscribe(listener) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  #notify() {
    for (const listener of this.#listeners) {
      try {
        listener(this);
      } catch (error) {
        console.error('PostsStore: ошибка обновления интерфейса', error);
      }
    }
  }

  getIsLoading() {
    return this.#isLoading;
  }

  getIsSaving() {
    return this.#isSaving;
  }

  getError() {
    return this.#error;
  }

  getSaveError() {
    return this.#saveError;
  }

  clearSaveError() {
    this.#saveError = null;
    this.#notify();
  }

  async loadInitial() {
    this.#isLoading = true;
    this.#error = null;
    this.#notify();

    try {
      const data = await getPosts();
      this.#posts = clonePosts(Array.isArray(data.posts) ? data.posts : []);
    } catch (error) {
      this.#error =
        error instanceof Error
          ? error.message
          : 'Не удалось загрузить ленту. Проверьте, что API запущен.';
      this.#posts = [];
    } finally {
      this.#isLoading = false;
      this.#notify();
    }
  }

  getQuery() {
    return this.#query;
  }

  setQuery(query) {
    this.#query = query.trim().toLowerCase();
    this.#notify();
  }

  getVisiblePosts() {
    if (!this.#query) {
      return this.#posts;
    }
    return this.#posts.filter((post) => {
      const tags = Array.isArray(post.tags) ? post.tags : [];
      const haystack = [
        post.text,
        post.author,
        ...tags.map((t) => t.label),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(this.#query);
    });
  }

  getPostsByAuthor(authorId) {
    return this.#posts.filter((post) => post.authorId === authorId);
  }

  async toggleLike(id) {
    if (this.#isSaving) {
      return;
    }

    const post = this.#posts.find((item) => item.id === id);
    if (!post) {
      return;
    }

    const nextLiked = !post.liked;
    this.#isSaving = true;
    this.#saveError = null;
    this.#notify();

    try {
      const updated = await updatePostLike(id, nextLiked);
      Object.assign(post, normalizePostFromApi(updated));
    } catch (error) {
      this.#saveError =
        error instanceof Error ? error.message : 'Не удалось обновить лайк';
    } finally {
      this.#isSaving = false;
      this.#notify();
    }
  }

  async addPost(payload) {
    const text = payload.text.trim();
    if (!text || this.#isSaving) {
      return false;
    }

    this.#isSaving = true;
    this.#saveError = null;
    this.#notify();

    try {
      const created = await createPost({
        authorId: CURRENT_USER.id,
        author: CURRENT_USER.name,
        avatar: CURRENT_USER.avatarPath,
        text,
        tags: payload.tags ?? [],
        media: null,
      });
      this.#posts.unshift(clonePosts([created])[0]);
      this.#notify();
      return true;
    } catch (error) {
      this.#saveError =
        error instanceof Error ? error.message : 'Не удалось опубликовать пост';
      this.#notify();
      return false;
    } finally {
      this.#isSaving = false;
      this.#notify();
    }
  }
}