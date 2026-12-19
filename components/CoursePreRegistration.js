'use client';
import {useState} from 'react';

const audiences=[
 {title:'Nunca modelei',copy:'Comece pela ideia, entenda as formas e aprenda a construir sua primeira peça com calma.'},
 {title:'Já imprimo em 3D',copy:'Dê o próximo passo: crie seus próprios modelos e leve suas ideias para além dos arquivos prontos.'},
 {title:'Já tentei e travei',copy:'Retome o caminho com uma sequência pensada para quem precisa de exemplos e prática.'}
];

export default function CoursePreRegistration(){
 const [audience,setAudience]=useState(0),[busy,setBusy]=useState(false),[done,setDone]=useState(false),[error,setError]=useState('');
 async function submit(event){
  event.preventDefault();setBusy(true);setError('');
  try{
   const data=Object.fromEntries(new FormData(event.currentTarget));
   const response=await fetch('/api/course-preinscriptions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,consent:data.consent==='on'})});
   const result=await response.json();
   if(!response.ok)throw Error(result.error||'Não foi possível concluir. Tente novamente.');
   setDone(true);
  }catch(cause){setError(cause.message)}finally{setBusy(false)}
 }
 return <main className="course-page">
  <header className="course-top"><a href="/pt" className="course-brand"><img src="/assets/tl-monogram-3d.webp" alt="" width="46" height="46"/> tio lira</a><a href="#inscricao" className="course-top-cta">Entrar na lista <span aria-hidden="true">↗</span></a></header>
  <section className="course-hero" aria-labelledby="course-title"><div className="course-hero-copy"><p className="course-eyebrow">CURSO DE MODELAGEM 3D · PRÉ-INSCRIÇÃO</p><h1 id="course-title">A sua ideia pode <em>ganhar forma.</em></h1><p className="course-lead">Da primeira ideia à criação de uma peça sua. Estou preparando um curso de modelagem 3D do zero, pensado para quem quer aprender fazendo.</p><div className="course-actions"><a className="course-button" href="#inscricao">Quero saber primeiro <span aria-hidden="true">↗</span></a><span>Gratuito e sem compromisso</span></div><p className="course-hero-note">Com Tio Lira · primeira turma planejada para depois do Carnaval</p></div><div className="course-hero-art"><img src="/assets/email/click-sanctis-I.jpg" alt="Criações 3D da coleção Click Sanctis, de Tio Lira"/><span className="course-art-caption">Ideias que saíram da tela e viraram peças.</span></div></section>
  <section className="course-intro"><p className="course-eyebrow">UM COMEÇO POSSÍVEL</p><h2>Para quem tem vontade de criar, mesmo sem saber por onde começar.</h2><div className="course-audiences" role="tablist" aria-label="Seu ponto de partida">{audiences.map((item,index)=><button key={item.title} type="button" role="tab" aria-selected={audience===index} className={audience===index?'selected':''} onClick={()=>setAudience(index)}>{item.title}</button>)}</div><p className="course-audience-copy" role="tabpanel">{audiences[audience].copy}</p></section>
  <section className="course-details"><div><span className="course-number">01</span><h3>Ideia e criatividade</h3><p>Aprenda a observar, experimentar e desenvolver suas próprias ideias. Criatividade também se exercita.</p></div><div><span className="course-number">02</span><h3>Modelagem do zero</h3><p>Um caminho gradual para entender as ferramentas e transformar formas simples em uma criação sua.</p></div><div><span className="course-number">03</span><h3>Prática de verdade</h3><p>Estou testando a didática com pessoas próximas para organizar as aulas de um jeito claro para iniciantes.</p></div></section>
  <section className="course-form-section" id="inscricao"><div className="course-form-copy"><p className="course-eyebrow">ENTRE NA LISTA</p><h2>Vamos criar juntos?</h2><p>Deixe seu contato para receber as novidades da primeira turma. A pré-inscrição ajuda a definir o formato e o valor do curso.</p><div className="course-facts"><p><strong>Quando?</strong> Primeira turma planejada para depois do Carnaval.</p><p><strong>Quanto?</strong> Valor ainda a definir conforme o formato e o interesse.</p><p><strong>Compromisso?</strong> Nenhum. Você decide quando as informações estiverem prontas.</p></div></div><div className="course-form-card">{done?<div className="course-success" role="status"><span aria-hidden="true">✓</span><h3>Você está na lista!</h3><p>Obrigado pelo interesse. Quando eu tiver as informações da primeira turma, entrarei em contato pelos dados que você deixou.</p><a href="/pt">Voltar ao site ↗</a></div>:<><h3>Quero receber novidades</h3><p>Preencha seus dados em menos de um minuto.</p><form onSubmit={submit}><label>Seu nome<input name="name" autoComplete="name" minLength="2" maxLength="100" required placeholder="Como posso chamar você?"/></label><label>E-mail<input name="email" type="email" autoComplete="email" maxLength="254" required placeholder="voce@exemplo.com"/></label><label>Telefone com WhatsApp<input name="phone" type="tel" autoComplete="tel" required placeholder="(00) 00000-0000"/></label><div className="course-honeypot" aria-hidden="true"><label>Site<input name="website" tabIndex="-1" autoComplete="off"/></label></div><label className="course-consent"><input name="consent" type="checkbox" required/><span>Concordo em receber contato do Tio Lira sobre este curso. Posso pedir a remoção dos meus dados a qualquer momento.</span></label><button className="course-button" disabled={busy}>{busy?'Enviando…':'Fazer pré-inscrição ↗'}</button>{error&&<p className="course-error" role="alert">{error}</p>}</form><small>Não há pagamento nesta etapa nem reserva de vaga.</small></>}</div></section>
  <footer className="course-footer"><a href="/pt">tio lira</a><span>Fé, arte e criatividade em 3D.</span><a href="https://www.instagram.com/tiolira/" target="_blank" rel="noreferrer">@tiolira ↗</a></footer>
 </main>
}
