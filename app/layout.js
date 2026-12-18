import './maker-license.css';
import './print-rewards.css';
import './print-profiles.css';
import {homeMetadata,seoCopy} from '../lib/seo.mjs';
import ActivityTracker from '../components/ActivityTracker';
import {headers} from 'next/headers';
import Script from 'next/script';
import '../public/styles.css';
import './site.css';
import './seo.css';
import './family-promotion.css';
import './feedback.css';
import './analytics.css';
import './movement.css';
import './partner-movement.css';
import './admin-movement.css';
import './artwork-calculator.css';
import './free-artwork.css';
import './family-covers.css';
import './povos-covers.css';
import './navigation.css';
import './partner-library.css';
import './copyright-seal.css';
const defaultShare=homeMetadata('pt');
export const metadata={metadataBase:new URL('https://www.tiolira.com.br'),title:{default:`${seoCopy.pt.homeTitle} · Tio Lira`,template:'%s · Tio Lira'},description:seoCopy.pt.homeDescription,openGraph:defaultShare.openGraph,twitter:defaultShare.twitter,icons:{icon:'/assets/tl-monogram-3d-icon.png'}};
export default async function Layout({children}){
  const requestHeaders=await headers(),lang=requestHeaders.get('x-tiolira-language')||'pt',nonce=requestHeaders.get('x-tiolira-nonce');
  return (
    <html data-scroll-behavior="smooth" lang={lang==='en'?'en':lang==='es'?'es':lang==='fr'?'fr':'pt-BR'}>
      <body>
        {children}
        <ActivityTracker/>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-QYWJ8F1HT9"
          strategy="afterInteractive"
          nonce={nonce}
        />
        <Script id="google-analytics" strategy="afterInteractive" nonce={nonce}>
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-QYWJ8F1HT9', {page_location: window.location.origin + window.location.pathname});
          `}
        </Script>
      </body>
    </html>
  );
}
