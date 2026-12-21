/* Frecuencia Plus 93.1: botón de reproducir y pausar. El reproductor oficial de la radio queda oculto
   (su servidor no acepta otros reproductores); al pausar se descarga y deja de sonar. */
import { useState } from 'react';
const PLAYER = 'https://render.edge-apps.net/Qw60xLKsH3w3r05m5CViPYZnd';
export default function Radio() {
  const [on, setOn] = useState(false);
  return <div className="radio">
    <button type="button" className={'rbtn' + (on ? ' on' : '')} aria-pressed={on} aria-label={on ? 'Pausar Frecuencia Plus 93.1' : 'Escuchar Frecuencia Plus 93.1'} title={on ? 'Pausar Frecuencia Plus 93.1' : 'Escuchar Frecuencia Plus 93.1'} onClick={() => setOn(!on)}>
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">{on ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" fill="currentColor" /> : <path d="M7 4.5v15l13-7.5z" fill="currentColor" />}</svg></button>
    {on && <iframe className="rplayer" src={PLAYER} title="Frecuencia Plus 93.1" allow="autoplay; encrypted-media" tabIndex={-1} aria-hidden="true" />}
  </div>;
}
