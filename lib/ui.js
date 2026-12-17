'use client';
import { useEffect, useState } from 'react';

export const ETAPAS = ['Detección', 'Discriminación', 'Identificación', 'Comprensión', 'Lectura labial', 'Tarea en casa', 'Educación'];
export const DISPOSITIVOS = ['Audífonos bilaterales', 'Audífono derecho', 'Audífono izquierdo', 'Implante coclear', 'Implante y audífono', 'Otro'];
export const TIPOS = {
  opciones: { nombre: 'Elección múltiple', nota: 'Se corrige sola' },
  igual_distinto: { nombre: 'Igual / distinto', nota: 'Se corrige sola' },
  texto: { nombre: 'Texto libre', nota: 'La corregís vos' },
  audio: { nombre: 'Grabar su voz', nota: 'La corregís vos' },
  hecho: { nombre: 'Marcar como hecha', nota: 'Registro de cumplimiento' },
};
export const RESULTADOS = { correcta: 'Correcta', parcial: 'Parcial', repetir: 'Para repetir', incorrecta: 'Incorrecta', hecha: 'Hecha' };
export const PUNTAJE = { correcta: 100, parcial: 50, repetir: 0 };

const P = {
  home: 'M3 11l9-7 9 7M5 10v10h14V10',
  users: 'M9 11.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.6a3.4 3.4 0 010 6.8M18 14.8c2 .7 3.2 2.5 3.6 5.2',
  lib: 'M3 7a3 3 0 013-3h12a3 3 0 013 3v10a3 3 0 01-3 3H6a3 3 0 01-3-3zM10 9.5v5l4-2.5z',
  act: 'M9 4h6M8 4H6a2 2 0 00-2 2v13a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-2M8.5 12.5l2.2 2.2 4.8-4.8',
  rev: 'M4 5h16v11H9l-5 4zM8.5 10.5h7',
  play: 'M8 5.5v13l11-6.5z',
  video: 'M3 8.5A2.5 2.5 0 015.5 6h8A2.5 2.5 0 0116 8.5v7a2.5 2.5 0 01-2.5 2.5h-8A2.5 2.5 0 013 15.5zM16 10.5l5-3v9l-5-3',
  audio: 'M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2',
  imagen: 'M4 6a2 2 0 012-2h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2zM4 16l5-5 4 4 3-3 4 4M15 8.5h.01',
  pdf: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 17h4',
  enlace: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 17.5a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM20 20l-4-4',
  back: 'M15 5l-7 7 7 7',
  upload: 'M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3',
  ear: 'M7 9a5 5 0 0110 0c0 3-2.5 4-3 6.5-.4 2-1.6 3.5-3.5 3.5A3 3 0 017.5 16M10 9.5a2 2 0 014 0c0 1.2-1 1.6-1.6 2.4',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  mic: 'M9 6a3 3 0 016 0v6a3 3 0 01-6 0zM5.5 11a6.5 6.5 0 0013 0M12 17.5V21',
  stop: 'M7 7h10v10H7z',
  logout: 'M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 16l-4-4 4-4M6 12h10',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  key: 'M14 10a4 4 0 10-3.5 4L8 16.5V19h2.5v-2h2l1-1M15.5 8.5h.01',
  x: 'M6 6l12 12M18 6L6 18',
};
export function Icon({ n, size }) {
  const fill = n === 'play' || n === 'stop';
  return (
    <svg className="icon" viewBox="0 0 24 24" style={size ? { width: size, height: size } : undefined} aria-hidden="true">
      <path d={P[n]} fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'} />
    </svg>
  );
}

export function Modal({ titulo, sub, onClose, children, ancho }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={ancho ? { maxWidth: ancho } : undefined} role="dialog" aria-modal="true">
        <div className="modal-head">
          <div>
            <h2>{titulo}</h2>
            {sub && <p className="muted small">{sub}</p>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar"><Icon n="x" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

// Avisos breves: toast('Guardado')
export function toast(msg, tipo) {
  dispatchEvent(new CustomEvent('aviso', { detail: { msg, tipo } }));
}
export function Toasts() {
  const [lista, setLista] = useState([]);
  useEffect(() => {
    const f = (e) => {
      const id = Math.random();
      setLista((l) => [...l, { id, ...e.detail }]);
      setTimeout(() => setLista((l) => l.filter((x) => x.id !== id)), 3200);
    };
    addEventListener('aviso', f);
    return () => removeEventListener('aviso', f);
  }, []);
  return <div className="toasts">{lista.map((t) => <div key={t.id} className={`toast ${t.tipo || ''}`}>{t.msg}</div>)}</div>;
}

export function Vacio({ icono = 'ear', titulo, texto, children }) {
  return (
    <div className="vacio">
      <div className="vacio-ic"><Icon n={icono} size={30} /></div>
      <h3>{titulo}</h3>
      {texto && <p className="muted">{texto}</p>}
      {children}
    </div>
  );
}

export const Cargando = () => <div className="cargando"><span /><span /><span /></div>;

export const iniciales = (p) => `${(p?.nombre || '?')[0] || ''}${(p?.apellido || '')[0] || ''}`.toUpperCase();
export const nombreCompleto = (p) => [p?.nombre, p?.apellido].filter(Boolean).join(' ') || 'Sin nombre';
export const fecha = (d) => (d ? new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }) : '');
export function hace(d) {
  if (!d) return 'Nunca';
  const dias = Math.floor((Date.now() - new Date(d)) / 864e5);
  if (dias <= 0) return 'Hoy';
  if (dias === 1) return 'Ayer';
  return `Hace ${dias} días`;
}
export const diasDesde = (d) => (d ? Math.floor((Date.now() - new Date(d)) / 864e5) : Infinity);

// Agrupa respuestas con puntaje por semana (últimas n semanas) y por etapa.
export function progresoSemanal(respuestas, n = 8, porEtapa = true) {
  const lunes = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const hoy = lunes(new Date());
  const semanas = Array.from({ length: n }, (_, i) => { const d = new Date(hoy); d.setDate(d.getDate() - 7 * (n - 1 - i)); return d; });
  const etiquetas = semanas.map((d) => d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }));
  const grupos = {};
  for (const r of respuestas) {
    if (r.puntaje == null) continue;
    const s = semanas.findIndex((d) => d.getTime() === lunes(r.creado).getTime());
    if (s < 0) continue;
    const k = porEtapa ? r.etapa || 'Sin etapa' : 'Total';
    grupos[k] ||= semanas.map(() => []);
    grupos[k][s].push(r.puntaje);
  }
  const series = Object.entries(grupos).map(([nombre, arr]) => ({
    nombre,
    datos: arr.map((v) => (v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null)),
  }));
  return { etiquetas, series };
}

const COLORES = ['#015586', '#56BAD1', '#B48BC2', '#3D97B7', '#8C6A9A', '#7FCBDC', '#01446b'];
export function GraficoLineas({ etiquetas, series, alto = 220 }) {
  const w = 600, h = alto, pl = 40, pr = 18, pt = 16, pb = 30, iw = w - pl - pr, ih = h - pt - pb, n = etiquetas.length;
  const X = (i) => pl + (n === 1 ? iw / 2 : (i * iw) / (n - 1));
  const Y = (v) => pt + ih - (v / 100) * ih;
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img" aria-label="Porcentaje de aciertos por semana">
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1={pl} x2={w - pr} y1={Y(v)} y2={Y(v)} stroke="#eee7da" />
            <text x={pl - 8} y={Y(v) + 4} fontSize="11" textAnchor="end" fill="#8597a5">{v}%</text>
          </g>
        ))}
        {etiquetas.map((l, i) => <text key={i} x={X(i)} y={h - 8} fontSize="11" textAnchor="middle" fill="#8597a5">{l}</text>)}
        {series.map((s, si) => {
          const c = COLORES[si % COLORES.length];
          const pts = s.datos.map((v, i) => (v == null ? null : [X(i), Y(v)]));
          let d = '', abierto = false;
          pts.forEach((p) => { if (!p) return; d += `${abierto ? 'L' : 'M'}${p[0]} ${p[1]}`; abierto = true; });
          const ult = [...pts].reverse().find(Boolean);
          const uv = [...s.datos].reverse().find((v) => v != null);
          return (
            <g key={s.nombre}>
              <path d={d} fill="none" stroke={c} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              {pts.map((p, i) => p && <circle key={i} cx={p[0]} cy={p[1]} r="3.5" fill={c} />)}
              {ult && <text x={ult[0] - 8} y={ult[1] - 10} fontSize="12" fontWeight="600" textAnchor="end" fill={c}>{uv}%</text>}
            </g>
          );
        })}
      </svg>
      {series.length > 1 && (
        <div className="leyenda">{series.map((s, i) => <span key={s.nombre}><i style={{ background: COLORES[i % COLORES.length] }} />{s.nombre}</span>)}</div>
      )}
    </div>
  );
}

export function Anillo({ hechas, total, texto = 'esta semana' }) {
  const r = 40, c = 2 * Math.PI * r, p = total ? hechas / total : 0;
  return (
    <svg className="ring" viewBox="0 0 96 96" aria-label={`${hechas} de ${total} ${texto}`}>
      <circle cx="48" cy="48" r={r} stroke="#e6eef1" strokeWidth="9" fill="none" />
      <circle cx="48" cy="48" r={r} stroke="#56BAD1" strokeWidth="9" fill="none" strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} transform="rotate(-90 48 48)" />
      <text x="48" y="48" textAnchor="middle" fontSize="22" fontWeight="600" fill="#015586">{hechas}/{total}</text>
      <text x="48" y="64" textAnchor="middle" fontSize="10" fill="#5d7385">{texto}</text>
    </svg>
  );
}

export function tipoDeArchivo(file) {
  const t = file.type || '';
  if (t.startsWith('video/')) return 'video';
  if (t.startsWith('audio/')) return 'audio';
  if (t.startsWith('image/')) return 'imagen';
  if (t === 'application/pdf') return 'pdf';
  return null;
}
export const tamano = (b) => (b == null ? '' : b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
