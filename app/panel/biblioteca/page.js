'use client';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { VerMaterial } from '@/lib/material';
import { Icon, Cargando, Modal, Vacio, toast, ETAPAS, tipoDeArchivo, tamano, fecha } from '@/lib/ui';

const MAX = 50 * 1024 * 1024;
const TIPO_TXT = { video: 'Video', audio: 'Audio', imagen: 'Imagen', pdf: 'PDF', enlace: 'Enlace' };

export default function Biblioteca() {
  const [lista, setLista] = useState(null);
  const [etapa, setEtapa] = useState(ETAPAS[0]);
  const [filtro, setFiltro] = useState('Todo');
  const [buscar, setBuscar] = useState('');
  const [subiendo, setSubiendo] = useState([]);
  const [over, setOver] = useState(false);
  const [ver, setVer] = useState(null);
  const [editar, setEditar] = useState(null);
  const [enlace, setEnlace] = useState(false);
  const input = useRef();

  const cargar = () => supabase.from('materiales').select('*').order('creado', { ascending: false }).then(({ data }) => setLista(data || []));
  useEffect(() => { cargar(); }, []);

  async function subir(files) {
    for (const file of files) {
      const tipo = tipoDeArchivo(file);
      if (!tipo) { toast(`${file.name}: formato no admitido`, 'error'); continue; }
      if (file.size > MAX) { toast(`${file.name} pesa ${tamano(file.size)}; el máximo es 50 MB`, 'error'); continue; }
      setSubiendo((s) => [...s, file.name]);
      const limpio = file.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '_');
      const ruta = `${crypto.randomUUID()}-${limpio}`;
      const { error } = await supabase.storage.from('material').upload(ruta, file, { contentType: file.type });
      if (!error) {
        const { error: e2 } = await supabase.from('materiales').insert({ nombre: file.name.replace(/\.[^.]+$/, ''), tipo, etapa, ruta, tamano: file.size });
        if (e2) { await supabase.storage.from('material').remove([ruta]); toast('No se pudo guardar ' + file.name, 'error'); }
        else toast(`Subido: ${file.name}`);
      } else toast(`No se pudo subir ${file.name}: ${error.message}`, 'error');
      setSubiendo((s) => s.filter((n) => n !== file.name));
      cargar();
    }
  }

  async function borrar(m) {
    if (m.ruta) await supabase.storage.from('material').remove([m.ruta]);
    const { error } = await supabase.from('materiales').delete().eq('id', m.id);
    if (error) return toast('No se pudo eliminar', 'error');
    toast('Material eliminado'); setEditar(null); cargar();
  }

  const q = buscar.trim().toLowerCase();
  const vis = (lista || []).filter((m) => (filtro === 'Todo' || m.etapa === filtro) && (!q || m.nombre.toLowerCase().includes(q)));

  return (
    <>
      <div className="head">
        <div><h1>Biblioteca</h1><p className="muted">Tu material, listo para usar en cualquier actividad</p></div>
        <div className="chips">
          <button className="btn btn-ghost" onClick={() => setEnlace(true)}><Icon n="enlace" />Agregar enlace</button>
          <button className="btn btn-primary" onClick={() => input.current.click()}><Icon n="upload" />Subir archivos</button>
        </div>
      </div>
      <input ref={input} type="file" multiple hidden accept="video/*,audio/*,image/*,application/pdf" onChange={(e) => { subir([...e.target.files]); e.target.value = ''; }} />
      <div
        className={`drop ${over ? 'over' : ''}`}
        onClick={() => input.current.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); subir([...e.dataTransfer.files]); }}
        role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && input.current.click()}
      >
        <Icon n="upload" size={28} />
        <div style={{ marginTop: 6, color: 'var(--ink)' }}>Arrastrá acá videos, audios, imágenes o PDF, o hacé clic para elegirlos</div>
        <div className="small">Hasta 50 MB por archivo · se guardan en la etapa elegida abajo</div>
        {subiendo.length > 0 && <div className="chip lilac" style={{ marginTop: 10 }}>Subiendo {subiendo.join(', ')}…</div>}
      </div>
      <div className="toolbar">
        <label className="small" htmlFor="bib-etapa" style={{ fontWeight: 500 }}>Etapa para lo que subas:</label>
        <select id="bib-etapa" className="input" style={{ width: 'auto' }} value={etapa} onChange={(e) => setEtapa(e.target.value)}>{ETAPAS.map((x) => <option key={x}>{x}</option>)}</select>
      </div>

      {!lista ? <Cargando /> : lista.length === 0 ? (
        <div className="card"><Vacio icono="lib" titulo="Tu biblioteca está vacía" texto="Subí tus videos, audios, imágenes y PDF. Después los usás para armar actividades." /></div>
      ) : (
        <>
          <div className="toolbar">
            <div className="search"><Icon n="search" /><input className="input" placeholder="Buscar material" value={buscar} onChange={(e) => setBuscar(e.target.value)} aria-label="Buscar material" /></div>
            <div className="chips">{['Todo', ...ETAPAS].map((t) => <button key={t} className={`chip ${filtro === t ? 'sel' : ''}`} onClick={() => setFiltro(t)}>{t}</button>)}</div>
          </div>
          <div className="lib">
            {vis.map((m) => (
              <div key={m.id} className="card media">
                <button className={`thumb ${m.tipo}`} style={{ border: 0, width: '100%' }} onClick={() => setVer(m)} aria-label={`Ver ${m.nombre}`}><Icon n={m.tipo} /></button>
                <div className="body">
                  <div className="t">{m.nombre}</div>
                  <div className="pie">
                    <span className="chip">{m.etapa || 'Sin etapa'}</span>
                    <button className="icon-btn" aria-label="Editar" title="Editar" onClick={() => setEditar(m)}><Icon n="edit" /></button>
                  </div>
                  <div className="small muted">{TIPO_TXT[m.tipo]}{m.tamano ? ` · ${tamano(m.tamano)}` : ''} · {fecha(m.creado)}</div>
                </div>
              </div>
            ))}
          </div>
          {vis.length === 0 && <p className="muted">Nada coincide con el filtro.</p>}
        </>
      )}

      {ver && <Modal titulo={ver.nombre} onClose={() => setVer(null)} ancho={760}><VerMaterial m={ver} /></Modal>}
      {editar && <EditarMaterial m={editar} onClose={() => setEditar(null)} onListo={cargar} onBorrar={borrar} />}
      {enlace && <NuevoEnlace etapa={etapa} onClose={() => setEnlace(false)} onListo={cargar} />}
    </>
  );
}

function EditarMaterial({ m, onClose, onListo, onBorrar }) {
  const [nombre, setNombre] = useState(m.nombre);
  const [etapa, setEtapa] = useState(m.etapa || '');
  const [confirmar, setConfirmar] = useState(false);
  async function guardar(e) {
    e.preventDefault();
    const { error } = await supabase.from('materiales').update({ nombre, etapa: etapa || null }).eq('id', m.id);
    if (error) return toast('No se pudo guardar', 'error');
    toast('Guardado'); onListo(); onClose();
  }
  return (
    <Modal titulo="Editar material" onClose={onClose}>
      <form onSubmit={guardar}>
        <div className="field"><label htmlFor="em-n">Nombre</label><input id="em-n" className="input" value={nombre} onChange={(e) => setNombre(e.target.value)} required /></div>
        <div className="field"><label htmlFor="em-e">Etapa</label><select id="em-e" className="input" value={etapa} onChange={(e) => setEtapa(e.target.value)}><option value="">Sin etapa</option>{ETAPAS.map((x) => <option key={x}>{x}</option>)}</select></div>
        {confirmar ? (
          <div className="error">Las actividades que usan este material se quedan sin él. <button type="button" className="btn btn-danger btn-sm" onClick={() => onBorrar(m)}>Sí, eliminar</button></div>
        ) : null}
        <div className="acciones" style={{ justifyContent: 'space-between' }}>
          <button type="button" className="btn btn-danger" onClick={() => setConfirmar(true)}><Icon n="trash" />Eliminar</button>
          <div className="chips"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-primary">Guardar</button></div>
        </div>
      </form>
    </Modal>
  );
}

function NuevoEnlace({ etapa: e0, onClose, onListo }) {
  const [nombre, setNombre] = useState('');
  const [url, setUrl] = useState('');
  const [etapa, setEtapa] = useState(e0);
  const [error, setError] = useState('');
  async function guardar(e) {
    e.preventDefault();
    if (!/^https:\/\//.test(url.trim())) return setError('El enlace tiene que empezar con https://');
    const { error } = await supabase.from('materiales').insert({ nombre, url: url.trim(), etapa, tipo: 'enlace' });
    if (error) return setError(error.message);
    toast('Enlace agregado'); onListo(); onClose();
  }
  return (
    <Modal titulo="Agregar enlace" sub="Por ejemplo, un video de YouTube no listado. Se abre en otra pestaña." onClose={onClose}>
      <form onSubmit={guardar}>
        {error && <div className="error">{error}</div>}
        <div className="field"><label htmlFor="ne-n">Nombre</label><input id="ne-n" className="input" value={nombre} onChange={(e) => setNombre(e.target.value)} required /></div>
        <div className="field"><label htmlFor="ne-u">Dirección</label><input id="ne-u" className="input" type="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} required /></div>
        <div className="field"><label htmlFor="ne-e">Etapa</label><select id="ne-e" className="input" value={etapa} onChange={(e) => setEtapa(e.target.value)}>{ETAPAS.map((x) => <option key={x}>{x}</option>)}</select></div>
        <div className="acciones"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-primary">Agregar</button></div>
      </form>
    </Modal>
  );
}
