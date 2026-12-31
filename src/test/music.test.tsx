import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SongPicker } from '@/components/love/SongPicker';
import { useBackgroundMusic } from '@/hooks/useBackgroundMusic';
import { DEFAULT_SONG, youtubeVideoId } from '@/utils/songChoice';
import type { SongStatus } from '@/utils/youtubeMusic';

const mocked = vi.hoisted(() => ({ create: vi.fn(), play: vi.fn(), pause: vi.fn(), dispose: vi.fn() }));
vi.mock('@/utils/youtubeMusic', () => ({ createBackgroundSong: mocked.create }));

describe('Portrait song choice', () => {
  it.each([
    ['https://youtu.be/4SS5f1eHeU4?si=share', '4SS5f1eHeU4'],
    ['https://www.youtube.com/watch?v=4SS5f1eHeU4&list=test', '4SS5f1eHeU4'],
    ['https://m.youtube.com/shorts/4SS5f1eHeU4', '4SS5f1eHeU4'],
    ['https://youtube.com/live/4SS5f1eHeU4', '4SS5f1eHeU4'],
    ['https://evil.test/watch?v=4SS5f1eHeU4', null],
    ['https://youtube.com/playlist?list=abc', null],
    ['not a link', null],
  ])('accepts only a YouTube video: %s', (link, expected) => expect(youtubeVideoId(link)).toBe(expected));

  it('uses the pasted song, not the opening song', () => {
    const select = vi.fn();
    render(<SongPicker song={DEFAULT_SONG} onSong={select} />);
    fireEvent.change(screen.getByLabelText('YouTube song link'), { target: { value: 'https://youtu.be/abcdefghijk' } });
    fireEvent.click(screen.getByRole('button', { name: 'Use this song' }));
    expect(select).toHaveBeenCalledWith({ kind: 'youtube', videoId: 'abcdefghijk', title: 'Your chosen YouTube song' });
  });
});

describe('Music lifecycle', () => {
  let status: (next: SongStatus) => void;
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    mocked.create.mockImplementation((_id, _host, callback) => {
      status = callback;
      return Promise.resolve({ play: mocked.play, pause: mocked.pause, dispose: mocked.dispose });
    });
  });
  afterEach(() => vi.restoreAllMocks());
  function open() {
    const hook = renderHook(() => useBackgroundMusic());
    hook.result.current.hostRef.current = document.createElement('div');
    act(() => window.dispatchEvent(new Event('pointerdown')));
    return hook;
  }
  it('does not claim playback until YouTube confirms it', async () => {
    const { result } = open();
    await waitFor(() => expect(mocked.play).toHaveBeenCalledTimes(1));
    expect(result.current.playing).toBe(false);
    act(() => status('playing'));
    expect(result.current.playing).toBe(true);
  });
  it('pauses and resumes the same player without recreating it', async () => {
    const { result } = open();
    await waitFor(() => expect(mocked.play).toHaveBeenCalledTimes(1));
    act(() => status('playing'));
    act(() => result.current.toggle());
    expect(mocked.pause).toHaveBeenCalledTimes(1);
    act(() => result.current.toggle());
    expect(mocked.play).toHaveBeenCalledTimes(2);
    expect(mocked.create).toHaveBeenCalledTimes(1);
    expect(mocked.dispose).not.toHaveBeenCalled();
  });
  it('disposes the old player and loads the chosen song', async () => {
    const { result } = open();
    await waitFor(() => expect(mocked.play).toHaveBeenCalledTimes(1));
    act(() => result.current.selectSong({ kind: 'youtube', videoId: 'abcdefghijk', title: 'Chosen song' }));
    await waitFor(() => expect(mocked.create).toHaveBeenCalledTimes(2));
    expect(mocked.dispose).toHaveBeenCalledTimes(1);
    expect(mocked.create.mock.calls[1]?.[0]).toBe('abcdefghijk');
  });
  it('shows an error after readiness and allows retry without silently replacing the song', async () => {
    const { result } = open();
    await waitFor(() => expect(mocked.play).toHaveBeenCalledTimes(1));
    act(() => status('error'));
    expect(result.current.status).toBe('error');
    expect(result.current.choice).toEqual(DEFAULT_SONG);
    act(() => result.current.toggle());
    await waitFor(() => expect(mocked.create).toHaveBeenCalledTimes(2));
  });
  it('stops playback when no music is chosen', async () => {
    const { result } = open();
    await waitFor(() => expect(mocked.play).toHaveBeenCalledTimes(1));
    act(() => result.current.selectSong({ kind: 'none' }));
    expect(mocked.pause).toHaveBeenCalled();
    expect(mocked.dispose).toHaveBeenCalledTimes(1);
    expect(result.current.playing).toBe(false);
  });
  it('restarts a paused song when that same song is selected again', async () => {
    const { result } = open();
    await waitFor(() => expect(mocked.play).toHaveBeenCalledTimes(1));
    act(() => status('playing'));
    act(() => result.current.toggle());
    act(() => result.current.selectSong(DEFAULT_SONG));
    await waitFor(() => expect(mocked.play).toHaveBeenCalledTimes(2));
    expect(mocked.create).toHaveBeenCalledTimes(2);
  });
  it('keeps a previously paused preference until the visitor requests play', async () => {
    window.localStorage.setItem('love60:music', 'off');
    const { result } = open();
    await waitFor(() => expect(result.current.status).toBe('paused'));
    expect(mocked.play).not.toHaveBeenCalled();
    act(() => result.current.toggle());
    expect(mocked.play).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem('love60:music')).toBe('on');
  });
});
