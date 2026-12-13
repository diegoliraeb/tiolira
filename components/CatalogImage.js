import {catalogImageSrcSet,catalogImageUrl} from '../lib/catalog-image.mjs';

export default function CatalogImage({src,width=640,sizes,...props}){
 return <img {...props} width={width} src={catalogImageUrl(src,width)} srcSet={catalogImageSrcSet(src)} sizes={sizes}/>;
}
