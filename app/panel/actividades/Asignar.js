'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Modal, toast, nombreCompleto, TIPOS } from '@/lib/ui';

// Asigna una o varias actividades a uno o varios pacientes.
export default function Asignar({ actividadId, pacienteId, onClose, onListo }) {
  const [acts, setActs] = useState(null);
  const [pacs, setPacs] = useState(null);
  const [selA, setSelA] = useState(actividadId ? [actividadId] : []);
  const [selP, setSelP] = useState(pacienteId ? [pacienteId] : []);
  const [limite, setLimite] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    supabase.from('actividades').select('id, titulo, etapa, tipo').order('creado', { ascending: false }).then(({ data }) => setActs(data || []));
    supabase.from('perfiles').select('id, nombre, apellido, estado').eq('rol', 'paciente').neq('estado', 'desactivado').order('apellido').then(({ data }) => setPacs(data || []));
  }, []);

  const alternar = (arr, set, id) => set(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

  async function guardar() {
    setGuardando(true);
    const filas = selA.flatMap((a) => selP.map((p) => ({ actividad_id: a, paciente_id: p, fecha_limite: limite || null })));
    const { error } = await supabase.from('asignaciones').insert(filas);
    setGuardando(false);
    if (error) return toast('No se pudo asignar: ' + error.message, 'error');
    toast(filas.length === 1 ? 'Actividad asignada' : `${filas.length} asignaciones creadas`);
    onListo?.();
    onClose();
  }

  return (
    <Modal titulo="Asignar actividad" sub="El paciente la va a ver en su lista de inmediato" onClose={onClose} ancho={620}>
      {!actividadId && (
        <div className="field">
          <span className="lbl">Actividades</span>
          {acts === null ? <p className="muted small">Cargando…</p> : acts.length === 0 ? <p className="muted small">Todavía no creaste actividades.</p> : (
            <div className="chips">{acts.map((a) => (
              <button key={a.id} type="button" className={`chip ${selA.includes(a.id) ? 'sel' : ''}`} onClick={() => alternar(selA, setSelA, a.id)} title={TIPOS[a.tipo]?.nombre}>{a.titulo}</button>
            ))}</div>
          )}
        </div>
      )}
      {!pacienteId && (
        <div className="field">
          <span className="lbl">Pacientes</span>
          {pacs === null ? <p className="muted small">Cargando…</p> : pacs.length === 0 ? <p className="muted small">Todavía no creaste pacientes.</p> : (
            <>
              <div className="chips">{pacs.map((p) => (
                <button key={p.id} type="button" className={`chip ${selP.includes(p.id) ? 'sel' : ''}`} onClick={() => alternar(selP, setSelP, p.id)}>{nombreCompleto(p)}</button>
              ))}</div>
              <button type="button" className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start', marginTop: 6 }} onClick={() => setSelP(selP.length === pacs.length ? [] : pacs.map((p) => p.id))}>
                {selP.length === pacs.length ? 'Quitar todos' : 'Elegir todos'}
              </button>
            </>
          )}
        </div>
      )}
      <div className="field" style={{ maxWidth: 260 }}>
        <label htmlFor="as-lim">Fecha límite (opcional)</label>
        <input id="as-lim" type="date" className="input" value={limite} onChange={(e) => setLimite(e.target.value)} />
      </div>
      <div className="acciones">
        <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" disabled={!selA.length || !selP.length || guardando} onClick={guardar}>{guardando ? 'Asignando…' : 'Asignar'}</button>
      </div>
    </Modal>
  );
}
