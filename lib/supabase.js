'use client';
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://falta-configurar.supabase.co',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'falta-configurar'
);

export const configurado = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

// Los pacientes ingresan con un nombre de usuario; internamente se guarda como correo.
export const DOMINIO_PACIENTES = 'pacientes.rehabilitacion.app';
export const usuarioACorreo = (u) => {
  const v = u.trim().toLowerCase();
  return v.includes('@') ? v : `${v}@${DOMINIO_PACIENTES}`;
};

// Llama a las rutas del servidor enviando la sesión de la administradora.
export async function api(ruta, cuerpo) {
  const { data } = await supabase.auth.getSession();
  const r = await fetch(ruta, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token || ''}` },
    body: JSON.stringify(cuerpo || {}),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'No se pudo completar la acción.');
  return j;
}

export async function urlFirmada(bucket, ruta) {
  if (!ruta) return null;
  const { data } = await supabase.storage.from(bucket).createSignedUrl(ruta, 60 * 60);
  return data?.signedUrl || null;
}
