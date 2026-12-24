import {viaSacraProtection} from '../lib/via-sacra-protection.mjs';

export default function ViaSacraProtectionNotice({lang}) {
  const copy=viaSacraProtection[lang]||viaSacraProtection.pt;
  return <section className="notice via-sacra-protection" role="note" aria-label={copy.title}>
    <strong>© Tio Lira · {copy.title}</strong>
    <p>{copy.account}</p>
    <p>{copy.trace}</p>
    <p><strong>{copy.restriction}</strong></p>
    <p>{copy.commercial} {copy.legal}</p>
  </section>;
}
