/** YouTube stays in its visible player; no recording or photo is uploaded. */
interface YtPlayer {
  playVideo(): void;
  pauseVideo(): void;
  destroy(): void;
}
interface YtPlayerEvent { target: YtPlayer; data?: number }
interface YtNamespace {
  Player: new (element: HTMLElement, options: {
    videoId: string;
    width: number;
    height: number;
    playerVars: Record<string, string | number>;
    events: {
      onReady: (event: YtPlayerEvent) => void;
      onError: (event: YtPlayerEvent) => void;
      onStateChange: (event: YtPlayerEvent) => void;
      onAutoplayBlocked: () => void;
    };
  }) => YtPlayer;
}
declare global {
  interface Window { YT?: YtNamespace; onYouTubeIframeAPIReady?: () => void }
}
let apiPromise: Promise<YtNamespace> | null = null;
function loadApi(): Promise<YtNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise<YtNamespace>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('YouTube took too long to load')), 12000);
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      window.clearTimeout(timer);
      if (window.YT?.Player) resolve(window.YT);
      else reject(new Error('YouTube is unavailable'));
    };
    const src = 'https://www.youtube.com/iframe_api';
    document.querySelector(`script[src="${src}"]`)?.remove();
    const tag = document.createElement('script');
    tag.src = src;
    tag.async = true;
    tag.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error('YouTube could not be reached'));
    };
    document.head.appendChild(tag);
  }).catch((error: unknown) => { apiPromise = null; throw error; });
  return apiPromise;
}
export interface BackgroundSong { play(): void; pause(): void; dispose(): void }
export type SongStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'blocked' | 'restricted' | 'error';
export async function createBackgroundSong(
  videoId: string, host: HTMLElement, onStatus: (status: SongStatus) => void, signal: AbortSignal,
): Promise<BackgroundSong> {
  const YT = await loadApi();
  if (signal.aborted) throw new Error('Cancelled');
  return new Promise((resolve, reject) => {
    let ready = false;
    let player: YtPlayer | null = null;
    const cancel = () => { window.clearTimeout(timer); player?.destroy(); reject(new Error('Cancelled')); };
    const timer = window.setTimeout(() => {
      player?.destroy();
      signal.removeEventListener('abort', cancel);
      reject(new Error('The song player took too long to load'));
    }, 12000);
    signal.addEventListener('abort', cancel, { once: true });
    player = new YT.Player(host, {
      videoId, width: 320, height: 200,
      playerVars: { controls: 1, playsinline: 1, loop: 1, playlist: videoId, origin: window.location.origin },
      events: {
        onReady: ({ target }) => {
          ready = true;
          window.clearTimeout(timer);
          signal.removeEventListener('abort', cancel);
          resolve({ play: () => target.playVideo(), pause: () => target.pauseVideo(), dispose: () => {
            signal.removeEventListener('abort', cancel);
            target.destroy();
          } });
        },
        onStateChange: ({ data }) => {
          if (signal.aborted) return;
          if (data === 1) onStatus('playing');
          else if (data === 2 || data === 0) onStatus('paused');
          else if (data === 3) onStatus('loading');
        },
        onAutoplayBlocked: () => { if (!signal.aborted) onStatus('blocked'); },
        onError: ({ data }) => {
          window.clearTimeout(timer);
          if (!signal.aborted) onStatus(data === 101 || data === 150 ? 'restricted' : 'error');
          if (!ready) { player?.destroy(); reject(new Error('This song cannot play here')); }
        },
      },
    });
  });
}
