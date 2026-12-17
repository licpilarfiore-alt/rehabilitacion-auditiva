import { createClient } from '@supabase/supabase-js';

export function clienteServicio() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Verifica que quien llama sea la administradora. Devuelve el cliente de servicio o lanza un error.
export async function exigirAdmin(req) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) throw Object.assign(new Error('Falta configurar SUPABASE_SERVICE_ROLE_KEY.'), { status: 500 });
  const token = (req.headers.get('authorization') || '').replace('Bearer ', '');
  const sb = clienteServicio();
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data?.user) throw Object.assign(new Error('Sesión no válida.'), { status: 401 });
  const { data: perfil } = await sb.from('perfiles').select('rol').eq('id', data.user.id).single();
  if (perfil?.rol !== 'admin') throw Object.assign(new Error('Solo la administradora puede hacer esto.'), { status: 403 });
  return sb;
}

export function claveTemporal() {
  const palabras = ['Escucha', 'Sonido', 'Voz', 'Oido', 'Charla', 'Musica', 'Palabra', 'Ritmo'];
  const p = palabras[Math.floor(Math.random() * palabras.length)];
  return `${p}-${Math.floor(1000 + Math.random() * 9000)}`;
}
