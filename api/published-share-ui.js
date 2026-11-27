const QR_BUTTON =
  '<button type="button" class="lr-qr-btn" id="lr-qr-btn" aria-label="Copy link">copy link</button>';

const SHARE_STYLES = [
  '.export-header { display: flex; align-items: center; gap: 0.6rem; margin: 0 0 1.5rem; border-bottom: 1px dotted #ccc; padding-bottom: 0.5rem; flex-shrink: 0; }',
  '.export-header .export-title { margin: 0; border-bottom: none; padding-bottom: 0; flex: 0 1 auto; min-width: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; font-size: 0.72rem; letter-spacing: 0.04em; }',
  '.lr-qr-btn { flex-shrink: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; font-size: 0.68rem; letter-spacing: 0.04em; color: #666; background: transparent; border: 1px solid #ddd; border-radius: 0; padding: 0.25rem 0.5rem; cursor: pointer; white-space: nowrap; }',
  '.lr-qr-btn:hover { color: #333; border-color: #ccc; }',
  '.lr-qr-overlay { position: fixed; inset: 0; z-index: 9100; display: flex; align-items: center; justify-content: center; padding: 1.5rem; background: rgba(0,0,0,0.35); }',
  '.lr-qr-overlay[hidden] { display: none; }',
  '.lr-qr-modal { position: relative; width: min(100%, 20rem); padding: 1.5rem 1.25rem 1.25rem; background: #fffef9; border: 1px solid #ddd; border-radius: 0; text-align: center; box-shadow: 0 8px 24px rgba(0,0,0,0.12); }',
  '.lr-qr-close { position: absolute; top: 0.5rem; right: 0.65rem; background: none; border: none; font-size: 1.25rem; line-height: 1; color: #bbb; cursor: pointer; padding: 0; }',
  '.lr-qr-close:hover { color: #666; }',
  '.lr-qr-title { margin: 0 0 1rem; font-size: 0.78rem; font-weight: normal; color: #666; letter-spacing: 0.06em; text-transform: uppercase; }',
  '.lr-qr-overlay .lr-qr-img { display: block; margin: 0 auto; border: none; border-radius: 0; background: #fff; }',
  '.lr-qr-url { margin: 0.85rem 0 0; font-size: 0.72rem; color: #999; word-break: break-all; line-height: 1.35; }',
].join('\n');

const SHARE_MARKUP = '';

// Keeps the legacy "lr-qr-btn" id/prefix so stripLegacyShareUi can recognise and replace earlier injections.
const SHARE_SCRIPT =
  '<script>(function(){var btn=document.getElementById("lr-qr-btn");' +
  'if(!btn)return;' +
  'var t;function done(){btn.textContent="copied";clearTimeout(t);t=setTimeout(function(){btn.textContent="copy link";},1500);}' +
  'btn.addEventListener("click",function(){var u=location.href;' +
  'if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u).then(done,function(){window.prompt("Copy link",u);});}' +
  'else{window.prompt("Copy link",u);}});' +
  '})();<\/script>';

function stripLegacyShareUi(html) {
  let out = html;

  out = out.replace(/<style>\s*\.export-header[\s\S]*?\.lr-qr-url\s*\{[^}]+\}\s*<\/style>\s*/g, '');

  out = out.replace(/<div class="lr-qr-overlay"[\s\S]*?<\/div>\s*<\/div>\s*/g, '');

  out = out.replace(
    /<script>\(function\(\)\{var btn=document\.getElementById\("lr-qr-btn"\)[\s\S]*?<\/script>\s*/g,
    ''
  );
  out = out.replace(
    /<script>\(function\(\)\{var img=document\.getElementById\("lr-qr-img"\)[\s\S]*?<\/script>\s*/g,
    ''
  );

  out = out.replace(
    /<div class="export-header">\s*(<h1 class="export-title">[\s\S]*?<\/h1>)\s*(?:<img\b[^>]*\bclass="lr-qr-img"[^>]*>|<button[^>]*\blr-qr-btn\b[^>]*>[\s\S]*?<\/button>)?\s*<\/div>/gi,
    '$1'
  );

  return out;
}

function appendPublishedShareUi(html) {
  const normalized = stripLegacyShareUi(html);
  const withHeader = normalized.replace(
    /(<h1 class="export-title">[\s\S]*?<\/h1>)/,
    '<div class="export-header">$1' + QR_BUTTON + '</div>'
  );
  const injection = '<style>\n' + SHARE_STYLES + '\n</style>\n' + SHARE_MARKUP + '\n' + SHARE_SCRIPT;
  return withHeader.replace('</body>', injection + '\n</body>');
}

const LEGACY_EXPAND_STYLES = [
  '.outline-leaf, .outline-line { position: relative; padding-left: 0.95rem; color: #333; }',
  '.outline-leaf::before, .outline-line::before { content: ""; position: absolute; left: 0.1rem; top: 0.62em; width: 4px; height: 4px; border-radius: 50%; background: #c9c5b4; }',
  '.outline-leaf { margin: 0.4rem 0; }',
  '.lr-node { margin: 0.4rem 0; }',
  '.outline-children { margin: 0.2rem 0 0.5rem 0.2rem; padding-left: 0.75rem; border-left: 1px solid #e6e2d4; }',
  '.outline-deeper { margin: 0.4rem 0; padding-left: 0; border-left: none; }',
  '.outline-refs { margin-left: 0.95rem; }',
].join('\n');

// Older published outlines used collapsible <details>; render them fully expanded.
function expandLegacyOutline(html) {
  if (!html.includes('<details>')) return html;
  return html
    .replace(/<details>/g, '<div class="lr-node">')
    .replace(/<\/details>/g, '</div>')
    .replace(/<summary>/g, '<div class="outline-line">')
    .replace(/<\/summary>/g, '</div>')
    .replace('</head>', '<style>\n' + LEGACY_EXPAND_STYLES + '\n</style>\n</head>');
}

function patchPublishedHtml(html) {
  if (!html.includes('export-title')) return html;
  return appendPublishedShareUi(expandLegacyOutline(html));
}

module.exports = {
  appendPublishedShareUi,
  patchPublishedHtml,
  stripLegacyShareUi,
};
