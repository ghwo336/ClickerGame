const express = require('express');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const {
  initDatabase,
  getSaveByUserId,
  upsertGameSave,
  deleteGameSave,
} = require('./lib/db');
const {
  getEnabledProviders,
  getAppOrigin,
  isAuthReady,
  isDatabaseConfigured,
} = require('./lib/config');
const {
  getCurrentUser,
  requireAuthenticatedUser,
  startOAuthFlow,
  finishOAuthFlow,
  clearSessionCookie,
} = require('./lib/auth');
const { sanitizeGameState } = require('./lib/gameState');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json({ limit: '200kb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: Date.now(),
    databaseConfigured: isDatabaseConfigured(),
    authReady: isAuthReady(),
    providers: getEnabledProviders(),
    appOrigin: getAppOrigin(),
  });
});

app.get('/api/auth/config', (_req, res) => {
  res.json({
    authReady: isAuthReady(),
    providers: getEnabledProviders(),
    appOrigin: getAppOrigin(),
    databaseConfigured: isDatabaseConfigured(),
  });
});

app.get('/api/auth/me', async (req, res) => {
  const user = await getCurrentUser(req);
  res.json({ user });
});

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.status(204).end();
});

app.get('/api/auth/:provider/start', async (req, res) => {
  try {
    await startOAuthFlow(req, res);
  } catch (error) {
    console.error('OAuth start failed:', error);
    res.status(500).json({ error: '소셜 로그인 시작에 실패했습니다.' });
  }
});

app.get('/api/auth/:provider/callback', async (req, res) => {
  try {
    await finishOAuthFlow(req, res);
  } catch (error) {
    console.error('OAuth callback failed:', error);
    res.status(500).send('소셜 로그인 처리에 실패했습니다.');
  }
});

app.get('/api/game/save', requireAuthenticatedUser, async (req, res) => {
  const save = await getSaveByUserId(req.user.id);
  res.json({ save });
});

app.put('/api/game/save', requireAuthenticatedUser, async (req, res) => {
  const state = sanitizeGameState(req.body?.state);
  if (!state) {
    return res.status(400).json({ error: '유효하지 않은 저장 데이터입니다.' });
  }

  const saved = await upsertGameSave(req.user.id, state);
  return res.json({ save: saved });
});

app.delete('/api/game/save', requireAuthenticatedUser, async (req, res) => {
  await deleteGameSave(req.user.id);
  res.status(204).end();
});

const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));

app.get('*', (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) {
      res
        .status(404)
        .send(
          '클라이언트 빌드를 찾을 수 없습니다. 먼저 client 디렉토리에서 "npm run build"를 실행하세요.'
        );
    }
  });
});

async function start() {
  await initDatabase();

  app.listen(PORT, () => {
    console.log(`해시 팩토리 서버 실행 중: http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error('Server bootstrap failed:', error);
  process.exit(1);
});
