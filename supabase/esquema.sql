-- =====================================================================
-- Programa Integral de Rehabilitación Auditiva · Esquema de base de datos
-- Pegá todo este archivo en Supabase → SQL Editor → New query → Run.
-- Se puede ejecutar una sola vez en un proyecto nuevo.
-- =====================================================================

-- ---------- Tablas ----------

create table public.perfiles (
  id uuid primary key references auth.users on delete cascade,
  rol text not null default 'paciente' check (rol in ('admin', 'paciente')),
  nombre text,
  apellido text,
  usuario text unique,
  dispositivo text,
  etapa text,
  objetivo text,
  estado text not null default 'activo' check (estado in ('activo', 'pausado', 'desactivado')),
  debe_cambiar_clave boolean not null default false,
  creado timestamptz not null default now()
);

create table public.notas (
  paciente_id uuid primary key references public.perfiles on delete cascade,
  texto text not null default '',
  actualizado timestamptz not null default now()
);

create table public.materiales (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  tipo text not null check (tipo in ('video', 'audio', 'imagen', 'pdf', 'enlace')),
  etapa text,
  ruta text,          -- archivo en el bucket "material"
  url text,           -- solo para tipo "enlace"
  tamano bigint,
  creado timestamptz not null default now()
);

create table public.actividades (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  etapa text,
  consigna text,
  tipo text not null check (tipo in ('opciones', 'igual_distinto', 'texto', 'audio', 'hecho')),
  opciones jsonb not null default '[]'::jsonb,
  correcta int,
  material_id uuid references public.materiales on delete set null,
  creado timestamptz not null default now()
);

create table public.asignaciones (
  id uuid primary key default gen_random_uuid(),
  actividad_id uuid not null references public.actividades on delete cascade,
  paciente_id uuid not null references public.perfiles on delete cascade,
  fecha_limite date,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'respondida', 'revisada')),
  creado timestamptz not null default now()
);

create table public.respuestas (
  id uuid primary key default gen_random_uuid(),
  asignacion_id uuid not null references public.asignaciones on delete cascade,
  paciente_id uuid not null default auth.uid() references public.perfiles on delete cascade,
  respuesta jsonb not null default '{}'::jsonb,
  audio_ruta text,
  es_correcta boolean,
  resultado text check (resultado in ('correcta', 'parcial', 'repetir', 'incorrecta', 'hecha')),
  puntaje int check (puntaje between 0 and 100),
  devolucion text,
  revisada boolean not null default false,
  creado timestamptz not null default now(),
  revisada_en timestamptz
);

create index on public.asignaciones (paciente_id);
create index on public.respuestas (paciente_id);
create index on public.respuestas (revisada);

-- ---------- Funciones ----------

create or replace function public.es_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and rol = 'admin');
$$;

-- Crea el perfil de cada usuario nuevo. El PRIMER usuario del proyecto queda como administradora.
create or replace function public.nuevo_usuario()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, rol, nombre, apellido, usuario, debe_cambiar_clave)
  values (
    new.id,
    case when exists (select 1 from public.perfiles where rol = 'admin') then 'paciente' else 'admin' end,
    new.raw_user_meta_data ->> 'nombre',
    new.raw_user_meta_data ->> 'apellido',
    new.raw_user_meta_data ->> 'usuario',
    coalesce((new.raw_user_meta_data ->> 'debe_cambiar_clave')::boolean, false)
  );
  return new;
end;
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.nuevo_usuario();

-- El paciente marca que ya cambió su contraseña (sin poder tocar otros datos de su perfil).
create or replace function public.marcar_clave_cambiada()
returns void language sql security definer set search_path = public as $$
  update public.perfiles set debe_cambiar_clave = false where id = auth.uid();
$$;

-- Corrige solas las actividades de elección múltiple, igual/distinto y "hecho".
create or replace function public.corregir_respuesta()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  act public.actividades;
begin
  select a.* into act
  from public.asignaciones s join public.actividades a on a.id = s.actividad_id
  where s.id = new.asignacion_id;

  if act.tipo in ('opciones', 'igual_distinto') then
    new.es_correcta := (new.respuesta ->> 'opcion')::int = act.correcta;
    new.puntaje := case when new.es_correcta then 100 else 0 end;
    new.resultado := case when new.es_correcta then 'correcta' else 'incorrecta' end;
    new.revisada := true;
    new.revisada_en := now();
  elsif act.tipo = 'hecho' then
    new.resultado := 'hecha';
    new.revisada := true;
    new.revisada_en := now();
  else
    new.revisada := false;
    new.es_correcta := null;
    new.puntaje := null;
    new.resultado := null;
    new.devolucion := null;
  end if;

  update public.asignaciones
     set estado = case when new.revisada then 'revisada' else 'respondida' end
   where id = new.asignacion_id;

  return new;
end;
$$;

create trigger al_responder
  before insert on public.respuestas
  for each row execute function public.corregir_respuesta();

-- ---------- Seguridad: cada paciente ve solo lo suyo ----------

alter table public.perfiles enable row level security;
alter table public.notas enable row level security;
alter table public.materiales enable row level security;
alter table public.actividades enable row level security;
alter table public.asignaciones enable row level security;
alter table public.respuestas enable row level security;

create policy "perfiles: leer" on public.perfiles for select
  using (public.es_admin() or id = auth.uid());
create policy "perfiles: admin escribe" on public.perfiles for all
  using (public.es_admin()) with check (public.es_admin());

create policy "notas: solo admin" on public.notas for all
  using (public.es_admin()) with check (public.es_admin());

create policy "asignaciones: leer" on public.asignaciones for select
  using (public.es_admin() or paciente_id = auth.uid());
create policy "asignaciones: admin escribe" on public.asignaciones for all
  using (public.es_admin()) with check (public.es_admin());

create policy "actividades: leer" on public.actividades for select
  using (
    public.es_admin() or exists (
      select 1 from public.asignaciones s
      where s.actividad_id = actividades.id and s.paciente_id = auth.uid()
    )
  );
create policy "actividades: admin escribe" on public.actividades for all
  using (public.es_admin()) with check (public.es_admin());

create policy "materiales: leer" on public.materiales for select
  using (
    public.es_admin() or exists (
      select 1 from public.actividades a
      join public.asignaciones s on s.actividad_id = a.id
      where a.material_id = materiales.id and s.paciente_id = auth.uid()
    )
  );
create policy "materiales: admin escribe" on public.materiales for all
  using (public.es_admin()) with check (public.es_admin());

create policy "respuestas: leer" on public.respuestas for select
  using (public.es_admin() or paciente_id = auth.uid());
create policy "respuestas: paciente responde lo suyo" on public.respuestas for insert
  with check (
    paciente_id = auth.uid() and exists (
      select 1 from public.asignaciones s
      where s.id = asignacion_id and s.paciente_id = auth.uid()
    )
  );
create policy "respuestas: admin corrige" on public.respuestas for update
  using (public.es_admin()) with check (public.es_admin());
create policy "respuestas: admin borra" on public.respuestas for delete
  using (public.es_admin());

-- ---------- Archivos ----------
-- "material": videos, audios, imágenes y PDF que subís (hasta 50 MB cada uno en el plan gratuito).
-- "respuestas": grabaciones de voz de los pacientes.

insert into storage.buckets (id, name, public, file_size_limit)
values ('material', 'material', false, 52428800),
       ('respuestas', 'respuestas', false, 20971520);

create policy "material: leer lo asignado" on storage.objects for select
  using (
    bucket_id = 'material' and (
      public.es_admin() or exists (select 1 from public.materiales m where m.ruta = storage.objects.name)
    )
  );
create policy "material: admin sube" on storage.objects for insert
  with check (bucket_id = 'material' and public.es_admin());
create policy "material: admin modifica" on storage.objects for update
  using (bucket_id = 'material' and public.es_admin());
create policy "material: admin borra" on storage.objects for delete
  using (bucket_id = 'material' and public.es_admin());

create policy "respuestas: paciente sube en su carpeta" on storage.objects for insert
  with check (bucket_id = 'respuestas' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "respuestas: leer" on storage.objects for select
  using (
    bucket_id = 'respuestas' and (public.es_admin() or (storage.foldername(name))[1] = auth.uid()::text)
  );
create policy "respuestas: admin borra" on storage.objects for delete
  using (bucket_id = 'respuestas' and public.es_admin());
