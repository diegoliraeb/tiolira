// Millimetres, relative to the centre of the model. Filament indices are zero-based here.
export const keychains = [
 {id:'aparecida', label:'Nossa Senhora Aparecida', colors:['#142454','#FFD124','#AE5C2A','#FFEAC7'], ink:1, width:36.36, height:75.77},
 {id:'jesus', label:'Sagrado Coração de Jesus', colors:['#4C291D','#FFBA83','#D41020','#FFF0D5'], ink:3, width:34.38, height:72.71},
 {id:'francisco', label:'São Francisco de Assis', colors:['#382019','#8C4021','#E79B53','#FFE6B4'], ink:3, width:34.38, height:72.98}
];
export const normalizeName = name => name.normalize('NFC').trim().replace(/\s+/gu,' ');
const centerY=-31.5;
const gap=0.135;

function measure(line,font) {
 const letters=[];
 let width=0, bottom=Infinity, top=-Infinity;
 for(const ch of line){
  if(ch===' '){width+=0.34;continue;}
  const glyph=font[ch];
  letters.push({ch,x:width});
  width+=glyph.w+gap;
  bottom=Math.min(bottom,glyph.b);
  top=Math.max(top,glyph.t);
 }
 return {letters,width:width-gap,bottom,top};
}

// Keep a single line and at least 4 mm nominal capitals on the A1, even
// when 10 wide letters would otherwise fit only at a smaller scale.
export const MAX_NAME_LENGTH=10;
export const MIN_PRINT_SIZE=4;
export function keychainLayout(model, input, font) {
 const name=normalizeName(input);
 if(!name || !/[\p{L}\p{N}]/u.test(name))return {error:'empty'};
 if(name.length>MAX_NAME_LENGTH)return {error:'limit'};
 if([...name].some(c=>c!==' '&&!Object.hasOwn(font,c)))return {error:'glyph'};
 const row=measure(name,font);
 const size=Math.min(5.9,(model.width-3.2)/row.width,6.9/(row.top-row.bottom));
 if(size<MIN_PRINT_SIZE)return {error:'long'};
 const y=centerY-(row.top+row.bottom)*size/2;
 const letters=row.letters.map(({ch,x})=>({ch,x:(x-row.width/2)*size,y}));
 return {letters,size};
}
