'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useSesion } from '@/lib/sesion';
import { Icon, Cargando, Vacio, iniciales, nombreCompleto, hace, diasDesde, fecha } from '@/lib/ui';

export default function PanelInicio() {
  const s = useSesion();
  const [d, setD] = useState(null);

  useEffect(() => {
    (async () => {
      const [pac, rev, asig, resp] = await Promise.all([
        supabase.from('perfiles').select('*').eq('rol', 'paciente').neq('estado', 'desactivado'),
        supabase.from('respuestas').select('id, creado, perfiles(nombre, apellido), asignaciones(actividades(titulo, tipo))').eq('revisada', false).order('creado').limit(6),
        supabase.from('asignaciones').select('id, estado, fecha_limite, creado, paciente_id, perfiles(nombre, apellido), actividades(titulo)'),
        supabase.from('respuestas').select('paciente_id, creado').order('creado', { ascending: false }),
      ]);
      const ultima = {};
      for (const r of resp.data || []) ultima[r.paciente_id] ||= r.creado;
      const pacientes = (pac.data || []).map((p) => ({ ...p, ultima: ultima[p.id] }));
      const recientes = (asig.data || []).filter((a) => diasDesde(a.creado) <= 14);
      const cumplimiento = recientes.length ? Math.round((recientes.filter((a) => a.estado !== 'pendiente').length / recientes.length) * 100) : null;
      const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
      const en7 = new Date(hoy); en7.setDate(en7.getDate() + 7);
      const vencen = (asig.data || []).filter((a) => a.estado === 'pendiente' && a.fecha_limite && new Date(a.fecha_limite + 'T12:00') >= hoy && new Date(a.fecha_limite + 'T12:00') <= en7)
        .sort((a, b) => a.fecha_limite.localeCompare(b.fecha_limite));
      setD({
        pacientes,
        activos: pacientes.filter((p) => p.estado === 'activo').length,
        revisar: rev.data || [],
        cumplimiento,
        quietos: pacientes.filter((p) => p.estado === 'activo' && diasDesde(p.ultima || p.creado) > 7),
        vencen,
      });
    })();
  }, []);

  const h = new Date().getHours();
  const saludo = h < 13 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
  const hoyTxt = new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase());

  return (
    <>
      <div className="head">
        <div>
          <h1>{saludo}, {s.perfil?.nombre || 'Pilar'}</h1>
          <p className="muted">{hoyTxt}</p>
        </div>
        <Link className="btn btn-primary" href="/panel/actividades/editar"><Icon n="plus" />Nueva actividad</Link>
      </div>
      {!d ? <Cargando /> : d.pacientes.length === 0 ? (
        <div className="card">
          <Vacio icono="users" titulo="Tu plataforma está lista" texto="Empezá por crear el usuario de tu primer paciente y subir tu material a la biblioteca.">
            <div className="chips" style={{ justifyContent: 'center' }}>
              <Link className="btn btn-primary" href="/panel/pacientes?nuevo=1"><Icon n="plus" />Crear paciente</Link>
              <Link className="btn btn-soft" href="/panel/biblioteca"><Icon n="upload" />Subir material</Link>
            </div>
          </Vacio>
        </div>
      ) : (
        <>
          <div className="stats">
            <div className="card stat"><div className="n">{d.activos}</div><div className="l">Pacientes activos</div></div>
            <div className="card stat"><div className="n">{d.revisar.length}</div><div className="l">Respuestas por revisar</div></div>
            <div className="card stat">
              <div className="n">{d.cumplimiento == null ? '—' : `${d.cumplimiento}%`}</div>
              <div className="l">Actividades respondidas (últimos 14 días)</div>
              {d.cumplimiento != null && <div className="barra"><i style={{ width: `${d.cumplimiento}%` }} /></div>}
            </div>
            <div className="card stat"><div className="n">{d.quietos.length}</div><div className="l">Sin practicar hace más de 7 días</div></div>
          </div>
          <div className="grid2">
            <div className="card">
              <div className="card-head"><h3>Por revisar</h3><Link className="btn btn-soft btn-sm" href="/panel/revision">Ver todo</Link></div>
              {d.revisar.length === 0 ? <p className="muted">No hay respuestas pendientes.</p> : (
                <div className="list">
                  {d.revisar.map((r) => (
                    <Link key={r.id} href={`/panel/revision?id=${r.id}`} className="row clickable">
                      <div className="avatar">{iniciales(r.perfiles)}</div>
                      <div className="grow"><div className="t">{nombreCompleto(r.perfiles)}</div><div className="s">{r.asignaciones?.actividades?.titulo}</div></div>
                      <span className="small muted">{hace(r.creado)}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <div className="card">
              <h3>Necesitan un mensaje tuyo</h3>
              <p className="small muted" style={{ marginBottom: 6 }}>Sin respuestas en la última semana</p>
              {d.quietos.length === 0 ? <p className="muted">Todos practicaron esta semana.</p> : (
                <div className="list">
                  {d.quietos.map((p) => (
                    <Link key={p.id} href={`/panel/pacientes/${p.id}`} className="row clickable">
                      <div className="avatar">{iniciales(p)}</div>
                      <div className="grow"><div className="t">{nombreCompleto(p)}</div><div className="s">Última respuesta: {p.ultima ? hace(p.ultima).toLowerCase() : 'todavía ninguna'}</div></div>
                    </Link>
                  ))}
                </div>
              )}
              <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid #f0ebe1' }}>
                <h3 style={{ marginBottom: 6 }}>Vencen esta semana</h3>
                {d.vencen.length === 0 ? <p className="muted">Nada vence en los próximos 7 días.</p> : d.vencen.slice(0, 6).map((a) => (
                  <div key={a.id} className="row">
                    <div className="grow"><div className="t">{a.actividades?.titulo}</div><div className="s">{nombreCompleto(a.perfiles)} · vence el {fecha(a.fecha_limite)}</div></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
