'use client';
import { useEffect, useState } from 'react';
import { urlFirmada } from './supabase';
import { Icon } from './ui';

// Muestra un material (video, audio, imagen, PDF o enlace) con una dirección segura temporal.
export function VerMaterial({ m, compacto }) {
  const [url, setUrl] = useState(m?.tipo === 'enlace' ? m.url : null);
  useEffect(() => {
    let vivo = true;
    if (m && m.tipo !== 'enlace') urlFirmada('material', m.ruta).then((u) => vivo && setUrl(u));
    return () => { vivo = false; };
  }, [m?.id]);
  if (!m) return null;
  if (!url) return <div className="material-box muted small">Cargando material…</div>;
  if (m.tipo === 'video') return <video className="material-media" src={url} controls playsInline preload="metadata" />;
  if (m.tipo === 'audio') return <audio className="material-audio" src={url} controls preload="metadata" />;
  if (m.tipo === 'imagen') return <img className="material-media" src={url} alt={m.nombre} />;
  const seguro = /^https:\/\//.test(url);
  return (
    <a className={`material-box link ${compacto ? 'small' : ''}`} href={seguro ? url : undefined} target="_blank" rel="noopener noreferrer">
      <Icon n={m.tipo === 'pdf' ? 'pdf' : 'enlace'} /> {m.tipo === 'pdf' ? 'Abrir el documento' : 'Abrir el enlace'}: {m.nombre}
    </a>
  );
}
