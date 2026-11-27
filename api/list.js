const { list } = require('@vercel/blob');

function decode(str) {
  return str
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractPreview(html) {
  const titleMatch = html.match(/<h1 class="export-title">([\s\S]*?)<\/h1>/);
  const title = titleMatch ? decode(titleMatch[1]) : '';
  const body = html.slice(titleMatch ? titleMatch.index + titleMatch[0].length : 0);
  const re = /<summary>([\s\S]*?)<\/summary>|<div class="outline-leaf">([\s\S]*?)(?:<ul|<\/div>)|<div class="outline-line">([\s\S]*?)<\/div>/g;
  const lines = [];
  let m;
  while (lines.length < 4 && (m = re.exec(body))) {
    const text = decode(m[1] || m[2] || m[3] || '');
    if (text) lines.push(text.slice(0, 140));
  }
  return { title, lines };
}

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(204).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const [{ blobs: outlineBlobs }, { blobs: mapBlobs }] = await Promise.all([
      list({ prefix: 'outlines/' }),
      list({ prefix: 'maps/' }),
    ]);

    const parseBlob = (blob, type) => {
      const match = blob.pathname.match(/(?:outlines|maps)\/([^.]+)\.html$/);
      const id = match ? match[1] : null;
      if (!id) return null;
      return {
        id,
        type,
        url: blob.url,
        uploadedAt: blob.uploadedAt,
        size: blob.size,
      };
    };

    const items = [
      ...outlineBlobs.map((blob) => parseBlob(blob, 'outline')),
      ...mapBlobs.map((blob) => parseBlob(blob, 'map')),
    ].filter(Boolean);

    await Promise.all(items.slice(0, 60).map(async (item) => {
      try {
        const r = await fetch(item.url);
        if (!r.ok) return;
        Object.assign(item, extractPreview(await r.text()));
      } catch (_) {}
    }));

    // Sort by most recently uploaded
    items.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));

    return res.status(200).json({ items });
  } catch (err) {
    console.error('Failed to list blobs:', err);
    return res.status(500).json({ error: 'Failed to load gallery' });
  }
};
