'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useSesion } from '@/lib/sesion';
import { Icon, Cargando, iniciales, nombreCompleto } from '@/lib/ui';

const NAV = [
  ['/panel', 'home', 'Inicio'],
  ['/panel/pacientes', 'users', 'Pacientes'],
  ['/panel/biblioteca', 'lib', 'Biblioteca'],
  ['/panel/actividades', 'act', 'Actividades'],
  ['/panel/revision', 'rev', 'Revisión'],
];

export default function PanelLayout({ children }) {
  const s = useSesion();
  const router = useRouter();
  const ruta = usePathname();
  const [porRevisar, setPorRevisar] = useState(0);

  useEffect(() => {
    if (s.estado === 'fuera') router.replace('/ingresar');
    if (s.estado === 'dentro' && s.perfil?.rol !== 'admin') router.replace('/paciente');
  }, [s.estado]);

  useEffect(() => {
    if (s.perfil?.rol !== 'admin') return;
    const contar = () => supabase.from('respuestas').select('id', { count: 'exact', head: true }).eq('revisada', false).then(({ count }) => setPorRevisar(count || 0));
    contar();
    addEventListener('revision-cambio', contar);
    return () => removeEventListener('revision-cambio', contar);
  }, [s.perfil?.rol, ruta]);

  if (s.estado !== 'dentro' || s.perfil?.rol !== 'admin') return <Cargando />;
  const activo = (href) => (href === '/panel' ? ruta === '/panel' : ruta.startsWith(href));

  return (
    <div className="pro">
      <aside className="side">
        <Link className="brand" href="/panel"><img src="/logo.svg" alt="Pilar Fiore, fonoaudióloga" /></Link>
        {NAV.map(([href, ic, txt]) => (
          <Link key={href} href={href} className={`nav ${activo(href) ? 'on' : ''}`}>
            <Icon n={ic} />{txt}
            {href === '/panel/revision' && porRevisar > 0 && <span className="badge">{porRevisar}</span>}
          </Link>
        ))}
        <div className="foot">
          <div className="avatar blue">{iniciales(s.perfil)}</div>
          <div className="grow" style={{ flex: 1 }}>
            <div style={{ fontWeight: 500, fontSize: 14 }}>{nombreCompleto(s.perfil)}</div>
            <div className="muted" style={{ fontSize: 12 }}>Administradora</div>
          </div>
          <button className="icon-btn" title="Salir" aria-label="Salir" onClick={() => supabase.auth.signOut()}><Icon n="logout" /></button>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
