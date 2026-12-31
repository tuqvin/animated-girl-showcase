import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DEFAULT_SONG, songTitle, youtubeVideoId, type SongChoice } from '@/utils/songChoice';

export function SongPicker({ song, onSong }: { song: SongChoice; onSong: (song: SongChoice) => void }) {
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const apply = () => {
    const videoId = youtubeVideoId(link);
    if (!videoId) { setError('Paste a YouTube video link, not a playlist or search page.'); return; }
    setError('');
    onSong({ kind: 'youtube', videoId, title: 'Your chosen YouTube song' });
  };
  return (
    <fieldset className="space-y-3 rounded-xl border border-border p-4">
      <legend className="px-1 font-display text-xl">Choose their song</legend>
      <p className="text-sm text-accent-foreground">Selected: {songTitle(song)}</p>
      <label className="block text-sm" htmlFor="song-link">YouTube song link</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input id="song-link" type="url" placeholder="https://www.youtube.com/watch?v=…" value={link} onChange={(e) => { setLink(e.target.value); setError(''); }} aria-invalid={!!error} aria-describedby="song-link-help" />
        <Button type="button" variant="gold" onClick={apply}>Use this song</Button>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <p id="song-link-help" className="text-xs text-muted-foreground">Paste a song’s Share link. Some YouTube videos don’t allow playback on other sites; use another link if that happens. Internet required.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => onSong(DEFAULT_SONG)}>Original song</Button>
        <Button type="button" variant="outline" onClick={() => onSong({ kind: 'instrumental' })}>Soft instrumental</Button>
        <Button type="button" variant="outline" onClick={() => onSong({ kind: 'none' })}>No music</Button>
      </div>
    </fieldset>
  );
}