export function renderFeedStatus(container, store, { onRetry, retryLabel }) {
  if (!container) {
    return;
  }

  container.replaceChildren();

  if (store.getIsLoading()) {
    const loading = document.createElement('p');
    loading.className = 'feed-status__message';
    loading.textContent = 'Загружаем ленту…';
    container.append(loading);
    container.hidden = false;
    return;
  }

  const loadError = store.getError();
  const saveError = store.getSaveError();

  if (!loadError && !saveError) {
    container.hidden = true;
    return;
  }

  if (loadError) {
    const message = document.createElement('p');
    message.className = 'feed-status__message';
    message.id = 'feed-error-message';
    message.textContent = loadError;
    container.append(message);

    if (onRetry) {
      const retry = document.createElement('button');
      retry.className = 'button button--ghost feed-status__retry';
      retry.type = 'button';
      retry.id = 'feed-retry';
      retry.textContent = retryLabel ?? 'Повторить загрузку';
      retry.addEventListener('click', onRetry);
      container.append(retry);
    }
  }

  if (saveError) {
    const message = document.createElement('p');
    message.className = 'feed-status__message';
    message.textContent = saveError;
    message.setAttribute('role', 'alert');
    container.append(message);

    const dismiss = document.createElement('button');
    dismiss.className = 'button button--ghost feed-status__retry';
    dismiss.type = 'button';
    dismiss.textContent = 'Закрыть';
    dismiss.addEventListener('click', () => store.clearSaveError());
    container.append(dismiss);
  }

  container.hidden = false;
  container.setAttribute('role', loadError ? 'alert' : 'status');
}