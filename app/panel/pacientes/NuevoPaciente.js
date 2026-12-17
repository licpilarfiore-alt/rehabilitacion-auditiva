'use client';
import { useState } from 'react';
import { api } from '@/lib/supabase';
import { Modal, Icon, toast, ETAPAS, DISPOSITIVOS } from '@/lib/ui';

export function Credenciales({ nombre, usuario, clave, onClose }) {
  const texto = `Hola ${nombre}, estos son tus datos para ingresar a la plataforma de rehabilitación auditiva:\nUsuario: ${usuario}\nContraseña: ${clave}\nAl ingresar por primera vez vas a elegir tu propia contraseña.`;
  return (
    <>
      <div className="chip good" style={{ marginBottom: 8 }}><Icon n="check" />Listo</div>
      <div className="cred">
        Usuario: <code>{usuario}</code><br />
        Contraseña temporal: <code>{clave}</code><br />
        <span className="small muted">{nombre} la cambia en su primer ingreso. Guardala ahora: no se vuelve a mostrar.</span>
      </div>
      <div className="acciones">
        <button className="btn btn-soft" onClick={() => navigator.clipboard.writeText(texto).then(() => toast('Mensaje copiado'), () => toast('No se pudo copiar', 'error'))}>Copiar mensaje para enviar</button>
        <button className="btn btn-primary" onClick={onClose}>Listo</button>
      </div>
    </>
  );
}

export default function NuevoPaciente({ onClose, onCreado }) {
  const [f, setF] = useState({ nombre: '', apellido: '', usuario: '', dispositivo: DISPOSITIVOS[0], etapa: ETAPAS[0], objetivo: '' });
  const [res, setRes] = useState(null);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const cambiar = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function crear(e) {
    e.preventDefault();
    setError(''); setEnviando(true);
    try {
      const r = await api('/api/pacientes', f);
      setRes(r);
      onCreado?.();
    } catch (err) { setError(err.message); }
    setEnviando(false);
  }

  return (
    <Modal titulo="Nuevo paciente" sub="Creás su usuario y le compartís los datos de ingreso" onClose={onClose}>
      {res ? <Credenciales nombre={f.nombre} usuario={res.usuario} clave={res.clave} onClose={onClose} /> : (
        <form onSubmit={crear}>
          {error && <div className="error">{error}</div>}
          <div className="fila2">
            <div className="field"><label htmlFor="np-n">Nombre</label><input id="np-n" className="input" value={f.nombre} onChange={cambiar('nombre')} required /></div>
            <div className="field"><label htmlFor="np-a">Apellido</label><input id="np-a" className="input" value={f.apellido} onChange={cambiar('apellido')} required /></div>
          </div>
          <div className="field">
            <label htmlFor="np-u">Usuario (opcional)</label>
            <input id="np-u" className="input" placeholder="Si lo dejás vacío se arma con la inicial y el apellido" value={f.usuario} onChange={cambiar('usuario')} autoCapitalize="none" />
          </div>
          <div className="fila2">
            <div className="field"><label htmlFor="np-d">Dispositivo</label><select id="np-d" className="input" value={f.dispositivo} onChange={cambiar('dispositivo')}>{DISPOSITIVOS.map((x) => <option key={x}>{x}</option>)}</select></div>
            <div className="field"><label htmlFor="np-e">Etapa inicial</label><select id="np-e" className="input" value={f.etapa} onChange={cambiar('etapa')}>{ETAPAS.map((x) => <option key={x}>{x}</option>)}</select></div>
          </div>
          <div className="field"><label htmlFor="np-o">Objetivo</label><input id="np-o" className="input" placeholder="Ej.: seguir conversaciones en reuniones familiares" value={f.objetivo} onChange={cambiar('objetivo')} /></div>
          <div className="acciones">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
            <button className="btn btn-primary" disabled={enviando}>{enviando ? 'Creando…' : 'Crear usuario'}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
