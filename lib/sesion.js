'use client';
import { useEffect, useState } from 'react';
import { supabase } from './supabase';

// Devuelve { estado: 'cargando' | 'fuera' | 'dentro', usuario, perfil, recargar }
export function useSesion() {
  const [s, setS] = useState({ estado: 'cargando', usuario: null, perfil: null });
  async function cargar(session) {
    if (!session?.user) return setS({ estado: 'fuera', usuario: null, perfil: null });
    const { data: perfil } = await supabase.from('perfiles').select('*').eq('id', session.user.id).maybeSingle();
    setS({ estado: 'dentro', usuario: session.user, perfil });
  }
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => cargar(data.session));
    const { data } = supabase.auth.onAuthStateChange((ev, session) => {
      if (ev === 'SIGNED_OUT' || ev === 'SIGNED_IN') cargar(session);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return { ...s, recargar: async () => cargar((await supabase.auth.getSession()).data.session) };
}
