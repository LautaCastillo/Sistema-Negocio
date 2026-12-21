// Único archivo que habla con Supabase. Los errores se lanzan tal como llegan.
const nube=(()=>{
  let cliente=null;
  function db(){
    if(!cliente){
      if(!window.supabase) throw new Error('sin-libreria');
      cliente=window.supabase.createClient(SUPABASE.url,SUPABASE.clave);
    }
    return cliente;
  }
  const dato=({data,error})=>{if(error) throw error;return data};
  return {
    sesion:async()=>dato(await db().auth.getSession()).session,
    ingresar:async(email,password)=>dato(await db().auth.signInWithPassword({email,password})),
    // scope local: cierra la sesión de este dispositivo y no la de los demás.
    salir:async()=>{const {error}=await db().auth.signOut({scope:'local'});if(error) throw error},
    miUsuario:async id=>dato(await db().from('usuario').select('nombre,rol,activo').eq('id',id).maybeSingle()),
    turnoAbierto:async()=>dato(await db().rpc('turno_actual'))[0]||null,
    abrirTurno:async fondo=>dato(await db().from('turno').insert({fondo_inicial:fondo})),
    mediosPago:async()=>dato(await db().from('medio_pago').select('id,nombre,es_efectivo').eq('activo',true).order('id')),
    ventasTurno:async turno=>dato(await db().from('venta').select('id,creada_en,pago(medio_id,importe),venta_item(cantidad,producto(*))').eq('turno_id',turno).is('anulada_en',null).order('creada_en',{ascending:false})),
    registrarVenta:async(id,turno,items,pagos)=>dato(await db().rpc('registrar_venta',{p_id:id,p_turno:turno,p_items:items,p_pagos:pagos,p_creada_en:new Date().toISOString()})),
    anularVenta:async(id,motivo)=>dato(await db().rpc('anular_venta',{p_id:id,p_motivo:motivo})),
    // El costo llega solo si el usuario es dueño (lo filtra la base).
    productos:async()=>dato(await db().from('producto').select('*,producto_costo(costo)').order('nombre')),
    masVendidos:async()=>dato(await db().rpc('mas_vendidos')),
    guardarProducto:async d=>dato(await db().rpc('guardar_producto',d)),
    moverStock:async(producto,cantidad,motivo)=>dato(await db().rpc('mover_stock',{p_producto:producto,p_cantidad:cantidad,p_motivo:motivo})),
    panel:async dias=>dato(await db().rpc('panel',{p_dias:dias}))
  };
})();
