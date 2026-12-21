// Valores iniciales (de ejemplo): se cambian desde la pantalla Configuración.
const DEFAULTS={
  nombre:'Kiosco Gloria',
  cond:'ns',
  rubros:[
    {n:'Comestibles',iva:21,g:25},{n:'Fiambrería',iva:21,g:25},{n:'Bebidas',iva:21,g:25},
    {n:'Bebidas alcohólicas',iva:21,g:30},{n:'Limpieza',iva:21,g:30},{n:'Higiene y perfumería',iva:21,g:35},
    {n:'Librería',iva:21,g:40},{n:'Regalería',iva:21,g:60},{n:'Bisutería',iva:21,g:80},
    {n:'Alimentos básicos (IVA reducido)',iva:10.5,g:20},{n:'Libros y diarios (exentos)',iva:0,g:25}
  ],
  iibb:{modo:'porc',pct:3.6},
  tasasPct:0, gastosPct:0,
  cheque:{on:false,pct:0.6},
  ivaCom:21, costoDinero:2,
  medios:[
    {id:'efectivo',n:'Efectivo',com:0,dias:0,banco:false,on:true},
    {id:'transf',n:'Transferencia o QR con saldo',com:0.8,dias:0,banco:true,on:true},
    {id:'deb0',n:'Débito (al instante)',com:1.35,dias:0,banco:true,on:true},
    {id:'deb2',n:'Débito (a 1 o 2 días)',com:0.85,dias:2,banco:true,on:true},
    {id:'cred0',n:'Crédito (al instante)',com:5.99,dias:0,banco:true,on:true},
    {id:'cred5',n:'Crédito (a 5 días)',com:5.19,dias:5,banco:true,on:true},
    {id:'cred10',n:'Crédito (a 10 días)',com:4.19,dias:10,banco:true,on:true}
  ],
  flete:{pct:5},
  margenTipo:'recargo', precioModo:'medio', refMedio:'deb0', redondeo:10, pin:''
};

if(typeof module!=='undefined') module.exports={DEFAULTS};
