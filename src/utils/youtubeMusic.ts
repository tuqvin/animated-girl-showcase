/**
 * Loads the YouTube IFrame API and hands back a player for the background song.
 * Nothing is downloaded or stored: the audio streams from YouTube when the
 * visitor asks for it, and the visitor's photos never leave their device.
 */

interface YtPlayer {
  playVideo(): void;
  pauseVideo(): void;
  destroy(): void;
}

interface YtPlayerEvent {
  target: YtPlayer;
}

interface YtNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      playerVars: Record<string, string | number>;
      events: { onReady?: (event: YtPlayerEvent) => void; onError?: (event: YtPlayerEvent) => void };
    },
  ) => YtPlayer;
}

declare global {
  interface Window {
    YT?: YtNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const API_SRC = "https://www.youtube.com/iframe_api";

function loadApi(): Promise<YtNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);

  return new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT?.Player) resolve(window.YT);
      else reject(new Error("YouTube API loaded without a player"));
    };

    if (!document.querySelector(`script[src="${API_SRC}"]`)) {
      const tag = document.createElement("script");
      tag.src = API_SRC;
      tag.async = true;
      tag.onerror = () => reject(new Error("YouTube API could not be reached"));
      document.head.appendChild(tag);
    }

    window.setTimeout(() => reject(new Error("YouTube API took too long")), 9000);
  });
}

export interface BackgroundSong {
  play(): void;
  pause(): void;
  dispose(): void;
}

/** Builds a player inside `host`. Rejects if YouTube is blocked or the video cannot be played. */
export async function createBackgroundSong(videoId: string, host: HTMLElement): Promise<BackgroundSong> {
  const YT = await loadApi();

  return new Promise<BackgroundSong>((resolve, reject) => {
    const player = new YT.Player(host, {
      videoId,
      playerVars: {
        controls: 0,
        disablekb: 1,
        modestbranding: 1,
        playsinline: 1,
        loop: 1,
        playlist: videoId,
        origin: window.location.origin,
      },
      events: {
        onReady: () =>
          resolve({
            play: () => player.playVideo(),
            pause: () => player.pauseVideo(),
            dispose: () => player.destroy(),
          }),
        onError: () => reject(new Error("This video cannot be played here")),
      },
    });
  });
}
