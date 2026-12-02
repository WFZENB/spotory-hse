import { getPost } from '../api/posts-api.js';
import { normalizePostFromApi } from '../lib/post-assets.js';
import { createPostElement } from './post-card.js';

export function bindPostDetailDialog(dialog) {
  const titleEl = dialog.querySelector('.post-detail__title');
  const bodyEl = dialog.querySelector('.post-detail__body');
  const closeBtn = dialog.querySelector('.post-detail__close');

  if (!titleEl || !bodyEl || !closeBtn) {
    return null;
  }

  const close = () => {
    if (dialog.open) {
      dialog.close();
    }
  };

  closeBtn.addEventListener('click', close);

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      close();
    }
  });

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });

  const open = async (id, handlers) => {
    const paint = async () => {
      titleEl.textContent = 'Загрузка поста…';
      bodyEl.replaceChildren();
      const loading = document.createElement('p');
      loading.className = 'feed__empty';
      loading.textContent = 'Загружаем…';
      bodyEl.append(loading);

      try {
        const post = normalizePostFromApi(await getPost(id));
        titleEl.textContent = `${post.author} · пост #${post.id}`;
        const article = createPostElement(post, {
          onLike: (postId) => {
            void handlers.onLike(postId).then(paint);
          },
          isSaving: handlers.getIsSaving(),
        });
        bodyEl.replaceChildren(article);
      } catch (error) {
        titleEl.textContent = 'Не удалось открыть пост';
        const message = document.createElement('p');
        message.className = 'feed-status__message';
        message.textContent =
          error instanceof Error ? error.message : 'Ошибка загрузки';
        bodyEl.replaceChildren(message);
      }
    };

    if (!dialog.open) {
      dialog.showModal();
    }
    await paint();
  };

  return { open, close };
}