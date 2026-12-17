'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Icon, Cargando, Vacio, iniciales, nombreCompleto, hace, diasDesde } from '@/lib/ui';
import NuevoPaciente from './NuevoPaciente';

const ESTADOS = { activo: ['Activo', 'good'], pausado: ['Pausado', 'warn'], desactivado: ['Sin acceso', 'gris'] };

function Pacientes() {
  const router = useRouter();
  const params = useSearchParams();
  const [lista, setLista] = useState(null);
  const [buscar, setBuscar] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const [nuevo, setNuevo] = useState(params.get('nuevo') === '1');

  async function cargar() {
    const [pac, asig, resp] = await Promise.all([
      supabase.from('perfiles').select('*').eq('rol', 'paciente').order('apellido'),
      supabase.from('asignaciones').select('paciente_id, estado, creado'),
      supabase.from('respuestas').select('paciente_id, creado').order('creado', { ascending: false }),
    ]);
    const ultima = {}, tot = {}, hechas = {};
    for (const r of resp.data || []) ultima[r.paciente_id] ||= r.creado;
    for (const a of asig.data || []) {
      if (diasDesde(a.creado) > 14) continue;
      tot[a.paciente_id] = (tot[a.paciente_id] || 0) + 1;
      if (a.estado !== 'pendiente') hechas[a.paciente_id] = (hechas[a.paciente_id] || 0) + 1;
    }
    setLista((pac.data || []).map((p) => ({ ...p, ultima: ultima[p.id], cumpl: tot[p.id] ? Math.round(((hechas[p.id] || 0) / tot[p.id]) * 100) : null })));
  }
  useEffect(() => { cargar(); }, []);

  const q = buscar.trim().toLowerCase();
  const vis = (lista || []).filter((p) => (filtro === 'todos' || p.estado === filtro) && (!q || `${nombreCompleto(p)} ${p.usuario}`.toLowerCase().includes(q)));

  return (
    <>
      <div className="head">
        <div><h1>Pacientes</h1><p className="muted">{lista ? `${lista.length} pacientes` : ''} · creás cada usuario desde acá</p></div>
        <button className="btn btn-primary" onClick={() => setNuevo(true)}><Icon n="plus" />Nuevo paciente</button>
      </div>
      {!lista ? <Cargando /> : lista.length === 0 ? (
        <div className="card"><Vacio icono="users" titulo="Todavía no hay pacientes" texto="Creá el usuario de cada paciente. Vas a recibir una contraseña temporal para enviarle.">
          <button className="btn btn-primary" onClick={() => setNuevo(true)}><Icon n="plus" />Crear el primer paciente</button>
        </Vacio></div>
      ) : (
        <>
          <div className="toolbar">
            <div className="search"><Icon n="search" /><input className="input" placeholder="Buscar paciente" value={buscar} onChange={(e) => setBuscar(e.target.value)} aria-label="Buscar paciente" /></div>
            <div className="chips">
              {[['todos', 'Todos'], ['activo', 'Activos'], ['pausado', 'Pausados'], ['desactivado', 'Sin acceso']].map(([k, t]) => (
                <button key={k} className={`chip ${filtro === k ? 'sel' : ''}`} onClick={() => setFiltro(k)}>{t}</button>
              ))}
            </div>
          </div>
          <div className="card scroll" style={{ padding: '8px 12px' }}>
            <table>
              <thead><tr><th>Paciente</th><th>Dispositivo</th><th>Etapa</th><th>Respondidas (14 días)</th><th>Última respuesta</th><th>Estado</th></tr></thead>
              <tbody>
                {vis.map((p) => (
                  <tr key={p.id} className="clickable" onClick={() => router.push(`/panel/pacientes/${p.id}`)}>
                    <td><div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><div className="avatar">{iniciales(p)}</div><div><Link href={`/panel/pacientes/${p.id}`} style={{ fontWeight: 500, color: 'inherit', textDecoration: 'none' }}>{nombreCompleto(p)}</Link><div className="small muted">{p.usuario}</div></div></div></td>
                    <td className="small">{p.dispositivo || '—'}</td>
                    <td>{p.etapa ? <span className="chip">{p.etapa}</span> : '—'}</td>
                    <td>{p.cumpl == null ? <span className="small muted">Sin actividades</span> : <><span className="meter"><i style={{ width: `${p.cumpl}%`, background: p.cumpl < 50 ? '#D3B4DD' : '#3D97B7' }} /></span><span className="small">{p.cumpl}%</span></>}</td>
                    <td className="small" style={diasDesde(p.ultima) > 7 && p.ultima ? { color: '#87590c', fontWeight: 500 } : undefined}>{p.ultima ? hace(p.ultima) : 'Todavía ninguna'}</td>
                    <td><span className={`chip ${ESTADOS[p.estado]?.[1]}`}>{ESTADOS[p.estado]?.[0]}</span></td>
                  </tr>
                ))}
                {vis.length === 0 && <tr><td colSpan={6} className="muted">Ningún paciente coincide con la búsqueda.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
      {nuevo && <NuevoPaciente onClose={() => { setNuevo(false); router.replace('/panel/pacientes'); }} onCreado={cargar} />}
    </>
  );
}

export default function Pagina() {
  return <Suspense fallback={<Cargando />}><Pacientes /></Suspense>;
}
