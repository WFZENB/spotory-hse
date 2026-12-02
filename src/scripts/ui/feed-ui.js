import { renderPosts } from './post-card.js';

export function renderFeed(root, store, options = {}) {
  if (store.getIsLoading()) {
    root.replaceChildren();
    const loading = document.createElement('p');
    loading.className = 'feed__empty';
    loading.textContent = 'Загружаем посты…';
    root.append(loading);
    return;
  }

  if (store.getError()) {
    root.replaceChildren();
    return;
  }

  renderPosts(root, store.getVisiblePosts(), {
    onLike: options.onLike,
    isSaving: options.isSaving,
    onOpen: options.onOpen,
    emptyMessage: 'По вашему запросу ничего не найдено',
  });
}