import { NextResponse } from 'next/server';
import { exigirAdmin, claveTemporal } from '@/lib/servidor';

// Acciones sobre un paciente: nueva contraseña, desactivar o reactivar el acceso, eliminar.
export async function POST(req) {
  try {
    const sb = await exigirAdmin(req);
    const { id, accion } = await req.json();
    const { data: perfil } = await sb.from('perfiles').select('rol').eq('id', id).single();
    if (!perfil || perfil.rol !== 'paciente') return NextResponse.json({ error: 'Paciente no encontrado.' }, { status: 404 });

    if (accion === 'clave') {
      const clave = claveTemporal();
      const { error } = await sb.auth.admin.updateUserById(id, { password: clave });
      if (error) throw error;
      await sb.from('perfiles').update({ debe_cambiar_clave: true }).eq('id', id);
      return NextResponse.json({ clave });
    }
    if (accion === 'desactivar' || accion === 'activar') {
      const { error } = await sb.auth.admin.updateUserById(id, { ban_duration: accion === 'desactivar' ? '876000h' : 'none' });
      if (error) throw error;
      await sb.from('perfiles').update({ estado: accion === 'desactivar' ? 'desactivado' : 'activo' }).eq('id', id);
      return NextResponse.json({ ok: true });
    }
    if (accion === 'eliminar') {
      const { data: archivos } = await sb.storage.from('respuestas').list(id, { limit: 1000 });
      if (archivos?.length) await sb.storage.from('respuestas').remove(archivos.map((a) => `${id}/${a.name}`));
      const { error } = await sb.auth.admin.deleteUser(id);
      if (error) throw error;
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: 'Acción desconocida.' }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: e.status || 500 });
  }
}
