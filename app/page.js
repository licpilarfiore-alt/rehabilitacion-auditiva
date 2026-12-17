'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSesion } from '@/lib/sesion';
import { Cargando } from '@/lib/ui';

// Envía a cada persona a su lugar según su rol.
export default function Inicio() {
  const s = useSesion();
  const router = useRouter();
  useEffect(() => {
    if (s.estado === 'fuera') router.replace('/ingresar');
    if (s.estado === 'dentro') router.replace(s.perfil?.rol === 'admin' ? '/panel' : '/paciente');
  }, [s.estado]);
  return <Cargando />;
}
