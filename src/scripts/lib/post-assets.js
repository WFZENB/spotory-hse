const POST_IMAGE_URLS = {
  'severnaya-stena-logo.webp': new URL(
    '../../assets/images/severnaya-stena-logo.webp',
    import.meta.url,
  ).href,
  'post-severnaya-stena.webp': new URL(
    '../../assets/images/post-severnaya-stena.webp',
    import.meta.url,
  ).href,
  'fominikh-photo.webp': new URL(
    '../../assets/images/fominikh-photo.webp',
    import.meta.url,
  ).href,
  'post-run-embankment.webp': new URL(
    '../../assets/images/post-run-embankment.webp',
    import.meta.url,
  ).href,
  'dirt-spb.webp': new URL('../../assets/images/dirt-spb.webp', import.meta.url).href,
  'post-dirt.webp': new URL('../../assets/images/post-dirt.webp', import.meta.url).href,
};

function basename(path) {
  if (!path || typeof path !== 'string') {
    return '';
  }
  const slash = path.lastIndexOf('/');
  return slash === -1 ? path : path.slice(slash + 1);
}

export function resolvePostAssetUrl(path) {
  if (!path || typeof path !== 'string') {
    return null;
  }

  if (
    path.startsWith('http://')
    || path.startsWith('https://')
    || path.startsWith('data:')
    || path.startsWith('blob:')
  ) {
    return path;
  }

  const fromCatalog = POST_IMAGE_URLS[basename(path)];
  return fromCatalog ?? null;
}

export function normalizePostFromApi(post) {
  if (!post || typeof post !== 'object') {
    return post;
  }

  return {
    ...post,
    tags: Array.isArray(post.tags) ? post.tags : [],
    avatar: resolvePostAssetUrl(post.avatar) ?? '',
    media: post.media ? resolvePostAssetUrl(post.media) : null,
  };
}