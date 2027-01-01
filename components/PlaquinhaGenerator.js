'use client';

import {useEffect, useRef, useState} from 'react';

const labels = {
  pt: {title: 'Gerador de plaquinhas do expositor', intro: 'Escreva o nome do santo no seu idioma. Veja como ficará na plaquinha e baixe o 3MF nas cores do expositor Click Sanctis.', name: 'Nome para a plaquinha', placeholder: 'Ex.: Nossa Senhora Aparecida', download: 'Baixar plaquinha 3MF', tip: 'Plaquinha de 58 × 14,4 mm, com encaixe original do expositor. No fatiador, confira as cores azul e dourado antes de imprimir.', preview: 'Prévia em 3D', error: 'Não foi possível gerar a plaquinha. Tente um nome mais curto.'},
  en: {title: 'Display nameplate generator', intro: 'Enter the saint’s name in your language. Preview the nameplate and download the Click Sanctis display 3MF.', name: 'Name on the plate', placeholder: 'E.g. Our Lady of Guadalupe', download: 'Download 3MF nameplate', tip: '58 × 14.4 mm plate with the original display fitting. Check the navy and gold colors in your slicer before printing.', preview: '3D preview', error: 'Could not generate the plate. Try a shorter name.'},
  es: {title: 'Generador de placas del expositor', intro: 'Escribe el nombre del santo en tu idioma. Mira la placa y descarga el 3MF del expositor Click Sanctis.', name: 'Nombre en la placa', placeholder: 'Ej.: Nuestra Señora de Guadalupe', download: 'Descargar placa 3MF', tip: 'Placa de 58 × 14,4 mm con el encaje original. Comprueba los colores azul y dorado en el laminador antes de imprimir.', preview: 'Vista previa en 3D', error: 'No se pudo generar la placa. Prueba un nombre más corto.'},
  fr: {title: 'Générateur de plaques du présentoir', intro: 'Saisissez le nom du saint dans votre langue. Prévisualisez la plaque et téléchargez le fichier 3MF du présentoir Click Sanctis.', name: 'Nom sur la plaque', placeholder: 'Ex. Notre-Dame de Guadalupe', download: 'Télécharger la plaque 3MF', tip: 'Plaque de 58 × 14,4 mm avec la fixation du présentoir. Vérifiez les couleurs bleu et or dans le trancheur avant impression.', preview: 'Aperçu 3D', error: 'Impossible de créer la plaque. Essayez un nom plus court.'},
};

function linesFor(ctx, name) {
  const words = name.trim().replace(/\s+/g, ' ').split(' ');
  if (words.length < 2) return [name.trim()];
  ctx.font = '48px Georgia, serif';
  if (ctx.measureText(name).width <= 530) return [name.trim()];
  let best = [name.trim()], score = Infinity;
  for (let i = 1; i < words.length; i++) {
    const parts = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    const widths = parts.map(part => ctx.measureText(part).width);
    const candidate = Math.max(...widths) + Math.abs(widths[0] - widths[1]) * 0.25;
    if (candidate < score) { best = parts; score = candidate; }
  }
  return best;
}

function drawName(canvas, name) {
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const lines = linesFor(ctx, name);
  let size = lines.length === 1 ? 52 : 38;
  do {
    ctx.font = `${size}px Georgia, 'Times New Roman', serif`;
    if (lines.every(line => ctx.measureText(line).width <= 544)) break;
    size--;
  } while (size > 18);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#e8c373';
  if (lines.length === 1) ctx.fillText(lines[0], 280, 50);
  else { ctx.fillText(lines[0], 280, 30); ctx.fillText(lines[1], 280, 70); }
  const data = ctx.getImageData(0, 0, 560, 100).data;
  const bitmap = new Uint8Array(560 * 100);
  for (let i = 0; i < bitmap.length; i++) bitmap[i] = data[i * 4 + 3];
  return bitmap;
}

export default function PlaquinhaGenerator({lang = 'pt'}) {
  const t = labels[lang] || labels.pt;
  const [name, setName] = useState('Nossa Senhora Aparecida');
  const [angle, setAngle] = useState(-12);
  const [error, setError] = useState('');
  const canvas = useRef(null);
  const start = useRef(null);
  const bitmap = useRef(null);
  useEffect(() => { if (canvas.current) bitmap.current = drawName(canvas.current, name); }, [name]);
  async function download() {
    if (!name.trim()) return;
    setError('');
    try {
      bitmap.current = drawName(canvas.current, name);
      const response = await fetch('/api/club/plaquinha-expositor', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({name: name.trim(), bitmap: Array.from(bitmap.current)})});
      if (!response.ok) throw Error('Não foi possível gerar a plaquinha.');
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `Click-Sanctis-Plaquinha-${name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '') || 'nome'}.3mf`;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch { setError(t.error); }
  }
  return <section className="plaquinha-generator" aria-label={t.title}>
    <header className="partner-panel-heading"><p className="eyebrow">TIO LIRA IA · CLICK SANCTIS</p><h2>{t.title}</h2><p>{t.intro}</p></header>
    <div className="plaquinha-layout">
      <div className="plaquinha-controls"><label htmlFor="plaquinha-name">{t.name}</label><input id="plaquinha-name" maxLength="36" value={name} placeholder={t.placeholder} onChange={event => setName(event.target.value)} autoComplete="off"/><small>{name.length}/36</small><p>{t.tip}</p><button type="button" className="button primary" disabled={!name.trim()} onClick={download}>{t.download} ↓</button>{error && <p role="alert" className="status-message">{error}</p>}</div>
      <div className="plaquinha-preview"><span className="eyebrow">{t.preview}</span><div className="plaquinha-stage" onPointerDown={event => { start.current = {x: event.clientX, angle}; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={event => { if (start.current) setAngle(Math.max(-35, Math.min(35, start.current.angle + (event.clientX - start.current.x) * 0.25))); }} onPointerUp={() => { start.current = null; }} onPointerCancel={() => { start.current = null; }}><div className="plaquinha-model" style={{transform: `rotateX(15deg) rotateY(${angle}deg)`}}><div className="plaquinha-face"><canvas ref={canvas} width="560" height="100" aria-label={name}/></div><div className="plaquinha-edge plaquinha-edge-top"/><div className="plaquinha-edge plaquinha-edge-right"/></div></div><input type="range" min="-35" max="35" value={angle} onChange={event => setAngle(Number(event.target.value))} aria-label="Girar plaquinha"/></div>
    </div>
  </section>;
}
