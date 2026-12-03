import { useEffect, useMemo, useRef, useState } from 'react';
import NowPlaying from '../components/nowplaying/NowPlaying.jsx';

const item = {
  id: 'sonora-demo',
  uri: 'sonora:demo',
  type: 'track',
  name: 'Luces al fondo',
  duration_ms: 24000,
  artists: [{ name: 'Sonora' }],
  album: { name: 'Luces al fondo', images: [{ url: '/icons/icon-512.png' }] },
};

const lyrics = {
  status: 'synced',
  lines: [
    'Baja el ruido de la calle',
    'Las ventanas guardan luz',
    'Pasa un tren al otro lado',
    'Y la noche suena azul',
    'Deja un rato la ventana abierta',
    'Que la música entre aquí',
  ].map((text, i) => ({ t: i * 4000, text })),
};

export default function Demo({ onClose }) {
  const audio = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [volume, setVolume] = useState(60);
  const [error, setError] = useState('');
  useEffect(() => {
    const player = audio.current;
    return () => player?.pause();
  }, []);
  const clock = useMemo(() => ({
    now: () => (audio.current?.currentTime || 0) * 1000,
    jump: (ms) => { if (audio.current) audio.current.currentTime = ms / 1000; },
  }), []);
  const actions = {
    seek: clock.jump,
    toggle: () => {
      const player = audio.current;
      if (!player) return;
      if (player.paused) {
        setError('');
        player.volume = volume / 100;
        player.play().catch(() => {
          if (audio.current === player) setError('No se pudo reproducir la pista de muestra. Inténtalo otra vez.');
        });
      } else {
        player.pause();
      }
    },
    volume: (value) => {
      if (audio.current) audio.current.volume = value / 100;
      setVolume(value);
    },
  };
  return (
    <>
      <audio ref={audio} src="/demo/luces-al-fondo.wav" preload="metadata"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
        onSeeked={(e) => setPosition(e.currentTarget.currentTime * 1000)} />
      <NowPlaying clock={clock} onClose={onClose} demo={{
        playback: { item, is_playing: playing, progress_ms: position, device: { volume_percent: volume } },
        actions, volumeNow: volume, lyrics, error,
      }} />
    </>
  );
}
