// Cálculo de precios. Sin DOM ni almacenamiento: se puede probar con Node.
function prep(cfg,inp){
  const r=cfg.rubros[inp.rubro]||cfg.rubros[0];
  const ri=cfg.cond==='ri';
  const iva=r.iva/100;
  const costo=inp.costo;
  // Monotributo: el IVA de la compra es un costo. Responsable Inscripto: se recupera, el costo es el neto.
  const costoBase=ri?(inp.incluyeIva?costo/(1+iva):costo):(inp.incluyeIva?costo:costo*(1+iva));
  const fletePct=inp.fleteOn?(inp.fletePct??cfg.flete.pct):0;
  const flete=costoBase*fletePct/100;
  const g=(inp.ganPct??r.g)/100;
  return {ri,iva,s:ri?1/(1+iva):1,costoBase,flete,costoTotal:costoBase+flete,g};
}
function costoPorcion(w){
  const kg=w.base==='pieza'?w.precio/w.peso:w.precio;
  const util=1-(w.merma||0)/100;
  if(!(kg>0)||!(util>0)||!(w.gramos>0)) return NaN;
  return kg/util*w.gramos/1000;
}
function escalar(Pref,gref,g,step){
  const P=Pref/gref*g;
  return step>0?Math.ceil(P/step-1e-9)*step:P;
}
function coef(b,cfg,m){
  const comEff=m.com/100*(1+(b.ri?0:cfg.ivaCom/100));
  const iibb=cfg.iibb.modo==='porc'?cfg.iibb.pct/100:0;
  const cheque=(cfg.cheque.on&&m.banco)?cfg.cheque.pct/100:0;
  const fin=m.dias/30*cfg.costoDinero/100;
  const gastos=cfg.gastosPct/100, tasas=cfg.tasasPct/100;
  return {comEff,iibb,cheque,fin,gastos,tasas,a:b.s*(1-iibb-gastos-tasas)-comEff-cheque-fin};
}
function priceFor(b,cfg,m){
  const c=coef(b,cfg,m);
  const rec=cfg.margenTipo==='recargo';
  const den=rec?c.a:c.a-b.g*b.s;
  if(!(den>0)) return null;
  let P=(rec?b.costoTotal*(1+b.g):b.costoTotal)/den;
  const st=cfg.redondeo;
  if(st>0) P=Math.ceil(P/st-1e-9)*st;
  return P;
}
function breakdown(b,cfg,m,P){
  const c=coef(b,cfg,m);
  const net=P*b.s;
  const ganancia=P*c.a-b.costoTotal;
  return {net,ivaVenta:P-net,comision:P*c.comEff,iibb:net*c.iibb,tasas:net*c.tasas,gastos:net*c.gastos,
    cheque:P*c.cheque,espera:P*c.fin,ganancia,sobreCosto:b.costoTotal>0?ganancia/b.costoTotal:0};
}

if(typeof module!=='undefined') module.exports={prep,costoPorcion,escalar,coef,priceFor,breakdown};
