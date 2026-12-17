'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Cargando, Vacio, GraficoLineas, progresoSemanal, fecha, RESULTADOS } from '@/lib/ui';

export default function Progreso() {
  const [resp, setResp] = useState(null);
  useEffect(() => {
    supabase.from('respuestas').select('*, asignaciones(actividades(titulo, etapa))').order('creado', { ascending: false }).then(({ data }) => setResp(data || []));
  }, []);
  if (!resp) return <Cargando />;

  const prog = progresoSemanal(resp, 8, false);
  const vals = prog.series[0]?.datos.filter((v) => v != null) || [];
  const mensajes = resp.filter((r) => r.devolucion);
  const total = resp.length;

  return (
    <>
      <h1 style={{ marginBottom: 6 }}>Mi progreso</h1>
      <p className="muted" style={{ marginBottom: 18 }}>{total === 0 ? 'Todavía no respondiste actividades.' : `Respondiste ${total} ${total === 1 ? 'actividad' : 'actividades'}.`}</p>
      {vals.length > 0 && (
        <div className="card" style={{ marginBottom: 22 }}>
          <h3>Respuestas correctas por semana</h3>
          <GraficoLineas {...prog} />
          {vals.length > 1 && <p style={{ marginTop: 8 }}>Empezaste con <b>{vals[0]}%</b> y la última semana llegaste a <b>{vals.at(-1)}%</b>.{vals.at(-1) > vals[0] ? ' ¡Muy buen avance!' : ' Seguí practicando, cada semana suma.'}</p>}
        </div>
      )}
      <div className="sec-t">Mensajes de Pilar</div>
      {mensajes.length === 0 ? <div className="card"><Vacio icono="rev" titulo="Todavía no hay mensajes" texto="Cuando Pilar revise tus respuestas, te deja sus comentarios acá." /></div> : mensajes.map((r) => (
        <div key={r.id} className="note">
          <div className="who"><img src="/icono.svg" alt="" /><b>Lic. Pilar Fiore</b><span className="muted">· {fecha(r.revisada_en || r.creado)} · {r.asignaciones?.actividades?.titulo}</span></div>
          <p style={{ whiteSpace: 'pre-wrap' }}>{r.devolucion}</p>
          {r.resultado && <span className="chip" style={{ marginTop: 8 }}>{RESULTADOS[r.resultado]}</span>}
        </div>
      ))}
    </>
  );
}
