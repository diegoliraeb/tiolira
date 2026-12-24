'use client';
import {useState} from 'react';
import {dictionaries} from '../lib/i18n';
import CatalogImage from './CatalogImage';
export default function Gallery({images,name,lang,portrait=false}){const [index,setIndex]=useState(0);return <div className={`gallery${portrait?' feature-portrait':''}`}><CatalogImage className="gallery-main" src={images[index]} alt={name} width={960} height={portrait?1707:960} sizes="(max-width: 700px) 95vw, 50vw" fetchPriority="high"/>{images.length>1&&<div className="thumbnails">{images.map((image,i)=><button key={image} onClick={()=>setIndex(i)} aria-pressed={index===i} aria-label={`${name} ${i+1}`}><CatalogImage src={image} alt="" width={320} height={320} sizes="70px" loading="lazy"/></button>)}</div>}<p>{dictionaries[lang].render}</p></div>}
