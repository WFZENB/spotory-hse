import '../../styles/app-base.css';
import '../../styles/feed.css';
import { initAppNotifications } from '../init/app-notifications.js';
import { PostsStore } from '../store/posts-store.js';
import { renderFeed } from '../ui/feed-ui.js';
import { renderFeedStatus } from '../ui/feed-status.js';
import { bindPostDetailDialog } from '../ui/post-detail-dialog.js';

function bootFeedPage() {
  initAppNotifications();
  const feedRoot = document.getElementById('feed');
  const searchPanel = document.getElementById('feed-search');
  const searchInput = document.getElementById('feed-search-input');
  const searchToggle = document.getElementById('feed-search-toggle');

  const statusRoot = document.getElementById('feed-status');

  if (!feedRoot || !searchPanel || !searchInput || !searchToggle) {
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

  const update = () => {
    renderFeedStatus(statusRoot, store, {
      onRetry: () => {
        void store.loadInitial();
      },
    });
    renderFeed(feedRoot, store, postHandlers);
  };
  store.subscribe(update);
  void store.loadInitial();

  searchInput.addEventListener('input', () => {
    store.setQuery(searchInput.value);
  });

  const setSearchOpen = (open) => {
    searchPanel.hidden = !open;
    searchToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    searchToggle.setAttribute(
      'aria-label',
      open ? 'Закрыть поиск' : 'Открыть поиск',
    );
    if (open) {
      searchInput.focus({ preventScroll: true });
      searchToggle.blur();
    } else {
      searchInput.value = '';
      store.setQuery('');
      searchInput.blur();
      queueMicrotask(() => searchToggle.blur());
    }
  };

  searchToggle.addEventListener('click', () => {
    const isOpen = searchToggle.getAttribute('aria-expanded') === 'true';
    setSearchOpen(!isOpen);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && searchToggle.getAttribute('aria-expanded') === 'true') {
      event.preventDefault();
      setSearchOpen(false);
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootFeedPage);
} else {
  bootFeedPage();
}
