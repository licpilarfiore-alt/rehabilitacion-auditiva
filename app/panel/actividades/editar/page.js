'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Ejercicio from '@/lib/Ejercicio';
import { Icon, Cargando, Modal, toast, TIPOS, ETAPAS } from '@/lib/ui';
import Asignar from '../Asignar';

const VACIA = { titulo: '', etapa: ETAPAS[2], consigna: '', tipo: 'opciones', opciones: ['', '', '', ''], correcta: 0, material_id: '' };

function Editor() {
  const router = useRouter();
  const id = useSearchParams().get('id');
  const [a, setA] = useState(id ? null : VACIA);
  const [materiales, setMateriales] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [asignar, setAsignar] = useState(null);
  const [borrar, setBorrar] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase.from('materiales').select('*').order('creado', { ascending: false }).then(({ data }) => setMateriales(data || []));
    if (id) supabase.from('actividades').select('*').eq('id', id).maybeSingle().then(({ data }) => {
      if (!data) return router.replace('/panel/actividades');
      const ops = [...(data.opciones || [])]; while (ops.length < 2) ops.push('');
      setA({ ...data, opciones: ops, material_id: data.material_id || '', correcta: data.correcta ?? 0 });
    });
  }, [id]);

  if (!a) return <Cargando />;
  const c = (k) => (e) => setA({ ...a, [k]: e.target.value });
  const material = materiales.find((m) => m.id === a.material_id);

  async function guardar(yAsignar) {
    setError('');
    const ops = a.tipo === 'opciones' ? a.opciones.map((o) => o.trim()) : [];
    if (!a.titulo.trim()) return setError('Poné un nombre a la actividad.');
    if (a.tipo === 'opciones') {
      if (ops.filter(Boolean).length < 2) return setError('Escribí al menos dos opciones.');
      if (!ops[a.correcta]) return setError('Marcá cuál es la opción correcta (y que tenga texto).');
    }
    const limpias = a.tipo === 'opciones' ? ops.filter(Boolean) : [];
    const correcta = a.tipo === 'opciones' ? limpias.indexOf(ops[a.correcta]) : a.tipo === 'igual_distinto' ? Number(a.correcta) : null;
    const fila = { titulo: a.titulo.trim(), etapa: a.etapa || null, consigna: a.consigna.trim(), tipo: a.tipo, opciones: limpias, correcta, material_id: a.material_id || null };
    setGuardando(true);
    const q = id ? supabase.from('actividades').update(fila).eq('id', id).select().single() : supabase.from('actividades').insert(fila).select().single();
    const { data, error } = await q;
    setGuardando(false);
    if (error) return setError(error.message);
    toast('Actividad guardada');
    if (yAsignar) setAsignar(data.id);
    else router.push('/panel/actividades');
  }
  async function eliminar() {
    const { error } = await supabase.from('actividades').delete().eq('id', id);
    if (error) return toast('No se pudo eliminar', 'error');
    toast('Actividad eliminada'); router.replace('/panel/actividades');
  }
  const setOpcion = (i, v) => { const o = [...a.opciones]; o[i] = v; setA({ ...a, opciones: o }); };

  return (
    <>
      <Link className="back" href="/panel/actividades"><Icon n="back" />Actividades</Link>
      <div className="head"><div><h1>{id ? 'Editar actividad' : 'Nueva actividad'}</h1><p className="muted">A la derecha ves cómo la va a ver tu paciente</p></div></div>
      <div className="builder">
        <div className="card">
          {error && <div className="error" role="alert">{error}</div>}
          <div className="field"><label htmlFor="ac-t">Nombre de la actividad</label><input id="ac-t" className="input" placeholder="Ej.: ¿Qué palabra escuchaste?" value={a.titulo} onChange={c('titulo')} /></div>
          <div className="fila2">
            <div className="field"><label htmlFor="ac-e">Etapa</label><select id="ac-e" className="input" value={a.etapa || ''} onChange={c('etapa')}><option value="">Sin etapa</option>{ETAPAS.map((x) => <option key={x}>{x}</option>)}</select></div>
            <div className="field">
              <label htmlFor="ac-m">Material</label>
              <select id="ac-m" className="input" value={a.material_id} onChange={c('material_id')}>
                <option value="">Sin material</option>
                {materiales.map((m) => <option key={m.id} value={m.id}>{m.nombre} ({m.tipo})</option>)}
              </select>
              {materiales.length === 0 && <span className="small muted">Subí material en la <Link href="/panel/biblioteca">Biblioteca</Link>.</span>}
            </div>
          </div>
          <div className="field"><label htmlFor="ac-c">Consigna para el paciente</label><textarea id="ac-c" className="input" placeholder="Ej.: Escuchá la palabra con atención y elegí la que oíste. Podés repetir el audio las veces que quieras." value={a.consigna} onChange={c('consigna')} /></div>
          <div className="field">
            <span className="lbl">Tipo de respuesta</span>
            <div className="radio-cards">
              {Object.entries(TIPOS).map(([k, t]) => (
                <label key={k}><input type="radio" name="tipo" checked={a.tipo === k} onChange={() => setA({ ...a, tipo: k, correcta: 0 })} /><span><b>{t.nombre}</b><br /><span className="muted">{t.nota}</span></span></label>
              ))}
            </div>
          </div>
          {a.tipo === 'opciones' && (
            <div className="field">
              <span className="lbl">Opciones (marcá la correcta)</span>
              <div className="opt-grid">
                {a.opciones.map((o, i) => (
                  <div key={i} className="opt">
                    <input type="radio" name="correcta" checked={Number(a.correcta) === i} onChange={() => setA({ ...a, correcta: i })} aria-label={`Opción ${i + 1} es la correcta`} />
                    <input className="input" value={o} placeholder={`Opción ${i + 1}`} onChange={(e) => setOpcion(i, e.target.value)} />
                    {a.opciones.length > 2 && <button type="button" className="icon-btn" aria-label="Quitar opción" onClick={() => setA({ ...a, opciones: a.opciones.filter((_, j) => j !== i), correcta: Number(a.correcta) === i ? 0 : Number(a.correcta) > i ? a.correcta - 1 : a.correcta })}><Icon n="x" /></button>}
                  </div>
                ))}
              </div>
              {a.opciones.length < 8 && <button type="button" className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setA({ ...a, opciones: [...a.opciones, ''] })}><Icon n="plus" />Agregar opción</button>}
            </div>
          )}
          {a.tipo === 'igual_distinto' && (
            <div className="field">
              <span className="lbl">Respuesta correcta</span>
              <div className="chips">{['Igual', 'Distinto'].map((t, i) => <button type="button" key={t} className={`chip ${Number(a.correcta) === i ? 'sel' : ''}`} onClick={() => setA({ ...a, correcta: i })}>{t}</button>)}</div>
            </div>
          )}
          <div className="acciones" style={{ justifyContent: 'space-between' }}>
            {id ? <button className="btn btn-danger" onClick={() => setBorrar(true)}><Icon n="trash" />Eliminar</button> : <span />}
            <div className="chips">
              <button className="btn btn-ghost" disabled={guardando} onClick={() => guardar(false)}>Guardar</button>
              <button className="btn btn-primary" disabled={guardando} onClick={() => guardar(true)}>Guardar y asignar</button>
            </div>
          </div>
        </div>
        <div className="phone">
          <div className="cap">Vista previa · así la ve tu paciente</div>
          <Ejercicio previa actividad={{ ...a, id: 'previa', opciones: a.opciones, correcta: Number(a.correcta) }} material={material} />
        </div>
      </div>
      {asignar && <Asignar actividadId={asignar} onClose={() => { setAsignar(null); router.push('/panel/actividades'); }} />}
      {borrar && (
        <Modal titulo="¿Eliminar esta actividad?" sub="También se quita de los pacientes que la tienen asignada, junto con sus respuestas." onClose={() => setBorrar(false)}>
          <div className="acciones"><button className="btn btn-ghost" onClick={() => setBorrar(false)}>Cancelar</button><button className="btn btn-danger" onClick={eliminar}>Sí, eliminar</button></div>
        </Modal>
      )}
    </>
  );
}

export default function Pagina() {
  return <Suspense fallback={<Cargando />}><Editor /></Suspense>;
}
