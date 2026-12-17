'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, configurado, usuarioACorreo } from '@/lib/supabase';
import { useSesion } from '@/lib/sesion';

export default function Ingresar() {
  const router = useRouter();
  const s = useSesion();
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (s.estado === 'dentro') router.replace(s.perfil?.rol === 'admin' ? '/panel' : '/paciente');
  }, [s.estado]);

  async function entrar(e) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    const { error } = await supabase.auth.signInWithPassword({ email: usuarioACorreo(usuario), password: clave });
    setEnviando(false);
    if (error) setError(error.message.includes('banned') ? 'Tu acceso está pausado. Escribile a Pilar.' : 'Usuario o contraseña incorrectos.');
  }

  return (
    <div className="login">
      <form className="card" onSubmit={entrar}>
        <img src="/logo.svg" alt="Pilar Fiore, fonoaudióloga" />
        <p className="muted" style={{ marginBottom: 22 }}>Programa Integral de Rehabilitación Auditiva</p>
        {!configurado && <div className="error">Falta conectar la base de datos (ver README).</div>}
        {error && <div className="error" role="alert">{error}</div>}
        <div className="field">
          <label htmlFor="usuario">Usuario</label>
          <input id="usuario" className="input" autoComplete="username" autoCapitalize="none" value={usuario} onChange={(e) => setUsuario(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="clave">Contraseña</label>
          <input id="clave" className="input" type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} required />
        </div>
        <button className="btn btn-primary" style={{ width: '100%', fontSize: 18, padding: 15 }} disabled={enviando}>
          {enviando ? 'Ingresando…' : 'Ingresar'}
        </button>
        <p className="small muted" style={{ marginTop: 16 }}>¿Olvidaste tu contraseña? Escribile a Pilar y te ayuda.</p>
      </form>
    </div>
  );
}
