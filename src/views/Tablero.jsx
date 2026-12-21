/* Tablero de Datos de Creva: se muestra dentro de Calcu, a pantalla completa, con sus datos en vivo */
export const TABLERO_URL = 'https://lambent-brigadeiros-a9a14f.netlify.app/';
export default function Tablero() {
  return <div className="tablero">
    <iframe src={TABLERO_URL} title="CREVA · Tablero de datos" allow="fullscreen" referrerPolicy="no-referrer-when-downgrade" />
    <a className="tabext" href={TABLERO_URL} target="_blank" rel="noopener noreferrer">Abrir en una pestaña nueva ↗</a>
  </div>;
}
