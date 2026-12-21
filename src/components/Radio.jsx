/* Frecuencia Plus 93.1: se usa el reproductor oficial de la radio (su servidor no acepta otros reproductores) */
import { useState } from 'react';
const PLAYER = 'https://render.edge-apps.net/Qw60xLKsH3w3r05m5CViPYZnd';
export default function Radio() {
  const [on, setOn] = useState(false), [mini, setMini] = useState(false);
  return <div className="radio">
    <button type="button" className={'rbtn' + (on ? ' on' : '')} aria-pressed={on} onClick={() => { setOn(!on); setMini(false); }} title={on ? 'Pausar Frecuencia Plus 93.1' : 'Escuchar Frecuencia Plus 93.1'}>
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">{on ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" fill="currentColor" /> : <path d="M7 4.5v15l13-7.5z" fill="currentColor" />}</svg>
      <span>Frecuencia Plus 93.1</span></button>
    {on && <div className={'rcard' + (mini ? ' mini' : '')}>
      <div className="rbar"><span>En vivo · Frecuencia Plus 93.1</span><button type="button" onClick={() => setMini(!mini)} aria-label={mini ? 'Mostrar el reproductor' : 'Achicar el reproductor'}>{mini ? '▢' : '–'}</button></div>
      <iframe src={PLAYER} title="Frecuencia Plus 93.1 en vivo" allow="autoplay; encrypted-media" />
    </div>}
  </div>;
}
