// Pulled into the generated service worker with importScripts, so its listeners
// are registered BEFORE Workbox's router and get first refusal on a fetch.
//
// 1. Range requests for the coach clips. Safari asks for audio with
//    `Range: bytes=0-` and refuses a plain 200 from a service worker, so a clip
//    that is sitting in the precache would still not play on an iPhone.
//    Workbox's precache route does not answer ranges, so this does, from the
//    same cache entry. Requests without a Range header fall through untouched.
// 2. Housekeeping. Earlier builds cached the clips and manifest at runtime under
//    these names; the precache owns them now, so the old copies are just bytes.

const OLD_RUNTIME_CACHES = ['coach-voice', 'coach-manifest'];

self.addEventListener('activate', (event) => {
  event.waitUntil(Promise.all(OLD_RUNTIME_CACHES.map((name) => caches.delete(name))));
});

// "bytes=a-b", "bytes=a-" or "bytes=-n" against a body of `size` bytes.
function parseRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header || '');
  if (!m || (m[1] === '' && m[2] === '')) return null;
  let start;
  let end;
  if (m[1] === '') {
    start = Math.max(0, size - Number(m[2]));
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  return start <= end && start < size ? { start, end } : null;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || !request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !/\.(mp3|wav|ogg|m4a)$/.test(url.pathname)) return;

  event.respondWith((async () => {
    const cached = await caches.match(url.pathname, { ignoreSearch: true });
    if (!cached) return fetch(request);
    const body = await cached.arrayBuffer();
    const range = parseRange(request.headers.get('range'), body.byteLength);
    if (!range) {
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${body.byteLength}` } });
    }
    return new Response(body.slice(range.start, range.end + 1), {
      status: 206,
      statusText: 'Partial Content',
      headers: {
        'Content-Type': cached.headers.get('Content-Type') || 'audio/mpeg',
        'Content-Length': String(range.end - range.start + 1),
        'Content-Range': `bytes ${range.start}-${range.end}/${body.byteLength}`,
        'Accept-Ranges': 'bytes',
      },
    });
  })());
});
