<?php
//Activamos el almacenamiento en el buffer
ob_start();
session_start();
if(!isset($_SESSION["nombre"])){
    header("Location: login.html");
}else{
require 'header.php';

if(isset($_SESSION['032ROL']) && $_SESSION['032ROL']==1){
?>
<style>
.rc-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:18px}.rc-heading h3,.rc-heading h4{margin:0 0 5px;font-weight:700;color:#203044}.rc-heading p{margin:0;color:#657589}.rc-card{background:#fff;border:1px solid #e0e7ee;border-radius:12px;padding:22px;margin-bottom:18px;box-shadow:0 2px 8px rgba(30,45,65,.04)}.rc-card>h4{font-weight:700;margin:0 0 18px}.rc-info{background:#f3f8f6;border-left:3px solid #009c58;border-radius:6px;padding:12px 15px;color:#3b4a57}.rc-info p{margin:6px 0 0}.rc-stats{display:flex;gap:8px}.rc-stats span{background:#eef7f2;color:#087344;border-radius:20px;padding:6px 10px;font-size:12px;font-weight:700}.rc-layout{display:grid;grid-template-columns:minmax(240px,34%) minmax(0,1fr);border:1px solid #e3e9ef;border-radius:10px;overflow:hidden;min-height:430px}.rc-sidebar{background:#f8fafc;border-right:1px solid #e3e9ef;padding:16px}.rc-sidebar label{font-size:12px;color:#586a7a}.rc-module-list{max-height:480px;overflow:auto;margin-top:12px}.rc-module{display:flex;align-items:center;gap:10px;width:100%;border:1px solid transparent;background:transparent;padding:12px 10px;text-align:left;border-radius:8px;margin-bottom:5px;cursor:pointer;color:#273c50}.rc-module:hover,.rc-module.active{background:#e6f4ec;border-color:#c3e7d3}.rc-module .rc-name{font-weight:600;flex:1}.rc-module small{display:block;color:#738292;font-weight:400}.rc-module .rc-dot{width:9px;height:9px;border-radius:50%;background:#cad4de}.rc-module .rc-dot.on{background:#00a65a}.rc-detail{padding:22px;min-width:0}.rc-detail h4{margin:0;font-weight:700}.rc-detail .rc-sub{color:#657589;margin:6px 0 20px}.rc-switch{padding:14px;background:#f4f8fb;border-radius:8px;margin-bottom:18px}.rc-switch label{margin:0;cursor:pointer}.rc-action{display:flex;gap:12px;align-items:flex-start;padding:11px 0;border-bottom:1px solid #edf1f5;cursor:pointer;font-weight:400}.rc-action input{margin-top:4px}.rc-action strong{display:block;color:#28394c}.rc-action small{display:block;color:#657589;margin-top:3px}.rc-action code{color:#466273;background:#f0f3f6}.rc-actions-toolbar{display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap}.rc-footer{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;background:#f6f9fb;border:1px solid #e3e9ef;padding:16px 20px;border-radius:10px}.rc-footer p{margin:4px 0 0;color:#607083}.rc-empty{padding:18px;color:#667}.rc-group-label{font-size:11px;text-transform:uppercase;color:#6d7e8e;font-weight:700;margin:16px 8px 6px}@media(max-width:800px){.rc-layout{grid-template-columns:1fr}.rc-sidebar{border-right:0;border-bottom:1px solid #e3e9ef}.rc-module-list{max-height:220px}.rc-detail{padding:16px}}
.rc-tree-row{display:flex;align-items:center;gap:5px;margin-bottom:4px}.rc-tree-row .rc-module{flex:1;min-width:0;margin:0;padding:9px 6px}.rc-expand{border:0;background:transparent;width:22px;flex-shrink:0;color:#607083}.rc-expand-placeholder{width:22px;flex-shrink:0}.rc-tree-check{flex-shrink:0;margin:0 5px 0 0!important;cursor:pointer}.rc-tree-check:disabled{cursor:not-allowed}.rc-folder{color:#527b9c}.rc-hierarchy{font-size:12px;color:#657589;margin-bottom:8px}.rc-tree-row .rc-name{overflow-wrap:anywhere}
</style>
<!--CONTENIDO-->
<!-- Content Wrapper. Contains page content -->
<div class="content-wrapper">
	<!-- Main content -->
	<section class="content-header">
      <h1>        
        <small></small>
      </h1>
      <ol class="breadcrumb">
        <li><a href="#"><i class="fa fa-dashboard"></i> Menú</a></li>
        <li><a href="#">Usuarios</a></li>
        <li class="active">Usuarios</li>
      </ol>
    </section>
	<section class="content">
		<div class="row">
			<div class="col-md-12">
				<div class="box">
					<div class="box-header with-border">
						<h1 class="box-title">Roles 
							<?php
								if(isset($_SESSION['088AGR32']) && $_SESSION['088AGR32']==1){ ?>
									<button id="btnagregar" class="btn btn-success" onclick="mostrarform(true)" data-toggle="tooltip" data-placement="top" title="Agregar Roles"> <i class="fa fa-plus-circle"></i> Agregar</button></h1>
							<?php } ?>
						</h1>
                        <div class="box-tools pull-right"></div>
					</div>
					<!-- /.box-header-->
					<!-- centro -->
					<div class="panel-body table-reponsive"  id="listadoregistros">
						<table id="tbllistado" class="table table-striped table-bordered table-condensed table-hover">
						<thead>
							<th>Rol</th>
                            <th>Modulos</th>
							<th>Estado</th>
							<th>Opciones</th>
                        </thead>
						<tbody></tbody>
						<tfoot>
							<th>Rol</th>
                            <th>Modulos</th>
							<th>Estado</th>
							<th>Opciones</th>
                        </tfoot>
						</table>
					</div>
                    <div class="panel-body" id="formularioregistros" style="display:none">
                      <form name="formulario" id="formulario" method="POST">
                        <input type="hidden" id="idrol" name="idrol">
                        <div class="rc-heading">
                          <div><h3 id="rc-titulo">Configurar rol</h3><p>Definí el alcance y luego habilitá cada módulo con sus acciones.</p></div>
                          <button type="button" class="btn btn-default" onclick="cancelarform()"><i class="fa fa-arrow-left"></i> Volver</button>
                        </div>
                        <div class="rc-card">
                          <h4><i class="fa fa-id-card-o"></i> Información general</h4>
                          <div class="row">
                            <div class="form-group col-md-4"><label for="nombrerol">Nombre del rol (*)</label><input class="form-control" type="text" id="nombrerol" name="nombrerol" maxlength="255" required></div>
                            <div class="form-group col-md-4"><label for="permiso">Alcance de los datos (*)</label>
                              <select class="form-control" id="permiso" name="permiso" required>
                                <option value="">-- Seleccionar alcance --</option>
                                <option value="0">1 - Acceso Datos Usuario</option>
                                <option value="2">2 - Acceso Datos Organización</option>
                                <option value="1">3 - Acceso Datos Total</option>
                              </select></div>
                            <div class="form-group col-md-4"><label for="permisoareares">Área responsable (*)</label>
                              <select class="form-control selectpicker" data-live-search="true" id="permisoareares" name="permisoareares" required></select>
                            </div>
                          </div>
                          <div class="rc-info"><strong>¿Qué significa el alcance?</strong>
                            <p><b>Acceso Datos Usuario:</b> permite acceder solo a los registros propios.</p>
                            <p><b>Acceso Datos Organización:</b> permite acceder a todos los registros creados por usuarios de una misma organización.</p>
                            <p><b>Acceso Datos Total:</b> permite acceder a todos los registros creados por cualquier usuario y organización.</p>
                            <p><b>Área responsable:</b> seleccioná un área específica o <b>0 - Todas</b> para no restringir por área.</p>
                          </div>
                        </div>
                        <div class="rc-card">
                          <div class="rc-heading"><div><h4><i class="fa fa-shield"></i> Accesos por módulo</h4><p>Habilitá un módulo padre para configurar sus submódulos y las acciones de cada uno.</p></div>
                            <div class="rc-stats"><span id="rc-total-modulos">0 módulos</span><span id="rc-total-acciones">0 acciones</span></div>
                          </div>
                          <div class="rc-layout">
                            <div class="rc-sidebar">
                              <label for="rc-buscar">Buscar módulo o acción</label>
                              <input type="search" class="form-control" id="rc-buscar" placeholder="Ej. cotizaciones, eliminación...">
                              <div class="rc-module-list" id="rc-modulos"><p class="text-muted">Cargando módulos...</p></div>
                            </div>
                            <div class="rc-detail">
                              <div id="rc-detalle"><p class="text-muted">Seleccioná un módulo para configurar sus accesos.</p></div>
                            </div>
                          </div>
                          <div id="rc-inputs" style="display:none"></div>
                        </div>
                        <div class="rc-footer">
                          <div><strong>Resumen de permisos</strong><p id="rc-resumen">Cargando configuración...</p></div>
                          <div><button type="button" class="btn btn-default" onclick="cancelarform()">Cancelar</button>
                          <button type="submit" class="btn btn-success" id="btnGuardar"><i class="fa fa-save"></i> Guardar configuración</button></div>
                        </div>
                      </form>
                    </div>
					<!-- Fin centro -->
				</div><!-- /.box -->
			</div><!-- /.col -->
		</div><!-- /.row -->
	</section><!-- /.content -->

</div><!-- /.content-wrapper -->
<!--Fin-Contenido-->
<?php
}else{
    require 'noacceso.php';
}
require 'footer.php';
?>
<script type="text/javascript" src="scripts/rol.js" ></script>
<?php
}
ob_end_flush();
?>