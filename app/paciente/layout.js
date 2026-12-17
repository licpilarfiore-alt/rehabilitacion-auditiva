'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useSesion } from '@/lib/sesion';
import { Icon, Cargando } from '@/lib/ui';

export default function PacienteLayout({ children }) {
  const s = useSesion();
  const router = useRouter();
  const ruta = usePathname();
  const [escala, setEscala] = useState(1);

  useEffect(() => { try { setEscala(Number(localStorage.getItem('escala')) || 1); } catch {} }, []);
  const cambiarEscala = (d) => { const v = Math.min(1.5, Math.max(0.9, Math.round((escala + d) * 10) / 10)); setEscala(v); try { localStorage.setItem('escala', v); } catch {} };

  useEffect(() => {
    if (s.estado === 'fuera') router.replace('/ingresar');
    if (s.estado === 'dentro' && s.perfil?.rol === 'admin') router.replace('/panel');
    if (s.estado === 'dentro' && s.perfil?.debe_cambiar_clave && ruta !== '/paciente/cambiar-clave') router.replace('/paciente/cambiar-clave');
  }, [s.estado, s.perfil, ruta]);

  if (s.estado !== 'dentro' || s.perfil?.rol !== 'paciente') return <Cargando />;

  return (
    <div style={{ '--escala': escala, minHeight: '100vh' }}>
      <div className="pbar">
        <div className="in">
          <img src="/icono.svg" alt="" />
          <div><div className="t">Rehabilitación Auditiva</div><div className="s">Programa integral · Lic. Pilar Fiore</div></div>
          <div className="textsize" role="group" aria-label="Tamaño de letra">
            <span className="small muted">Letra</span>
            <button onClick={() => cambiarEscala(-0.1)} aria-label="Letra más chica">A−</button>
            <button onClick={() => cambiarEscala(0.1)} aria-label="Letra más grande">A+</button>
          </div>
          <button className="icon-btn" title="Salir" aria-label="Salir" onClick={() => supabase.auth.signOut()}><Icon n="logout" /></button>
        </div>
        {!s.perfil.debe_cambiar_clave && (
          <nav className="ptabs">
            <Link href="/paciente" className={ruta === '/paciente' || ruta.startsWith('/paciente/actividad') ? 'on' : ''}>Mis actividades</Link>
            <Link href="/paciente/progreso" className={ruta === '/paciente/progreso' ? 'on' : ''}>Mi progreso</Link>
          </nav>
        )}
      </div>
      <main className="pmain">{children}</main>
    </div>
  );
}
