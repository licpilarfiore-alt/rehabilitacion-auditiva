'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useSesion } from '@/lib/sesion';
import { toast } from '@/lib/ui';

export default function CambiarClave() {
  const s = useSesion();
  const router = useRouter();
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function guardar(e) {
    e.preventDefault();
    setError('');
    if (a.length < 8) return setError('La contraseña tiene que tener al menos 8 letras o números.');
    if (a !== b) return setError('Las dos contraseñas no coinciden.');
    setEnviando(true);
    const { error } = await supabase.auth.updateUser({ password: a });
    if (!error) await supabase.rpc('marcar_clave_cambiada');
    setEnviando(false);
    if (error) return setError('No se pudo cambiar. Probá con otra contraseña.');
    toast('¡Listo! Ya tenés tu contraseña');
    await s.recargar();
    router.replace('/paciente');
    setTimeout(() => location.reload(), 300);
  }

  return (
    <form className="card" style={{ maxWidth: 480, margin: '0 auto' }} onSubmit={guardar}>
      <h1 style={{ fontSize: 30 }}>¡Bienvenido/a{s.perfil?.nombre ? `, ${s.perfil.nombre}` : ''}!</h1>
      <p className="muted" style={{ margin: '6px 0 20px' }}>Antes de empezar, elegí una contraseña que puedas recordar. La vas a usar cada vez que ingreses.</p>
      {error && <div className="error" role="alert">{error}</div>}
      <div className="field"><label htmlFor="c1">Nueva contraseña</label><input id="c1" className="input" type="password" autoComplete="new-password" value={a} onChange={(e) => setA(e.target.value)} /></div>
      <div className="field"><label htmlFor="c2">Repetila</label><input id="c2" className="input" type="password" autoComplete="new-password" value={b} onChange={(e) => setB(e.target.value)} /></div>
      <button className="btn btn-primary" style={{ width: '100%', fontSize: 18 }} disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar y empezar'}</button>
    </form>
  );
}
