'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { supabase, api } from '@/lib/supabase';
import { Icon, Cargando, Modal, Vacio, toast, iniciales, nombreCompleto, fecha, hace, progresoSemanal, GraficoLineas, ETAPAS, DISPOSITIVOS, RESULTADOS } from '@/lib/ui';
import Asignar from '../../actividades/Asignar';
import { Credenciales } from '../NuevoPaciente';

const ESTADO_ASIG = { pendiente: ['Pendiente', 'warn'], respondida: ['Esperando tu revisión', 'lilac'], revisada: ['Revisada', 'good'] };

export default function FichaPaciente() {
  const { id } = useParams();
  const router = useRouter();
  const [p, setP] = useState(null);
  const [asig, setAsig] = useState([]);
  const [resp, setResp] = useState([]);
  const [nota, setNota] = useState('');
  const [notaGuardada, setNotaGuardada] = useState('');
  const [modal, setModal] = useState(null);
  const [clave, setClave] = useState(null);

  async function cargar() {
    const [per, a, r, n] = await Promise.all([
      supabase.from('perfiles').select('*').eq('id', id).maybeSingle(),
      supabase.from('asignaciones').select('*, actividades(titulo, etapa, tipo)').eq('paciente_id', id).order('creado', { ascending: false }),
      supabase.from('respuestas').select('id, asignacion_id, puntaje, resultado, creado, asignaciones(actividades(etapa))').eq('paciente_id', id).order('creado', { ascending: false }),
      supabase.from('notas').select('texto').eq('paciente_id', id).maybeSingle(),
    ]);
    if (!per.data) return setP(false);
    setP(per.data); setAsig(a.data || []); setResp(r.data || []);
    setNota(n.data?.texto || ''); setNotaGuardada(n.data?.texto || '');
  }
  useEffect(() => { cargar(); }, [id]);

  async function guardarNota() {
    if (nota === notaGuardada) return;
    const { error } = await supabase.from('notas').upsert({ paciente_id: id, texto: nota, actualizado: new Date().toISOString() });
    if (error) return toast('No se pudo guardar la nota', 'error');
    setNotaGuardada(nota); toast('Nota guardada');
  }
  async function quitarAsig(a) {
    const { error } = await supabase.from('asignaciones').delete().eq('id', a.id);
    if (error) return toast('No se pudo quitar', 'error');
    toast('Actividad quitada'); cargar();
  }
  async function accion(acc) {
    try {
      const r = await api('/api/pacientes/accion', { id, accion: acc });
      if (acc === 'clave') setClave(r.clave);
      if (acc === 'eliminar') { toast('Paciente eliminado'); return router.replace('/panel/pacientes'); }
      if (acc !== 'clave') toast(acc === 'desactivar' ? 'Acceso desactivado' : 'Acceso activado');
      setModal(acc === 'clave' ? 'clave' : null); cargar();
    } catch (e) { toast(e.message, 'error'); }
  }

  if (p === null) return <Cargando />;
  if (p === false) return <Vacio titulo="No encontramos este paciente"><Link className="btn btn-soft" href="/panel/pacientes">Volver a pacientes</Link></Vacio>;

  const ultimaPorAsig = {};
  for (const r of resp) ultimaPorAsig[r.asignacion_id] ||= r;
  const prog = progresoSemanal(resp.map((r) => ({ ...r, etapa: r.asignaciones?.actividades?.etapa })));
  const hayProg = prog.series.some((s) => s.datos.some((v) => v != null));

  return (
    <>
      <Link className="back" href="/panel/pacientes"><Icon n="back" />Pacientes</Link>
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="avatar lg">{iniciales(p)}</div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <h2>{nombreCompleto(p)}</h2>
            <p className="muted">Usuario: <b>{p.usuario}</b>{p.estado === 'desactivado' && ' · sin acceso'}{p.estado === 'pausado' && ' · pausado'}</p>
          </div>
          <button className="btn btn-ghost" onClick={() => setModal('editar')}><Icon n="edit" />Editar ficha</button>
          <button className="btn btn-ghost" onClick={() => setModal('acceso')}><Icon n="key" />Acceso</button>
          <button className="btn btn-primary" onClick={() => setModal('asignar')} disabled={p.estado === 'desactivado'}><Icon n="plus" />Asignar actividad</button>
        </div>
        <div className="kv">
          <div><span>Objetivo</span><b>{p.objetivo || '—'}</b></div>
          <div><span>Etapa actual</span><b>{p.etapa || '—'}</b></div>
          <div><span>Dispositivo</span><b>{p.dispositivo || '—'}</b></div>
          <div><span>En el programa desde</span><b>{new Date(p.creado).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })}</b></div>
        </div>
      </div>

      <div className="grid2">
        <div className="card">
          <h3>Progreso por habilidad</h3>
          <p className="small muted">Porcentaje de aciertos por semana (últimas 8 semanas)</p>
          {hayProg ? <GraficoLineas {...prog} /> : <p className="muted" style={{ padding: '30px 0' }}>El gráfico aparece cuando {p.nombre} responda actividades con resultado.</p>}
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 6 }}>Actividades asignadas</h3>
          {asig.length === 0 ? <p className="muted">Todavía no tiene actividades.</p> : (
            <div className="list">
              {asig.map((a) => {
                const r = ultimaPorAsig[a.id];
                const [txt, cls] = ESTADO_ASIG[a.estado];
                return (
                  <div key={a.id} className="row">
                    <div className="grow">
                      <div className="t">{a.actividades?.titulo}</div>
                      <div className="s">{a.actividades?.etapa || 'Sin etapa'} · asignada {fecha(a.creado)}{a.fecha_limite && ` · vence ${fecha(a.fecha_limite)}`}</div>
                    </div>
                    <span className={`chip ${cls}`}>{r?.resultado && a.estado === 'revisada' ? RESULTADOS[r.resultado] : txt}</span>
                    <button className="icon-btn" title="Quitar" aria-label="Quitar actividad" onClick={() => quitarAsig(a)}><Icon n="trash" /></button>
                  </div>
                );
              })}
            </div>
          )}
          <div style={{ marginTop: 16 }}>
            <h3 style={{ marginBottom: 8 }}>Notas privadas</h3>
            <textarea className="input" placeholder={`Solo vos ves estas notas. ${p.nombre} no tiene acceso.`} value={nota} onChange={(e) => setNota(e.target.value)} onBlur={guardarNota} aria-label="Notas privadas" />
            <p className="small muted" style={{ marginTop: 4 }}>{nota === notaGuardada ? 'Guardado' : 'Se guarda al salir del cuadro'}</p>
          </div>
        </div>
      </div>

      {modal === 'asignar' && <Asignar pacienteId={id} onClose={() => setModal(null)} onListo={cargar} />}
      {modal === 'editar' && <EditarFicha p={p} onClose={() => setModal(null)} onListo={cargar} />}
      {modal === 'acceso' && (
        <Modal titulo="Acceso a la plataforma" sub={`Usuario: ${p.usuario}`} onClose={() => setModal(null)}>
          <div className="list">
            <div className="row"><div className="grow"><div className="t">Nueva contraseña temporal</div><div className="s">Si {p.nombre} se olvidó la contraseña.</div></div><button className="btn btn-soft btn-sm" onClick={() => accion('clave')}>Generar</button></div>
            {p.estado === 'desactivado'
              ? <div className="row"><div className="grow"><div className="t">Volver a dar acceso</div><div className="s">Puede ingresar de nuevo con su usuario.</div></div><button className="btn btn-soft btn-sm" onClick={() => accion('activar')}>Activar</button></div>
              : <div className="row"><div className="grow"><div className="t">Quitar el acceso</div><div className="s">No puede ingresar; se conservan sus datos.</div></div><button className="btn btn-ghost btn-sm" onClick={() => accion('desactivar')}>Desactivar</button></div>}
            <div className="row"><div className="grow"><div className="t">Eliminar paciente</div><div className="s">Borra su usuario, respuestas y grabaciones. No se puede deshacer.</div></div><button className="btn btn-danger btn-sm" onClick={() => setModal('eliminar')}>Eliminar</button></div>
          </div>
        </Modal>
      )}
      {modal === 'eliminar' && (
        <Modal titulo={`¿Eliminar a ${nombreCompleto(p)}?`} sub="Se borran su usuario, sus respuestas y sus grabaciones para siempre." onClose={() => setModal(null)}>
          <div className="acciones"><button className="btn btn-ghost" onClick={() => setModal(null)}>Cancelar</button><button className="btn btn-danger" onClick={() => accion('eliminar')}>Sí, eliminar</button></div>
        </Modal>
      )}
      {modal === 'clave' && clave && (
        <Modal titulo="Nueva contraseña" onClose={() => { setModal(null); setClave(null); }}>
          <Credenciales nombre={p.nombre} usuario={p.usuario} clave={clave} onClose={() => { setModal(null); setClave(null); }} />
        </Modal>
      )}
    </>
  );
}

function EditarFicha({ p, onClose, onListo }) {
  const [f, setF] = useState({ nombre: p.nombre || '', apellido: p.apellido || '', dispositivo: p.dispositivo || '', etapa: p.etapa || '', objetivo: p.objetivo || '', estado: p.estado === 'desactivado' ? 'desactivado' : p.estado });
  const c = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function guardar(e) {
    e.preventDefault();
    const { estado, ...resto } = f;
    const { error } = await supabase.from('perfiles').update(p.estado === 'desactivado' ? resto : f).eq('id', p.id);
    if (error) return toast('No se pudo guardar', 'error');
    toast('Ficha actualizada'); onListo(); onClose();
  }
  return (
    <Modal titulo="Editar ficha" onClose={onClose}>
      <form onSubmit={guardar}>
        <div className="fila2">
          <div className="field"><label htmlFor="ef-n">Nombre</label><input id="ef-n" className="input" value={f.nombre} onChange={c('nombre')} required /></div>
          <div className="field"><label htmlFor="ef-a">Apellido</label><input id="ef-a" className="input" value={f.apellido} onChange={c('apellido')} required /></div>
        </div>
        <div className="fila2">
          <div className="field"><label htmlFor="ef-d">Dispositivo</label><select id="ef-d" className="input" value={f.dispositivo} onChange={c('dispositivo')}><option value="">—</option>{DISPOSITIVOS.map((x) => <option key={x}>{x}</option>)}</select></div>
          <div className="field"><label htmlFor="ef-e">Etapa actual</label><select id="ef-e" className="input" value={f.etapa} onChange={c('etapa')}><option value="">—</option>{ETAPAS.map((x) => <option key={x}>{x}</option>)}</select></div>
        </div>
        <div className="field"><label htmlFor="ef-o">Objetivo</label><input id="ef-o" className="input" value={f.objetivo} onChange={c('objetivo')} /></div>
        {p.estado !== 'desactivado' && (
          <div className="field"><label htmlFor="ef-s">Estado</label><select id="ef-s" className="input" value={f.estado} onChange={c('estado')}><option value="activo">Activo</option><option value="pausado">Pausado (sigue pudiendo ingresar)</option></select></div>
        )}
        <div className="acciones"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-primary">Guardar</button></div>
      </form>
    </Modal>
  );
}
