'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { supabase, urlFirmada } from '@/lib/supabase';
import { Icon, Cargando, Vacio, toast, iniciales, nombreCompleto, hace, RESULTADOS, PUNTAJE, TIPOS } from '@/lib/ui';
import { opcionesDe } from '@/lib/Ejercicio';

const SEL = '*, perfiles(id, nombre, apellido), asignaciones(id, actividades(*))';

function Revision() {
  const inicial = useSearchParams().get('id');
  const [vista, setVista] = useState('pendientes');
  const [lista, setLista] = useState(null);
  const [selId, setSelId] = useState(inicial);

  async function cargar() {
    const q = vista === 'pendientes'
      ? supabase.from('respuestas').select(SEL).eq('revisada', false).order('creado')
      : supabase.from('respuestas').select(SEL).eq('revisada', true).order('revisada_en', { ascending: false }).limit(40);
    const { data } = await q;
    setLista(data || []);
    if (!selId || !(data || []).some((r) => r.id === selId)) setSelId(data?.[0]?.id || null);
  }
  useEffect(() => { setLista(null); cargar(); }, [vista]);

  const sel = (lista || []).find((r) => r.id === selId);

  return (
    <>
      <div className="head">
        <div><h1>Revisión</h1><p className="muted">{vista === 'pendientes' ? `${lista?.length ?? '…'} respuestas esperan tu devolución` : 'Últimas respuestas revisadas'}</p></div>
        <div className="chips">
          <button className={`chip ${vista === 'pendientes' ? 'sel' : ''}`} onClick={() => setVista('pendientes')}>Por revisar</button>
          <button className={`chip ${vista === 'revisadas' ? 'sel' : ''}`} onClick={() => setVista('revisadas')}>Revisadas</button>
        </div>
      </div>
      {!lista ? <Cargando /> : lista.length === 0 ? (
        <div className="card"><Vacio icono="rev" titulo={vista === 'pendientes' ? 'No hay nada para revisar' : 'Todavía no revisaste respuestas'} texto="Cuando un paciente responda una actividad de texto o grabe su voz, aparece acá." /></div>
      ) : (
        <div className="review">
          <div className="card" style={{ padding: 10 }}>
            <div className="list">
              {lista.map((r) => (
                <button key={r.id} className="row clickable" style={{ border: 0, background: r.id === selId ? '#f1f8fb' : 'transparent', textAlign: 'left', width: '100%' }} onClick={() => setSelId(r.id)}>
                  <div className="avatar">{iniciales(r.perfiles)}</div>
                  <div className="grow"><div className="t">{nombreCompleto(r.perfiles)}</div><div className="s">{r.asignaciones?.actividades?.titulo}</div></div>
                  <span className="small muted">{vista === 'pendientes' ? hace(r.creado) : RESULTADOS[r.resultado] || ''}</span>
                </button>
              ))}
            </div>
          </div>
          {sel ? <Detalle key={sel.id} r={sel} onListo={() => { dispatchEvent(new Event('revision-cambio')); cargar(); }} /> : <div className="card muted">Elegí una respuesta.</div>}
        </div>
      )}
    </>
  );
}

function Detalle({ r, onListo }) {
  const act = r.asignaciones?.actividades || {};
  const [audio, setAudio] = useState(null);
  const [resultado, setResultado] = useState(r.resultado && PUNTAJE[r.resultado] != null ? r.resultado : 'correcta');
  const [devolucion, setDevolucion] = useState(r.devolucion || '');
  const [guardando, setGuardando] = useState(false);
  const nombre = r.perfiles?.nombre || '';

  useEffect(() => { if (r.audio_ruta) urlFirmada('respuestas', r.audio_ruta).then(setAudio); }, [r.id]);

  async function guardar(repetir) {
    setGuardando(true);
    const res = repetir ? 'repetir' : resultado;
    const { error } = await supabase.from('respuestas').update({
      resultado: res, puntaje: PUNTAJE[res], devolucion: devolucion.trim() || null, revisada: true, revisada_en: new Date().toISOString(),
    }).eq('id', r.id);
    if (!error) await supabase.from('asignaciones').update({ estado: repetir ? 'pendiente' : 'revisada' }).eq('id', r.asignacion_id);
    setGuardando(false);
    if (error) return toast('No se pudo guardar', 'error');
    toast(repetir ? `Le pediste a ${nombre} que la repita` : `Devolución enviada a ${nombre}`);
    onListo();
  }

  const opciones = opcionesDe(act);
  return (
    <div className="card">
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 14 }}>
        <div className="avatar">{iniciales(r.perfiles)}</div>
        <div style={{ flex: 1 }}><h3>{act.titulo}</h3><p className="small muted"><Link href={`/panel/pacientes/${r.perfiles?.id}`}>{nombreCompleto(r.perfiles)}</Link> · {hace(r.creado)} · {TIPOS[act.tipo]?.nombre}</p></div>
      </div>
      {act.consigna && <div className="caja" style={{ marginBottom: 12 }}><span>Consigna</span>{act.consigna}</div>}
      <div className="caja" style={{ marginBottom: 16 }}>
        <span>Respuesta de {nombre}</span>
        {r.audio_ruta ? (audio ? <audio src={audio} controls style={{ width: '100%', marginTop: 6 }} /> : 'Cargando grabación…') : null}
        {r.respuesta?.opcion != null && <b>{opciones[r.respuesta.opcion] ?? `Opción ${r.respuesta.opcion + 1}`} {r.es_correcta ? '(correcta)' : '(incorrecta)'}</b>}
        {r.respuesta?.hecho && <b>Marcó la actividad como hecha.</b>}
        {r.respuesta?.texto && r.respuesta?.opcion == null && <p style={{ whiteSpace: 'pre-wrap', fontWeight: 500 }}>{r.respuesta.texto}</p>}
      </div>
      <span className="lbl">Resultado</span>
      <div className="score">
        {['correcta', 'parcial', 'repetir'].map((k) => <button key={k} className={resultado === k ? 'on' : ''} onClick={() => setResultado(k)}>{RESULTADOS[k]}</button>)}
      </div>
      <div className="field">
        <label htmlFor="dev">Devolución para {nombre}</label>
        <textarea id="dev" className="input" placeholder={`Ej.: ¡Muy bien, ${nombre}! Se nota el avance en las frases largas.`} value={devolucion} onChange={(e) => setDevolucion(e.target.value)} />
      </div>
      <div className="acciones">
        <button className="btn btn-ghost" disabled={guardando} onClick={() => guardar(true)}>Pedir que la repita</button>
        <button className="btn btn-primary" disabled={guardando} onClick={() => guardar(false)}>{r.revisada ? 'Actualizar devolución' : 'Enviar devolución'}</button>
      </div>
    </div>
  );
}

export default function Pagina() {
  return <Suspense fallback={<Cargando />}><Revision /></Suspense>;
}
