// Feed de Instagram para la landing.
//
// El token de la Graph API vive solo en el servidor (INSTAGRAM_TOKEN). Antes
// iba como VITE_INSTAGRAM_TOKEN y Vite lo metía en el bundle público.
// La respuesta se cachea en el CDN de Vercel una hora.

const IG_ID = '17841401447773936';
const BASE = 'https://graph.facebook.com/v21.0';
const MAX_PAGINAS = 10;
const CANTIDAD = 20;

const pedir = async (url) => {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    const error = new Error(data?.error?.message || `Instagram respondió ${res.status}`);
    error.status = res.status;
    throw error;
  }
  return data;
};

// Saca el token de las URLs de paginación que devuelve Meta, para no
// reenviarlo ni dejarlo en ningún log.
const sinToken = (url) => {
  try {
    const u = new URL(url);
    u.searchParams.delete('access_token');
    return u.toString();
  } catch {
    return null;
  }
};

const conToken = (url, token) => {
  const u = new URL(url);
  u.searchParams.set('access_token', token);
  return u.toString();
};

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const token = (process.env.INSTAGRAM_TOKEN || '').trim();
  if (!token) {
    return res.status(503).json({ error: 'Feed no configurado.' });
  }

  try {
    const perfil = await pedir(
      conToken(`${BASE}/${IG_ID}?fields=followers_count,username,profile_picture_url`, token),
    );

    const todos = [];
    let siguiente = `${BASE}/${IG_ID}/media?fields=id,media_type,media_url,thumbnail_url,permalink,like_count,comments_count&limit=100`;
    for (let i = 0; siguiente && i < MAX_PAGINAS; i += 1) {
      const pagina = await pedir(conToken(siguiente, token));
      if (!Array.isArray(pagina.data)) break;
      todos.push(...pagina.data);
      siguiente = pagina.paging?.next ? sinToken(pagina.paging.next) : null;
    }

    const posts = todos
      .sort((a, b) => (b.like_count + b.comments_count * 3) - (a.like_count + a.comments_count * 3))
      .slice(0, CANTIDAD)
      .map(({ id, media_type, media_url, thumbnail_url, permalink, like_count, comments_count }) => ({
        id, media_type, media_url, thumbnail_url, permalink, like_count, comments_count,
      }));

    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json({
      profile: {
        followers_count: perfil.followers_count,
        username: perfil.username,
        profile_picture_url: perfil.profile_picture_url,
      },
      posts,
    });
  } catch (error) {
    console.error('[api/instagram]', error.message);
    return res.status(502).json({ error: 'No se pudo leer Instagram.' });
  }
}
