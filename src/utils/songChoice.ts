export const DEFAULT_SONG = { kind: 'youtube', videoId: '4SS5f1eHeU4', title: 'Teri Nazron Ke Sadke' } as const;
export type SongChoice = { kind: 'youtube'; videoId: string; title: string } | { kind: 'instrumental' } | { kind: 'none' };
export function youtubeVideoId(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
    const id = host === 'youtu.be' ? url.pathname.split('/')[1]
      : host === 'youtube.com' || host === 'youtube-nocookie.com'
        ? url.pathname === '/watch' ? url.searchParams.get('v') : /^\/(shorts|embed|live)\//.test(url.pathname) ? url.pathname.split('/')[2] : null
        : null;
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch { return null; }
}
export function songTitle(song: SongChoice): string {
  return song.kind === 'youtube' ? song.title : song.kind === 'instrumental' ? 'Soft instrumental' : 'No music';
}
