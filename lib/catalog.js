import {cache} from 'react';
import {readClickCounts} from '../server/product-clicks.mjs';
import {securityReady} from '../server/auth.mjs';
import {getCatalog,configured} from '../server/store.mjs';
import {publicCatalog} from '../server/schema.mjs';
import {readEbook,publicEbook} from '../server/ebook.mjs';
export const readPublicCatalog=cache(async function readPublicCatalog(){const [{data},counts,ebook]=await Promise.all([getCatalog(),readClickCounts(),readEbook()]);return {...publicCatalog(data,new Date(),counts),ebook:publicEbook(ebook.book),registrationReady:configured()&&await securityReady()&&data.settings.storesOpen};});
