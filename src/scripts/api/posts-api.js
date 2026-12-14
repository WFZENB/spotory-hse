const API_URL = 'http://localhost:3001/api';

const request = async (path, { method = 'GET', body } = {}) => {
  const options = { method };

  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_URL}${path}`, options);

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.message ?? `Ошибка запроса: ${response.status}`);
  }

  if (response.status === 204) {
    return undefined;
  }

  return response.json();
};

export const getPosts = () => request('/posts');

export const getPost = (id) =>
  request(`/posts/${encodeURIComponent(String(id))}`);

export const createPost = (payload) =>
  request('/posts', {
    method: 'POST',
    body: payload,
  });

export const updatePostLike = (id, liked) =>
  request(`/posts/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { liked },
  });