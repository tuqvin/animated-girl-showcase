import { afterEach, describe, expect, it, vi } from 'vitest';
import { createBackgroundSong } from '@/utils/youtubeMusic';

describe('YouTube player signals', () => {
  afterEach(() => { delete window.YT; vi.restoreAllMocks(); });
  it('reports owner restrictions even after the player is ready', async () => {
    type Options = ConstructorParameters<NonNullable<typeof window.YT>['Player']>[1];
    let events: Options['events'] | undefined;
    const player = { playVideo: vi.fn(), pauseVideo: vi.fn(), destroy: vi.fn() };
    window.YT = { Player: vi.fn(function (_host: HTMLElement, options: Options) {
      events = options.events;
      queueMicrotask(() => options.events.onReady({ target: player }));
      return player;
    }) as unknown as NonNullable<typeof window.YT>['Player'] };
    const status = vi.fn();
    const music = await createBackgroundSong('4SS5f1eHeU4', document.createElement('div'), status, new AbortController().signal);
    music.play();
    expect(status).not.toHaveBeenCalledWith('playing');
    events?.onStateChange({ target: player, data: 1 });
    expect(status).toHaveBeenLastCalledWith('playing');
    events?.onError({ target: player, data: 150 });
    expect(status).toHaveBeenLastCalledWith('restricted');
    music.dispose();
    expect(player.destroy).toHaveBeenCalledTimes(1);
  });
});
