import cors from 'cors';
import express from 'express';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, 'data', 'posts.json');
const PORT = Number(process.env.PORT) || 3001;

const app = express();

app.use(
  cors({
    origin: true,
  }),
);
app.use(express.json());

async function readPosts() {
  const raw = await readFile(DATA_FILE, 'utf8');
  const posts = JSON.parse(raw);
  if (!Array.isArray(posts)) {
    throw new Error('Файл posts.json должен содержать массив');
  }
  return posts;
}

async function writePosts(posts) {
  await writeFile(DATA_FILE, `${JSON.stringify(posts, null, 2)}\n`, 'utf8');
}

function sortByNewest(posts) {
  return [...posts].sort(
    (a, b) => new Date(b.datetime).getTime() - new Date(a.datetime).getTime(),
  );
}

function isTag(value) {
  return (
    value
    && typeof value === 'object'
    && typeof value.slug === 'string'
    && typeof value.label === 'string'
  );
}

function sendError(res, status, message) {
  res.status(status).json({ message });
}

function parsePostId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) {
    return null;
  }
  return id;
}

function nextPostId(posts) {
  let maxId = 0;
  for (const post of posts) {
    if (typeof post.id === 'number' && post.id > maxId) {
      maxId = post.id;
    }
  }
  return maxId + 1;
}

function findPostIndex(posts, rawId) {
  const id = parsePostId(rawId);
  if (id === null) {
    return -1;
  }
  return posts.findIndex((item) => item.id === id);
}

app.get('/api/posts', async (_req, res) => {
  try {
    const posts = sortByNewest(await readPosts());
    res.json({ posts });
  } catch (error) {
    console.error(error);
    sendError(res, 500, 'Не удалось прочитать посты');
  }
});

app.get('/api/posts/:id', async (req, res) => {
  try {
    const posts = await readPosts();
    const index = findPostIndex(posts, req.params.id);
    const post = index === -1 ? undefined : posts[index];
    if (!post) {
      sendError(res, 404, 'Пост не найден');
      return;
    }
    res.json(post);
  } catch (error) {
    console.error(error);
    sendError(res, 500, 'Не удалось прочитать пост');
  }
});

app.post('/api/posts', async (req, res) => {
  const { authorId, author, avatar, text, tags, media } = req.body ?? {};

  if (typeof authorId !== 'string' || !authorId.trim()) {
    sendError(res, 400, 'Нужно поле authorId');
    return;
  }
  if (typeof author !== 'string' || !author.trim()) {
    sendError(res, 400, 'Нужно поле author');
    return;
  }
  if (typeof avatar !== 'string' || !avatar.trim()) {
    sendError(res, 400, 'Нужно поле avatar');
    return;
  }
  const trimmedText = typeof text === 'string' ? text.trim() : '';
  if (!trimmedText) {
    sendError(res, 400, 'Текст поста не может быть пустым');
    return;
  }

  const normalizedTags = Array.isArray(tags) ? tags.filter(isTag) : [];
  const normalizedMedia =
    media === null || media === undefined
      ? null
      : typeof media === 'string'
        ? media
        : null;

  try {
    const posts = await readPosts();
    const post = {
    id: nextPostId(posts),
    authorId: authorId.trim(),
    author: author.trim(),
    avatar: avatar.trim(),
    datetime: new Date().toISOString(),
    tags: normalizedTags.map((tag) => ({ slug: tag.slug, label: tag.label })),
    text: trimmedText,
    media: normalizedMedia,
    likes: 0,
    liked: false,
    comments: 0,
    };
    posts.unshift(post);
    await writePosts(posts);
    res.status(201).json(post);
  } catch (error) {
    console.error(error);
    sendError(res, 500, 'Не удалось сохранить пост');
  }
});

app.patch('/api/posts/:id', async (req, res) => {
  const { liked } = req.body ?? {};
  if (typeof liked !== 'boolean') {
    sendError(res, 400, 'Нужно булево поле liked');
    return;
  }

  try {
    const posts = await readPosts();
    const index = findPostIndex(posts, req.params.id);
    if (index === -1) {
      sendError(res, 404, 'Пост не найден');
      return;
    }

    const post = posts[index];
    if (post.liked !== liked) {
      post.likes += liked ? 1 : -1;
      if (post.likes < 0) {
        post.likes = 0;
      }
      post.liked = liked;
    }

    posts[index] = post;
    await writePosts(posts);
    res.json(post);
  } catch (error) {
    console.error(error);
    sendError(res, 500, 'Не удалось обновить пост');
  }
});

app.use((_req, res) => {
  sendError(res, 404, 'Маршрут не найден');
});

const server = app.listen(PORT, () => {
  console.log(`Spotory API: http://localhost:${PORT}/api/posts`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `Порт ${PORT} уже занят. Либо API уже запущен — откройте http://localhost:${PORT}/api/posts,\n` +
        `либо остановите процесс: fuser -k ${PORT}/tcp\n` +
        `либо укажите другой порт: PORT=3002 npm start`,
    );
    process.exit(1);
  }
  throw error;
});