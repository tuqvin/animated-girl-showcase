import { useCallback, useEffect, useRef, useState } from 'react';
import { createAmbientMusic, type AmbientMusic } from '@/utils/ambientMusic';
import { DEFAULT_SONG, type SongChoice, songTitle } from '@/utils/songChoice';
import { createBackgroundSong, type BackgroundSong, type SongStatus } from '@/utils/youtubeMusic';

export function useBackgroundMusic() {
  const [choice, setChoice] = useState<SongChoice>(DEFAULT_SONG);
  const [on, setOn] = useState(true);
  const [activated, setActivated] = useState(false);
  const [status, setStatus] = useState<SongStatus>('idle');
  const [retry, setRetry] = useState(0);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const song = useRef<BackgroundSong | null>(null);
  const melody = useRef<AmbientMusic | null>(null);
  const wanted = useRef(on);
  wanted.current = on;

  useEffect(() => {
    try {
      if (window.localStorage.getItem('love60:music') === 'off') setOn(false);
    } catch { /* Music still works when browser preferences are unavailable. */ }
  }, []);

  useEffect(() => {
    const start = () => setActivated(true);
    window.addEventListener('pointerdown', start, { once: true });
    window.addEventListener('keydown', start, { once: true });
    return () => {
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
    };
  }, []);

  useEffect(() => {
    if (!activated || choice.kind === 'none') { setStatus('idle'); return; }
    const controller = new AbortController();
    setStatus('loading');
    if (choice.kind === 'instrumental') {
      melody.current = createAmbientMusic();
      if (wanted.current && melody.current) { melody.current.start(); setStatus('playing'); }
      else setStatus('paused');
    } else if (hostRef.current) {
      const host = hostRef.current;
      const slot = document.createElement('div');
      host.appendChild(slot);
      void createBackgroundSong(choice.videoId, slot, setStatus, controller.signal).then((next) => {
        if (controller.signal.aborted) { next.dispose(); return; }
        song.current = next;
        if (wanted.current) { setStatus('blocked'); next.play(); }
        else setStatus('paused');
      }).catch(() => { if (!controller.signal.aborted) setStatus((current) => current === 'restricted' ? current : 'error'); });
    }
    return () => {
      controller.abort();
      song.current?.dispose(); song.current = null;
      melody.current?.dispose(); melody.current = null;
      hostRef.current?.replaceChildren();
    };
  }, [choice, activated, retry]);

  const toggle = useCallback(() => {
    setActivated(true);
    if (status === 'error' || status === 'restricted') { setOn(true); wanted.current = true; setRetry((r) => r + 1); return; }
    const next = status === 'playing' ? false : !on || status === 'blocked' || status === 'paused' || status === 'idle';
    setOn(next);
    wanted.current = next;
    try { window.localStorage.setItem('love60:music', next ? 'on' : 'off'); } catch { /* Optional preference. */ }
    if (next) {
      song.current?.play();
      if (melody.current) { melody.current.start(); setStatus('playing'); }
    } else {
      song.current?.pause(); melody.current?.stop(); setStatus('paused');
    }
  }, [on, status]);

  const selectSong = useCallback((next: SongChoice) => {
    song.current?.pause(); melody.current?.stop();
    wanted.current = next.kind !== 'none';
    setOn(wanted.current);
    try { window.localStorage.setItem('love60:music', wanted.current ? 'on' : 'off'); } catch { /* Optional preference. */ }
    setActivated(true);
    setChoice(next);
    setRetry((r) => r + 1);
  }, []);
  return { on, playing: status === 'playing', status, toggle, hostRef, choice, selectSong, title: songTitle(choice) };
}
