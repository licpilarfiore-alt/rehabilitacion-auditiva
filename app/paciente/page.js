'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useSesion } from '@/lib/sesion';
import { Icon, Cargando, Vacio, Anillo, fecha, diasDesde, TIPOS, RESULTADOS } from '@/lib/ui';

const ICONO = { opciones: 'ear', igual_distinto: 'ear', texto: 'edit', audio: 'mic', hecho: 'check' };

export default function MisActividades() {
  const s = useSesion();
  const [lista, setLista] = useState(null);

  useEffect(() => {
    supabase.from('asignaciones').select('*, actividades(titulo, etapa, tipo), respuestas(resultado, creado, devolucion)').order('creado', { ascending: false })
      .then(({ data }) => setLista(data || []));
  }, []);

  if (!lista) return <Cargando />;
  const pendientes = lista.filter((a) => a.estado === 'pendiente').sort((x, y) => (x.fecha_limite || '9999').localeCompare(y.fecha_limite || '9999'));
  const hechas = lista.filter((a) => a.estado !== 'pendiente');
  const semana = lista.filter((a) => diasDesde(a.creado) <= 7);
  const semanaHechas = semana.filter((a) => a.estado !== 'pendiente').length;

  return (
    <>
      <div className="hello">
        {semana.length > 0 && <Anillo hechas={semanaHechas} total={semana.length} />}
        <div>
          <h1>¡Hola, {s.perfil?.nombre}!</h1>
          <p className="muted">{pendientes.length === 0 ? 'No tenés actividades pendientes.' : pendientes.length === 1 ? 'Tenés 1 actividad para hacer.' : `Tenés ${pendientes.length} actividades para hacer.`}</p>
        </div>
      </div>
      {lista.length === 0 ? (
        <div className="card"><Vacio titulo="Todavía no tenés actividades" texto="Cuando Pilar te asigne actividades, van a aparecer acá." /></div>
      ) : (
        <>
          {pendientes.length > 0 && <div className="sec-t">Para hacer</div>}
          {pendientes.map((a) => {
            const repetir = a.respuestas?.some((r) => r.resultado === 'repetir');
            return (
              <div key={a.id} className="task">
                <div className="ic"><Icon n={ICONO[a.actividades?.tipo] || 'ear'} /></div>
                <div style={{ flex: 1, minWidth: 180 }}>
                  <div className="t">{a.actividades?.titulo}</div>
                  <div className="s">{repetir ? 'Pilar te pidió repetirla' : TIPOS[a.actividades?.tipo]?.nombre}{a.fecha_limite && ` · hasta el ${fecha(a.fecha_limite)}`}</div>
                </div>
                <Link className="btn btn-primary" href={`/paciente/actividad/${a.id}`}>Empezar</Link>
              </div>
            );
          })}
          {hechas.length > 0 && <div className="sec-t">Completadas</div>}
          {hechas.map((a) => {
            const ult = [...(a.respuestas || [])].sort((x, y) => y.creado.localeCompare(x.creado))[0];
            return (
              <div key={a.id} className="task done">
                <div className="ic"><Icon n="check" /></div>
                <div style={{ flex: 1 }}>
                  <div className="t">{a.actividades?.titulo}</div>
                  <div className="s">{a.estado === 'respondida' ? 'Enviada · Pilar la va a revisar' : RESULTADOS[ult?.resultado] || 'Revisada'}{ult?.devolucion ? ' · tiene un mensaje de Pilar' : ''}</div>
                </div>
              </div>
            );
          })}
        </>
      )}
    </>
  );
}
