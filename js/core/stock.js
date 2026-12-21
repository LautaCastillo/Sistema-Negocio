// Cantidades: la coma o el punto son siempre decimales (hasta 3). No usar parseNum, que lee "0.250" como 250.
function aCantidad(texto,unidad,conSigno=false){
  const s=String(texto??'').trim().replace(',','.');
  if(!/^-?\d+(\.\d{1,3})?$/.test(s)) return null;
  const n=Number(s);
  if(n===0||(n<0&&!conSigno)||(unidad==='unidad'&&!Number.isInteger(n))) return null;
  return n;
}
// En el mostrador, lo que va por kilo se anota en gramos enteros; se guarda en kilos.
function cantidadVenta(texto,unidad){
  if(unidad!=='kg') return aCantidad(texto,unidad);
  const g=aCantidad(texto,'unidad');
  return g===null?null:g/1000;
}
// Centavos. Se opera en milésimas para redondear igual que la base.
const importeLinea=(precio,cantidad)=>Math.round(precio*Math.round(cantidad*1000)/1000);
// Busca cada palabra en nombre, marca y categoría; el código de barras tiene que ser exacto.
function filtrar(productos,texto){
  const n=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const q=n(texto), palabras=q.split(/\s+/);
  return productos.filter(p=>{
    const donde=n([p.nombre,p.marca,p.categoria].join(' '));
    return palabras.every(w=>donde.includes(w))||(q&&p.codigo===q);
  });
}
const nombreDe=p=>p.marca?p.nombre+' · '+p.marca:p.nombre;
if(typeof module!=='undefined') module.exports={aCantidad,cantidadVenta,importeLinea,filtrar,nombreDe};
