'use client';

import {useEffect, useState} from 'react';
import Link from 'next/link';
import styles from './EasterCountdownFeature.module.css';

const RELEASE_AT = Date.parse('2026-12-25T00:01:00-03:00');
const IMAGE = '/api/media?path=images%2F0044c12d-821b-4839-8945-b9440ed554f0.png';
const copy = {
  pt: {eyebrow:'Páscoa · Via Sacra', title:'Jesus Crucificado', note:'Uma nova obra está chegando.', available:'A obra já está disponível.', release:'Lançamento em 25 de dezembro, à 00h01 (horário de Maceió).', preparing:'Lançamento em preparação', action:'Conheça a obra', units:['dias','horas','minutos','segundos']},
  en: {eyebrow:'Easter · Stations of the Cross', title:'Crucified Jesus', note:'A new artwork is coming.', available:'The artwork is now available.', release:'December 25 at 12:01 a.m. (Maceió time).', preparing:'Release in preparation', action:'Explore the artwork', units:['days','hours','minutes','seconds']},
  es: {eyebrow:'Pascua · Vía Crucis', title:'Jesús Crucificado', note:'Una nueva obra está por llegar.', available:'La obra ya está disponible.', release:'25 de diciembre a las 00:01 (hora de Maceió).', preparing:'Lanzamiento en preparación', action:'Conoce la obra', units:['días','horas','minutos','segundos']},
  fr: {eyebrow:'Pâques · Chemin de croix', title:'Jésus crucifié', note:'Une nouvelle œuvre arrive.', available:'L’œuvre est disponible.', release:'Le 25 décembre à 00 h 01 (heure de Maceió).', preparing:'Lancement en préparation', action:"Découvrir l’œuvre", units:['jours','heures','minutes','secondes']}
};

function remaining(now) {
  const seconds = Math.max(0, Math.ceil((RELEASE_AT - now) / 1000));
  return [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
}

export default function EasterCountdownFeature({lang='pt', productPublished=false}) {
  const t = copy[lang] || copy.pt;
  const [now, setNow] = useState(null);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);
  const waiting = now === null || now < RELEASE_AT;
  const values = now === null ? null : remaining(now);
  return <section className={styles.feature} aria-labelledby="easter-feature-title">
    <img className={styles.image} src={IMAGE} alt="" fetchPriority="high"/>
    <div className={styles.shade}/>
    <div className={styles.content}>
      <p className={styles.eyebrow}>{t.eyebrow}</p>
      <h2 id="easter-feature-title">{t.title}</h2>
      <p className={styles.note}>{waiting?t.note:(t.available||t.note)}</p>
      {waiting ? <>
        <p className={styles.release}>{t.release}</p>
        <div className={styles.timer} role="timer" aria-label={t.release}>
          {t.units.map((unit, i) => <div key={unit}><strong>{values ? String(values[i]).padStart(2, '0') : '··'}</strong><span>{unit}</span></div>)}
        </div>
      </> : productPublished ? <Link className={styles.action} href={`/${lang}/produto/jesus-crucificado-via-sacra`}>{t.action} ↗</Link> : <p className={styles.release}>{t.preparing}</p>}
    </div>
  </section>;
}
