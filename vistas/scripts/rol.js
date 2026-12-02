/* Configurador de Roles FEPADE - compatible con acceso[] y accesoacciones[] */
var tabla;
var rcRequestSeq = 0;
var rc = { modulos: [], acciones: [], acceso: {}, accesoacciones: {}, seleccionado: null, expandidos: {}, cargado: false };

function rcEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
function rcNormal(s) { return String(s || '').normalize ? String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase() : String(s || '').toLowerCase(); }
function rcNombre(m) { return m ? m.nombre : ''; }
function rcCount(m) { return rc.acciones.filter(function(a){return a.modulo === m.id && rc.accesoacciones[a.id];}).length; }
function rcModulo(id) { return rc.modulos.find(function(m){return m.id === id;}); }

function init() {
  $('#formularioregistros').hide();
  listar();
  $('#formulario').on('submit', guardaryeditar);
  $('#rc-buscar').on('input', rcRenderModulos);
  rcCargarAreas();
}
function rcCargarAreas(seleccion) {
  return $.post('../ajax/roles.php?op=selectAreaResponsable', function(html){
    $('#permisoareares').html(html);
    if (seleccion !== undefined) $('#permisoareares').val(String(seleccion));
    $('#permisoareares').selectpicker('refresh');
  });
}
function limpiar() {
  $('#nombrerol,#idrol').val('');
  $('#permiso').val('');
  $('#permisoareares').val('0').selectpicker('refresh');
  $('#rc-buscar').val('');
  rc = { modulos: [], acciones: [], acceso: {}, accesoacciones: {}, seleccionado: null, expandidos: {}, cargado: false };
  $('#rc-modulos').html('<p class="text-muted">Cargando módulos...</p>');
  $('#rc-detalle').html('<p class="text-muted">Seleccioná un módulo.</p>');
  $('#rc-inputs').empty();
  rcResumen();
}
function mostrarform(flag) {
  ++rcRequestSeq;
  if (flag) {
    limpiar();
    $('#listadoregistros').hide();
    $('#formularioregistros').show();
    $('#rc-titulo').text('Nuevo rol');
    $('#btnagregar').hide();
    $('#btnGuardar').prop('disabled', true);
    rcCargar(0);
  } else {
    $('#formularioregistros').hide();
    $('#listadoregistros').show();
    $('#btnagregar').show();
  }
}
function cancelarform() { mostrarform(false); }
function rcCargar(id) {
  var seq = ++rcRequestSeq;
  rc.cargado = false;
  $('#btnGuardar').prop('disabled', true);
  $.ajax({url:'../ajax/roles.php?op=configurador&id='+encodeURIComponent(id),type:'GET',dataType:'json'})
  .done(function(data){
    if (seq !== rcRequestSeq) return;
    if (data.error) { bootbox.alert(data.error); return; }
    rc.modulos = data.modulos || [];
    rc.acciones = data.acciones || [];
    rc.acceso = {}; rc.accesoacciones = {};
    (data.acceso || []).forEach(function(n){rc.acceso[Number(n)] = true;});
    (data.accesoacciones || []).forEach(function(n){rc.accesoacciones[Number(n)] = true;});
    rc.seleccionado = rc.modulos.find(function(m){return m.id === 44;}) ? 44 : (rc.modulos[0] ? rc.modulos[0].id : null);
    rc.cargado = true;
    rcRender();
    $('#btnGuardar').prop('disabled', false);
  }).fail(function(){
    if (seq !== rcRequestSeq) return;
    $('#rc-modulos').html('<p class="text-danger">No fue posible cargar los permisos.</p>');
    bootbox.alert('No se pudieron cargar los permisos. No se guardarán cambios.');
  });
}
function rcRender() { rcRenderModulos(); rcRenderDetalle(); rcInputs(); rcResumen(); }
function rcParent(m) {
  if (!m || !m.padre || m.padre === m.id) return null;
  return rcModulo(m.padre) || null;
}
function rcChildren(id) { return rc.modulos.filter(function(m){return rcParent(m) && rcParent(m).id === id;}); }
function rcAncestors(m) {
  var list = [], seen = {};
  while (m && !seen[m.id]) {
    seen[m.id] = true;
    m = rcParent(m);
    if (m) list.push(m);
  }
  return list;
}
function rcDescendants(id) {
  var found = [], visited = {};
  function walk(pid) {
    rcChildren(pid).forEach(function(m){
      if (visited[m.id]) return;
      visited[m.id] = true;
      found.push(m);
      walk(m.id);
    });
  }
  walk(id);
  return found;
}
function rcCanEnable(m) { return rcAncestors(m).every(function(p){return !!rc.acceso[p.id];}); }
function rcIsRoot(m) { return !rcParent(m); }
function rcSetAccess(m, value) {
  if (value && !rcCanEnable(m)) {
    bootbox.alert('Primero habilitá el módulo padre para configurar este submódulo.');
    return;
  }
  if (value) { rc.acceso[m.id] = true; rcRender(); return; }
  var affected = [m].concat(rcDescendants(m.id));
  var selectedChildren = affected.slice(1).filter(function(x){return !!rc.acceso[x.id];}).length;
  var selectedActions = rc.acciones.filter(function(a){return affected.some(function(x){return x.id === a.modulo;}) && rc.accesoacciones[a.id];}).length;
  function remove() {
    affected.forEach(function(x){delete rc.acceso[x.id];});
    rc.acciones.forEach(function(a){if (affected.some(function(x){return x.id === a.modulo;})) delete rc.accesoacciones[a.id];});
    rcRender();
  }
  if (selectedChildren || selectedActions) {
    rcRender();
    bootbox.confirm('Al deshabilitar «'+rcEsc(m.nombre)+'» también se quitarán '+selectedChildren+' submódulos y '+selectedActions+' acciones asignadas. ¿Continuar?', function(ok){if(ok)remove();});
  } else remove();
}
function rcRenderModulos() {
  if (!rc.cargado) return;
  var term = rcNormal($('#rc-buscar').val().trim());
  var out = '', visited = {};
  function matches(m) {
    var acts = rc.acciones.filter(function(a){return a.modulo === m.id;});
    return rcNormal(m.nombre).includes(term) || acts.some(function(a){return rcNormal(a.nombre+' '+a.descripcion+' '+a.codigo).includes(term);});
  }
  function hasMatch(m, seen) {
    seen = seen || {};
    if (seen[m.id]) return false;
    seen[m.id] = true;
    return matches(m) || rcChildren(m.id).some(function(ch){return hasMatch(ch, seen);});
  }
  function draw(m, level) {
    if (visited[m.id] || (term && !hasMatch(m))) return;
    visited[m.id] = true;
    var parent = rcParent(m), allowed = rcCanEnable(m), on = !!rc.acceso[m.id];
    var acts = rc.acciones.filter(function(a){return a.modulo === m.id;});
    var kids = rcChildren(m.id), expanded = term || rc.expandidos[m.id] !== false;
    var active = m.id === rc.seleccionado ? ' active' : '';
    out += '<div class="rc-tree-row" style="padding-left:'+Math.min(level,5)*18+'px">';
    if (kids.length) out += '<button type="button" class="rc-expand" data-expand="'+m.id+'" aria-label="'+(expanded?'Contraer':'Expandir')+'"><i class="fa fa-chevron-'+(expanded?'down':'right')+'"></i></button>';
    else out += '<span class="rc-expand-placeholder"></span>';
    out += '<button type="button" class="rc-module'+active+'" data-id="'+m.id+'">'+
      '<i class="fa '+(kids.length || m.tipo === 1?'fa-folder':'fa-file-text')+' rc-folder"></i><span class="rc-name">'+rcEsc(m.nombre)+
      '<small>'+(parent?'Submódulo':'Módulo padre')+' · '+(on?'Habilitado':'Sin acceso')+' · '+rcCount(m)+'/'+acts.length+' acciones</small></span></button>'+
      '<input type="checkbox" class="rc-tree-check" data-access="'+m.id+'" '+(on?'checked':'')+' '+(!allowed?'disabled title="Habilitá primero el módulo padre"':'')+' aria-label="Habilitar '+rcEsc(m.nombre)+'"></div>';
    if (expanded) kids.forEach(function(ch){draw(ch, level+1);});
  }
  rc.modulos.filter(rcIsRoot).forEach(function(m){draw(m,0);});
  // Fallback para relaciones antiguas o incompletas.
  rc.modulos.forEach(function(m){if(!visited[m.id] && !term)draw(m,0);});
  $('#rc-modulos').html(out || '<div class="rc-empty">No hay coincidencias.</div>');
  $('#rc-modulos .rc-module').on('click',function(){rc.seleccionado=Number($(this).attr('data-id'));rcRenderModulos();rcRenderDetalle();});
  $('#rc-modulos .rc-expand').on('click',function(){var id=Number($(this).attr('data-expand'));rc.expandidos[id]=rc.expandidos[id]===false;rcRenderModulos();});
  $('#rc-modulos .rc-tree-check').on('change',function(){var m=rcModulo(Number($(this).attr('data-access')));rcSetAccess(m,this.checked);});
}
function rcRenderDetalle() {
  if (!rc.cargado) return;
  var m = rcModulo(rc.seleccionado);
  if (!m) { $('#rc-detalle').html('<p>No hay módulos disponibles.</p>'); return; }
  var enabled = !!rc.acceso[m.id], allowed = rcCanEnable(m);
  var parent = rcParent(m), acciones = rc.acciones.filter(function(a){return a.modulo === m.id;});
  var out = '<div class="rc-hierarchy">'+(parent?'Módulo padre: '+rcEsc(parent.nombre)+' / ':'Módulo principal')+'</div>'+
    '<h4><i class="fa '+(rcChildren(m.id).length?'fa-folder-open':'fa-file-text')+'"></i> '+rcEsc(m.nombre)+'</h4>'+
    '<p class="rc-sub">'+(parent?'Submódulo':'Módulo padre')+' · Configurá el acceso y las acciones de este módulo.</p>'+
    (!allowed?'<div class="alert alert-warning">Primero habilitá el módulo padre para autorizar este submódulo.</div>':'')+
    '<div class="rc-switch"><label><input type="checkbox" id="rc-habilitar" '+(enabled?'checked':'')+' '+(!allowed?'disabled':'')+'> &nbsp; <strong>Permitir acceso al módulo</strong></label></div>'+
    '<div class="rc-actions-toolbar"><strong>Acciones permitidas ('+rcCount(m)+' de '+acciones.length+')</strong>'+
    '<div><button type="button" class="btn btn-default btn-sm" id="rc-todas" '+(!enabled||!allowed?'disabled':'')+'>Todas</button> '+
    '<button type="button" class="btn btn-default btn-sm" id="rc-ninguna" '+(!enabled||!allowed?'disabled':'')+'>Ninguna</button></div></div>';
  if (!acciones.length) out += '<p class="text-muted" style="margin-top:16px">Este módulo no tiene acciones registradas.</p>';
  acciones.forEach(function(a){
    out += '<label class="rc-action"><input type="checkbox" class="rc-check-accion" data-id="'+a.id+'" '+(rc.accesoacciones[a.id]?'checked':'')+' '+(!enabled||!allowed?'disabled':'')+'><span><strong>'+rcEsc(a.nombre)+'</strong>'+
      (a.descripcion?'<small>'+rcEsc(a.descripcion)+'</small>':'')+'<small><code>'+rcEsc(a.codigo)+'</code></small></span></label>';
  });
  $('#rc-detalle').html(out);
  $('#rc-habilitar').on('change',function(){rcSetAccess(m,this.checked);});
  $('#rc-detalle .rc-check-accion').on('change',function(){var id=Number($(this).attr('data-id'));if(this.checked)rc.accesoacciones[id]=true;else delete rc.accesoacciones[id];rcRender();});
  $('#rc-todas').on('click',function(){acciones.forEach(function(a){rc.accesoacciones[a.id]=true;});rcRender();});
  $('#rc-ninguna').on('click',function(){acciones.forEach(function(a){delete rc.accesoacciones[a.id];});rcRender();});
}
function rcInputs() {
  if (!rc.cargado) return;
  var html = '';
  Object.keys(rc.acceso).forEach(function(id){if(rc.acceso[id]) html += '<input type="hidden" name="acceso[]" value="'+Number(id)+'">';});
  Object.keys(rc.accesoacciones).forEach(function(id){if(rc.accesoacciones[id]) html += '<input type="hidden" name="accesoacciones[]" value="'+Number(id)+'">';});
  $('#rc-inputs').html(html);
}
function rcResumen() {
  var m = Object.keys(rc.acceso).filter(function(id){return rc.acceso[id];}).length;
  var a = Object.keys(rc.accesoacciones).filter(function(id){return rc.accesoacciones[id];}).length;
  $('#rc-total-modulos').text(m+' módulos');
  $('#rc-total-acciones').text(a+' acciones');
  $('#rc-resumen').text(m+' módulos habilitados y '+a+' acciones autorizadas.');
}
function listar() {
  tabla = $('#tbllistado').DataTable({responsive:true,processing:true,dom:'Bfrtip',buttons:['copy','excel','print'],
    ajax:{url:'../ajax/roles.php?op=listar',type:'GET',dataType:'json'},destroy:true,pageLength:5,order:[[0,'desc']]});
}
function mostrar(idrol) {
  mostrarform(true);
  $('#rc-titulo').text('Editar rol');
  $('#idrol').val(idrol);
  // Cargar datos y permisos en paralelo. No se habilita Guardar hasta tener permisos.
  $.post('../ajax/roles.php?op=mostrar',{idrol:idrol},function(data){
    if (typeof data === 'string') data = JSON.parse(data);
    $('#nombrerol').val(data.NOMBREROL);
    $('#permiso').val(String(data.PERMISOROL));
    rcCargarAreas(data.PERMISOAREARES);
  },'json').fail(function(){bootbox.alert('No fue posible cargar la información del rol.');$('#btnGuardar').prop('disabled',true);});
  rcCargar(idrol);
}
function guardaryeditar(e) {
  e.preventDefault();
  if (!rc.cargado) return;
  rcInputs();
  var form = $('#formulario')[0];
  if (form.checkValidity && !form.checkValidity()) { form.reportValidity(); return; }
  var modulos = Object.keys(rc.acceso).filter(function(id){return rc.acceso[id];}).length;
  var acciones = Object.keys(rc.accesoacciones).filter(function(id){return rc.accesoacciones[id];}).length;
  bootbox.confirm('¿Guardar este rol con '+modulos+' módulos y '+acciones+' acciones autorizadas?',function(ok){
    if (!ok) return;
    $('#btnGuardar').prop('disabled',true);
    $.ajax({url:'../ajax/roles.php?op=guardaryeditar',type:'POST',data:new FormData(form),contentType:false,processData:false})
    .done(function(msg){
      bootbox.alert(msg);
      if (msg === 'Rol Registrado' || msg === 'Rol Actualizado') {mostrarform(false);tabla.ajax.reload(null,false);}
    }).fail(function(){bootbox.alert('Error de conexión. Verificá si los cambios se guardaron antes de intentar nuevamente.');})
    .always(function(){$('#btnGuardar').prop('disabled',false);});
  });
}
function desactivar(idrol) {bootbox.confirm('¿Desactivar este rol?',function(ok){if(ok) $.post('../ajax/roles.php?op=desactivar',{idrol:idrol},function(msg){bootbox.alert(msg);tabla.ajax.reload(null,false);});});}
function activar(idrol) {bootbox.confirm('¿Activar este rol?',function(ok){if(ok) $.post('../ajax/roles.php?op=activar',{idrol:idrol},function(msg){bootbox.alert(msg);tabla.ajax.reload(null,false);});});}
$(init);
