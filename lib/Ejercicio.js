'use client';
import { useEffect, useRef, useState } from 'react';
import { VerMaterial } from './material';
import { Icon } from './ui';

export const opcionesDe = (a) => (a.tipo === 'igual_distinto' ? ['Igual', 'Distinto'] : (a.opciones || []).filter((o) => String(o).trim()));

// Muestra una actividad para responder. Con "previa" no guarda nada (vista previa de la profesional).
// onResponder({ respuesta, audio }) debe devolver la fila guardada (con es_correcta) o lanzar un error.
export default function Ejercicio({ actividad: a, material, previa, onResponder, onTerminar }) {
  const [estado, setEstado] = useState('respondiendo'); // respondiendo | enviando | listo
  const [elegida, setElegida] = useState(null);
  const [correcta, setCorrecta] = useState(null);
  const [texto, setTexto] = useState('');
  const [hecho, setHecho] = useState(false);
  const [error, setError] = useState('');
  const opciones = opcionesDe(a);

  useEffect(() => { setEstado('respondiendo'); setElegida(null); setCorrecta(null); setTexto(''); setHecho(false); setError(''); }, [a.id, a.tipo]);

  async function enviar(datos) {
    setError('');
    if (previa) { setEstado('listo'); return { es_correcta: datos.respuesta?.opcion === a.correcta }; }
    setEstado('enviando');
    try {
      const fila = await onResponder(datos);
      setEstado('listo');
      return fila;
    } catch (e) {
      setError(e.message || 'No se pudo enviar. Probá de nuevo.');
      setEstado('respondiendo');
      return null;
    }
  }

  async function elegir(i) {
    if (estado !== 'respondiendo') return;
    setElegida(i);
    const fila = await enviar({ respuesta: { opcion: i, texto: opciones[i] } });
    if (fila) setCorrecta(Boolean(fila.es_correcta));
    else setElegida(null);
  }

  const auto = a.tipo === 'opciones' || a.tipo === 'igual_distinto';
  return (
    <div className="exercise">
      <h2>{a.titulo || 'Actividad sin título'}</h2>
      {a.consigna && <p className="consigna">{a.consigna}</p>}
      {material && <div style={{ margin: '14px 0' }}><VerMaterial m={material} /></div>}
      {error && <div className="error" role="alert">{error}</div>}

      {auto && (
        <div className="answers">
          {opciones.map((o, i) => {
            let cls = '';
            if (correcta !== null) { if (i === elegida) cls = correcta ? 'ok' : 'bad'; else if (!correcta && i === a.correcta) cls = 'ok'; }
            return <button key={i} className={cls} disabled={estado !== 'respondiendo'} onClick={() => elegir(i)}>{o}</button>;
          })}
          {opciones.length === 0 && <p className="muted">Esta actividad todavía no tiene opciones.</p>}
        </div>
      )}
      {auto && correcta !== null && (
        <div className="feedback" role="status">
          {correcta ? <><b style={{ color: 'var(--good)' }}>¡Muy bien!</b> Esa es la respuesta correcta.</> : <>La respuesta era <b>{opciones[a.correcta]}</b>. Escuchalo de nuevo con calma, vas bien.</>}
        </div>
      )}

      {a.tipo === 'texto' && estado !== 'listo' && (
        <div style={{ marginTop: 18 }}>
          <label className="lbl" htmlFor="resp-texto">Tu respuesta</label>
          <textarea id="resp-texto" className="input" style={{ fontSize: '1em', marginTop: 6 }} value={texto} onChange={(e) => setTexto(e.target.value)} />
          <div className="acciones"><button className="btn btn-primary" disabled={!texto.trim() || estado === 'enviando'} onClick={() => enviar({ respuesta: { texto: texto.trim() } })}>{estado === 'enviando' ? 'Enviando…' : 'Enviar respuesta'}</button></div>
        </div>
      )}

      {a.tipo === 'audio' && estado !== 'listo' && <Grabador previa={previa} enviando={estado === 'enviando'} onEnviar={(blob) => enviar({ respuesta: {}, audio: blob })} />}

      {a.tipo === 'hecho' && estado !== 'listo' && (
        <div style={{ marginTop: 18 }}>
          <label style={{ display: 'flex', gap: 12, alignItems: 'center', fontSize: '1.05em', cursor: 'pointer' }}>
            <input type="checkbox" checked={hecho} onChange={(e) => setHecho(e.target.checked)} style={{ width: 26, height: 26, accentColor: 'var(--navy)' }} />
            Ya hice esta actividad
          </label>
          <label className="lbl" htmlFor="resp-com" style={{ display: 'block', marginTop: 14 }}>Comentario (opcional)</label>
          <textarea id="resp-com" className="input" style={{ fontSize: '1em', marginTop: 6 }} placeholder="¿Cómo te fue? ¿Algo te costó?" value={texto} onChange={(e) => setTexto(e.target.value)} />
          <div className="acciones"><button className="btn btn-primary" disabled={!hecho || estado === 'enviando'} onClick={() => enviar({ respuesta: { hecho: true, texto: texto.trim() } })}>{estado === 'enviando' ? 'Enviando…' : 'Enviar'}</button></div>
        </div>
      )}

      {estado === 'listo' && !auto && (
        <div className="feedback" role="status"><b style={{ color: 'var(--good)' }}>¡Listo, gracias!</b> {a.tipo === 'hecho' ? 'Quedó registrado.' : 'Pilar va a revisar tu respuesta y te va a dejar una devolución.'}</div>
      )}
      {estado === 'listo' && onTerminar && <div className="acciones" style={{ marginTop: 18 }}><button className="btn btn-primary" onClick={onTerminar}>Volver a mis actividades</button></div>}
      {previa && estado === 'listo' && <div className="acciones"><button className="btn btn-ghost btn-sm" onClick={() => { setEstado('respondiendo'); setElegida(null); setCorrecta(null); }}>Reiniciar vista previa</button></div>}
    </div>
  );
}

function Grabador({ previa, enviando, onEnviar }) {
  const [estado, setEstado] = useState('listo'); // listo | grabando | grabado | error
  const [url, setUrl] = useState(null);
  const [seg, setSeg] = useState(0);
  const rec = useRef(null), partes = useRef([]), blob = useRef(null), reloj = useRef(null);

  useEffect(() => () => { clearInterval(reloj.current); rec.current?.stream?.getTracks().forEach((t) => t.stop()); }, []);
  useEffect(() => { if (seg >= 180) parar(); }, [seg]); // máximo 3 minutos

  async function empezar() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const tipo = ['audio/webm', 'audio/mp4', 'audio/ogg'].find((t) => window.MediaRecorder?.isTypeSupported?.(t)) || '';
      const r = new MediaRecorder(stream, tipo ? { mimeType: tipo } : undefined);
      partes.current = [];
      r.ondataavailable = (e) => e.data.size && partes.current.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        blob.current = new Blob(partes.current, { type: r.mimeType || 'audio/webm' });
        setUrl(URL.createObjectURL(blob.current));
        setEstado('grabado');
      };
      r.start();
      rec.current = r;
      setSeg(0); setEstado('grabando');
      reloj.current = setInterval(() => setSeg((s) => s + 1), 1000);
    } catch {
      setEstado('error');
    }
  }
  function parar() { clearInterval(reloj.current); if (rec.current?.state === 'recording') rec.current.stop(); }

  return (
    <div className="grabar">
      {estado === 'error' && <div className="error">No pudimos usar el micrófono. Revisá que el navegador tenga permiso para usarlo y probá de nuevo.</div>}
      {estado !== 'grabado' && (
        <>
          <button className={`mic ${estado === 'grabando' ? 'rec' : ''}`} onClick={estado === 'grabando' ? parar : empezar} aria-label={estado === 'grabando' ? 'Detener grabación' : 'Grabar'}>
            <Icon n={estado === 'grabando' ? 'stop' : 'mic'} />
          </button>
          <p>{estado === 'grabando' ? `Grabando… ${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')} · tocá para terminar` : 'Tocá el micrófono y decí la respuesta en voz alta'}</p>
        </>
      )}
      {estado === 'grabado' && (
        <>
          <p>Escuchá tu grabación antes de enviarla:</p>
          <audio src={url} controls style={{ width: '100%' }} />
          <div className="acciones" style={{ justifyContent: 'center' }}>
            <button className="btn btn-ghost" onClick={() => { setUrl(null); setEstado('listo'); }}>Grabar de nuevo</button>
            <button className="btn btn-primary" disabled={enviando} onClick={() => onEnviar(blob.current)}>{enviando ? 'Enviando…' : previa ? 'Enviar (vista previa)' : 'Enviar grabación'}</button>
          </div>
        </>
      )}
    </div>
  );
}
