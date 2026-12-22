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
    mediosPago:async()=>dato(await db().from('medio_pago').select('id,nombre,es_efectivo,es_fiado').eq('activo',true).order('id')),
    ventasTurno:async turno=>dato(await db().from('venta').select('id,creada_en,pago(medio_id,importe),venta_item(cantidad,producto(*))').eq('turno_id',turno).is('anulada_en',null).order('creada_en',{ascending:false})),
    registrarVenta:async v=>dato(await db().rpc('registrar_venta',{p_id:v.id,p_turno:v.turno,p_items:v.items,p_pagos:v.pagos,p_creada_en:v.creada_en,p_cliente:v.cliente||null,p_diferida:!!v.diferida})),
    anularVenta:async(id,motivo)=>dato(await db().rpc('anular_venta',{p_id:id,p_motivo:motivo})),
    // El costo llega solo si el usuario es dueño (lo filtra la base).
    productos:async()=>dato(await db().from('producto').select('*,producto_costo(costo)').order('nombre')),
    salidasTurno:async turno=>dato(await db().from('movimiento_caja').select('id,importe,motivo,fecha').eq('turno_id',turno).order('fecha')),
    registrarSalida:async(turno,importe,motivo)=>dato(await db().from('movimiento_caja').insert({turno_id:turno,importe,motivo})),
    cerrarTurno:async(turno,contado)=>dato(await db().rpc('cerrar_turno',{p_turno:turno,p_contado:contado})),
    resumenTurno:async turno=>dato(await db().from('resumen_turno').select('medio_id,esperado,contado,diferencia').eq('turno_id',turno)),
    actualizarPrecios:async d=>dato(await db().rpc('actualizar_precios',d)),
    historial:async()=>dato(await db().rpc('historial_turnos',{p_limite:60})),
    clientes:async()=>dato(await db().from('saldo_cliente').select('*').order('nombre')),
    movimientosCliente:async c=>dato(await db().from('fiado_mov').select('id,importe,fecha,medio_id').eq('cliente_id',c).order('fecha',{ascending:false}).limit(30)),
    guardarCliente:async(nombre,telefono)=>dato(await db().rpc('guardar_cliente',{p_nombre:nombre,p_telefono:telefono})),
    cobrarFiado:async d=>dato(await db().rpc('cobrar_fiado',d)),
    cobrosTurno:async turno=>dato(await db().from('fiado_mov').select('medio_id,importe').eq('turno_id',turno).not('medio_id','is',null)).map(c=>({medio_id:c.medio_id,importe:-c.importe})),
    masVendidos:async()=>dato(await db().rpc('mas_vendidos')),
    guardarProducto:async d=>dato(await db().rpc('guardar_producto',d)),
    moverStock:async(producto,cantidad,motivo)=>dato(await db().rpc('mover_stock',{p_producto:producto,p_cantidad:cantidad,p_motivo:motivo})),
    panel:async dias=>dato(await db().rpc('panel',{p_dias:dias}))
  };
})();
