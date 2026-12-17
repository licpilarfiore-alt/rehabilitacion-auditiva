import { NextResponse } from 'next/server';
import { exigirAdmin, claveTemporal } from '@/lib/servidor';

const DOMINIO = 'pacientes.rehabilitacion.app';
const limpiar = (s) => (s || '').toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

// Crea el usuario de un paciente nuevo y devuelve su usuario y contraseña temporal.
export async function POST(req) {
  try {
    const sb = await exigirAdmin(req);
    const b = await req.json();
    const nombre = (b.nombre || '').trim();
    const apellido = (b.apellido || '').trim();
    if (!nombre || !apellido) return NextResponse.json({ error: 'Completá nombre y apellido.' }, { status: 400 });

    let base = limpiar(b.usuario) || limpiar(nombre[0] + apellido);
    let usuario = base, n = 1;
    while (true) {
      const { data } = await sb.from('perfiles').select('id').eq('usuario', usuario).maybeSingle();
      if (!data) break;
      usuario = `${base}${++n}`;
    }
    const clave = claveTemporal();
    const { data: creado, error } = await sb.auth.admin.createUser({
      email: `${usuario}@${DOMINIO}`,
      password: clave,
      email_confirm: true,
      user_metadata: { nombre, apellido, usuario, debe_cambiar_clave: true },
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await sb.from('perfiles').update({
      rol: 'paciente',
      dispositivo: b.dispositivo || null,
      etapa: b.etapa || null,
      objetivo: b.objetivo || null,
    }).eq('id', creado.user.id);

    return NextResponse.json({ id: creado.user.id, usuario, clave });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: e.status || 500 });
  }
}
