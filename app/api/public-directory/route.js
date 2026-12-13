import {readPublicCatalog} from '../../../lib/catalog';
export const dynamic='force-dynamic';

export async function GET(){
 const catalog=await readPublicCatalog();
 const directory={
  registrationReady:catalog.registrationReady,
  collections:catalog.collections.map(({id,name,translations})=>({id,name,translations})),
  products:catalog.products.map(({id,collection,access,name,translations})=>({id,collection,access,name,translations})),
  stores:catalog.stores,
 };
 return Response.json(directory,{headers:{'Cache-Control':'public, s-maxage=60, stale-while-revalidate=300'}});
}
