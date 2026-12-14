import '../../styles/app-base.css';
import '../../styles/feed.css';
import '../../styles/profile.css';
import { initAppNotifications } from '../init/app-notifications.js';
import { CURRENT_USER } from '../data/user.js';
import { PostsStore } from '../store/posts-store.js';
import { bindProfileModal } from '../ui/profile-modal.js';
import { initProfilePreviews } from '../ui/profile-preview-ui.js';
import { renderPosts } from '../ui/post-card.js';
import { renderFeedStatus } from '../ui/feed-status.js';
import { bindPostDetailDialog } from '../ui/post-detail-dialog.js';

const TAG_OPTIONS = [
  { slug: 'climbing', label: 'Скалолазание' },
  { slug: 'run', label: 'Бег' },
  { slug: 'cycling', label: 'Велосипед' },
  { slug: 'tourism', label: 'Туризм' },
];

function bootProfilePage() {
  initAppNotifications();

  const postsRoot = document.getElementById('profile-posts');
  const statusRoot = document.getElementById('profile-feed-status');
  const form = document.getElementById('profile-post-form');
  const submitButton = form?.querySelector('.profile-composer__submit');
  const modalDialog = document.getElementById('profile-modal');

  const modal =
    modalDialog instanceof HTMLDialogElement ? bindProfileModal(modalDialog) : null;
  if (modal) {
    initProfilePreviews(modal);
  }

  if (!postsRoot || !form) {
    return;
  }

  const store = new PostsStore();

  const detailDialogEl = document.getElementById('post-detail-dialog');
  const postDetail =
    detailDialogEl instanceof HTMLDialogElement
      ? bindPostDetailDialog(detailDialogEl)
      : null;

  const postHandlers = {
    onLike: (id) => store.toggleLike(id),
    getIsSaving: () => store.getIsSaving(),
    onOpen: null,
  };
  postHandlers.onOpen = (id) => {
    if (postDetail) {
      void postDetail.open(id, postHandlers);
    }
  };

  const syncFormState = () => {
    const isSaving = store.getIsSaving();
    if (submitButton instanceof HTMLButtonElement) {
      submitButton.disabled = isSaving;
    }
    for (const control of form.querySelectorAll('input, textarea, button')) {
      if (control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement) {
        control.readOnly = isSaving;
      }
    }
  };

  const updatePosts = () => {
    renderFeedStatus(statusRoot, store, {
      onRetry: () => {
        void store.loadInitial();
      },
    });
    syncFormState();

    if (store.getIsLoading()) {
      postsRoot.replaceChildren();
      const loading = document.createElement('p');
      loading.className = 'feed__empty';
      loading.textContent = 'Загружаем публикации…';
      postsRoot.append(loading);
      return;
    }

    if (store.getError()) {
      postsRoot.replaceChildren();
      return;
    }

    renderPosts(postsRoot, store.getPostsByAuthor(CURRENT_USER.id), {
      ...postHandlers,
      emptyMessage: 'Вы ещё не публиковали посты',
    });
  };

  store.subscribe(updatePosts);
  void store.loadInitial();

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const text = data.get('text');
    if (typeof text !== 'string') {
      return;
    }

    const tags = TAG_OPTIONS.filter((tag) => data.get(`tag-${tag.slug}`) === 'on');

    void store.addPost({ text, tags }).then((created) => {
      if (created) {
        form.reset();
        postsRoot.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootProfilePage);
} else {
  bootProfilePage();
}