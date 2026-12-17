'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useSesion } from '@/lib/sesion';
import Ejercicio from '@/lib/Ejercicio';
import { Icon, Cargando, Vacio } from '@/lib/ui';

export default function Actividad() {
  const { id } = useParams();
  const router = useRouter();
  const s = useSesion();
  const [asig, setAsig] = useState(null);

  useEffect(() => {
    supabase.from('asignaciones').select('*, actividades(*, materiales(*))').eq('id', id).maybeSingle().then(({ data }) => setAsig(data || false));
  }, [id]);

  async function responder({ respuesta, audio }) {
    let audio_ruta = null;
    if (audio) {
      const ext = (audio.type.split('/')[1] || 'webm').split(';')[0];
      audio_ruta = `${s.usuario.id}/${id}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('respuestas').upload(audio_ruta, audio, { contentType: audio.type });
      if (error) throw new Error('No se pudo subir la grabación. Probá de nuevo.');
    }
    const { data, error } = await supabase.from('respuestas').insert({ asignacion_id: id, paciente_id: s.usuario.id, respuesta, audio_ruta }).select().single();
    if (error) throw new Error('No se pudo enviar la respuesta. Probá de nuevo.');
    return data;
  }

  if (asig === null) return <Cargando />;
  if (!asig) return <Vacio titulo="No encontramos esta actividad"><Link className="btn btn-soft" href="/paciente">Volver</Link></Vacio>;
  const act = asig.actividades;
  return (
    <>
      <Link className="back" href="/paciente"><Icon n="back" />Mis actividades</Link>
      {asig.estado !== 'pendiente' ? (
        <div className="card"><Vacio icono="check" titulo="Ya respondiste esta actividad" texto="Podés ver el resultado y los mensajes de Pilar en Mi progreso."><Link className="btn btn-primary" href="/paciente/progreso">Ir a Mi progreso</Link></Vacio></div>
      ) : (
        <Ejercicio actividad={act} material={act.materiales} onResponder={responder} onTerminar={() => router.push('/paciente')} />
      )}
    </>
  );
}
