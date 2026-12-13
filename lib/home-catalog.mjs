// The partner directory is loaded only when visitors reach it. Keep private
// product details and large image galleries out of the home page payload.
export function homeCatalog(catalog){
 return {
  ...catalog,
  stores:[],
  products:catalog.products.map(({gallery,printProfiles,printEstimate,license,...product})=>product),
 };
}
