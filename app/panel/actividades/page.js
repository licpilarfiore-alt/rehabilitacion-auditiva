'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Icon, Cargando, Vacio, TIPOS, ETAPAS, fecha } from '@/lib/ui';
import Asignar from './Asignar';

export default function Actividades() {
  const [lista, setLista] = useState(null);
  const [filtro, setFiltro] = useState('Todo');
  const [asignar, setAsignar] = useState(null);

  useEffect(() => {
    supabase.from('actividades').select('*, materiales(nombre, tipo), asignaciones(id, estado)').order('creado', { ascending: false }).then(({ data }) => setLista(data || []));
  }, []);
  const vis = (lista || []).filter((a) => filtro === 'Todo' || a.etapa === filtro);

  return (
    <>
      <div className="head">
        <div><h1>Actividades</h1><p className="muted">Armalas una vez y asignalas a todos los pacientes que las necesiten</p></div>
        <Link className="btn btn-primary" href="/panel/actividades/editar"><Icon n="plus" />Nueva actividad</Link>
      </div>
      {!lista ? <Cargando /> : lista.length === 0 ? (
        <div className="card"><Vacio icono="act" titulo="Todavía no hay actividades" texto="Creá tu primera actividad: elegí el material, escribí la consigna y el tipo de respuesta.">
          <Link className="btn btn-primary" href="/panel/actividades/editar"><Icon n="plus" />Crear actividad</Link>
        </Vacio></div>
      ) : (
        <>
          <div className="toolbar"><div className="chips">{['Todo', ...ETAPAS].map((t) => <button key={t} className={`chip ${filtro === t ? 'sel' : ''}`} onClick={() => setFiltro(t)}>{t}</button>)}</div></div>
          <div className="card scroll" style={{ padding: '8px 12px' }}>
            <table>
              <thead><tr><th>Actividad</th><th>Etapa</th><th>Respuesta</th><th>Material</th><th>Asignada</th><th></th></tr></thead>
              <tbody>
                {vis.map((a) => (
                  <tr key={a.id}>
                    <td><Link href={`/panel/actividades/editar?id=${a.id}`} style={{ fontWeight: 500, color: 'inherit' }}>{a.titulo}</Link><div className="small muted">Creada {fecha(a.creado)}</div></td>
                    <td>{a.etapa ? <span className="chip">{a.etapa}</span> : '—'}</td>
                    <td className="small">{TIPOS[a.tipo]?.nombre}</td>
                    <td className="small">{a.materiales ? a.materiales.nombre : <span className="muted">Sin material</span>}</td>
                    <td className="small">{a.asignaciones.length ? `${a.asignaciones.length} ${a.asignaciones.length === 1 ? 'vez' : 'veces'}` : <span className="muted">Nunca</span>}</td>
                    <td style={{ whiteSpace: 'nowrap' }}><button className="btn btn-soft btn-sm" onClick={() => setAsignar(a.id)}>Asignar</button></td>
                  </tr>
                ))}
                {vis.length === 0 && <tr><td colSpan={6} className="muted">No hay actividades en esta etapa.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
      {asignar && <Asignar actividadId={asignar} onClose={() => setAsignar(null)} onListo={() => supabase.from('actividades').select('*, materiales(nombre, tipo), asignaciones(id, estado)').order('creado', { ascending: false }).then(({ data }) => setLista(data || []))} />}
    </>
  );
}
