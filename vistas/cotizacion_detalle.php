<?php

//Activamos el almacenamiento en el buffer

ob_start();

session_start();

if(!isset($_SESSION["nombre"])){

    header("Location: login.html");

}else{

require 'header.php';



if(isset($_SESSION['045DET']) && $_SESSION['045DET']==1){

?>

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

        <li><a href="#">Cotización</a></li>

        <li class="active">Detalle</li>

      </ol>

    </section>

	<section class="content">

		<div class="row">

			<div class="col-md-12">

				<div class="box">

					<div class="box-header with-border">

                        <h1 class="box-title">Detalle de Cotizaciones</h1>

						<div class="box-tools pull-right">

                            <?php

								if(isset($_SESSION['132AGR45']) && $_SESSION['132AGR45']==1){ ?>

									<button id="btnagregar" class="btn btn-success" onclick="mostrarform(true)"><i class="fa fa-plus-circle"></i>  Agregar</button>

							<?php } ?>

                        </div>

					</div>

					<!-- /.box-header-->

					<!-- centro -->

					<div class="panel-body table-reponsive"  id="listadoregistros">

						<div class="row">

							<div class="form-group col-lg-3 col-md-3 col-sm-6 col-xs-12">

								<label>Fecha Inicio:</label> 

								<i class="fa fa-calendar" style="color:#0ce98b8c;"></i>

								<input type="date" class="form-control pull-right" id="bsc_fecha" name="bsc_fecha" min='1890-01-01' max='9999-12-31' value=""/>

							</div>

							<div class="form-group col-lg-4 col-md-4 col-sm-12 col-xs-12">

								<label>Cotizacion:</label>

                                <i class="fa fa-id-card" style="color:#0ce98b8c;"></i>

								<select class="form-control select-picker" name="bsc_cotizacion" id="bsc_cotizacion"  data-live-search="true" required></select>

							</div>

							<div class="form-group col-lg-5 col-md-5 col-sm-12 col-xs-12">

								<label>Acciones:</label><br>

								<div class="btn-group">

									<button class="btn btn-primary" onclick="listar()"><i class="fa fa-search"></i> Buscar</button>

									<button class="btn btn-danger" type="button" onclick="limpiarFiltrosDetalle()" id="btnLimpiarFiltros" name="btnLimpiarFiltros"><i class="fa fa-arrow-circle-left"></i> Limpiar</button>

								</div>

							</div>

						</div>

						
                        <!-- Resumen de detalles disponibles -->

                        <div id="cot-detalle-resumen"
                             class="cot-detalle-resumen">

                            <div class="cot-detalle-indicador">

                                <span>Detalles disponibles</span>

                                <strong id="cot-detalle-total">
                                    ...
                                </strong>

                            </div>

                            <div id="cot-detalle-filtrados"
                                 class="cot-detalle-filtrados"
                                 style="display:none">

                                <span>Resultados de la búsqueda:</span>

                                <strong id="cot-detalle-total-filtrado">
                                    0
                                </strong>

                            </div>

                        </div>


                        <table id="tbllistado" class="table table-striped table-bordered table-condensed table-hover">

						<thead>

							<th>#</th>

							<th>Referencia</th>

							<th>Fecha</th>

							<th>Hora Inicio</th>

							<th>Hora Fin</th>

							<th>Cantidad Participantes</th>

							<th>Estado</th>

							<th>Opciones</th>

						</thead>

						<tbody></tbody>

						<tfoot>

							<th>#</th>

							<th>Referencia</th>

							<th>Fecha</th>

							<th>Hora Inicio</th>

							<th>Hora Fin</th>

							<th>Cantidad Participantes</th>

							<th>Estado</th>

							<th>Opciones</th>

						</tfoot>

						</table>

					</div>

					<div class="panel-body" style="height: auto;" id="formularioregistros">

                        <form name="formulario" id="formulario" method="POST">

                            <div class="form-group col-lg-12 col-md-12 col-sm-12 col-xs-12">

                                <label><strong class="obligado">*</strong>Cotización:</label>

                                <input type="hidden" id="iddetallecot" name="iddetallecot">

								<select id="idcotizacion" name="idcotizacion" class="form-control selectpicker" data-live-search="true" required>

								</select>

                            </div>



                            <!-- Información del Cliente -->

                            <div class="form-group col-lg-12 col-md-12 col-sm-12 col-xs-12">

                                <h2>Información del evento</h2>                             

                            </div>



							<div class="form-group col-lg-6 col-md-6 col-sm-12 col-xs-12">

                                <label><strong class="obligado">*</strong>Cantidad de participantes:</label>

                                <input type="number" class="form-control" id="cantpar" name="cantpar" placeholder="Cantidad de personas esperadas" required/>

                            </div>

                           

							<div class="form-group col-lg-6 col-md-6 col-sm-4 col-xs-12">							

                                <label><strong class="obligado">*</strong>Fecha: <i class="fa fa-calendar"></i> </label>                                                                                       

                                <input type="date" class="form-control pull-right" id="fechacot" name="fechacot" placeholder="dd/mm/aaaa" required/>

                            </div>                          

                            <div  class="form-group col-lg-4 col-md-4 col-sm-4 col-xs-6">

			                  <label><strong class="obligado">*</strong>Hora Inicio:  <i class="fa fa-clock-o"></i></label>

							   <input type="time" class="form-control" name="horainicot" id="horainicot" required>

			                 </div>

			                <div  class="form-group col-lg-4 col-md-4 col-sm-4 col-xs-6">

			                  <label><strong class="obligado">*</strong>Hora Fin: <i class="fa fa-clock-o"></i></label>

							  <input type="time" class="form-control" name="horafincot" id="horafincot" required>

						    </div>

							<div  class="form-group col-lg-4 col-md-4 col-sm-4 col-xs-6">

			                  <label>Duración: <i class="fa fa-clock-o"></i></label>

							  <input type="time" class="form-control" name="duracion" id="duracion" readonly>

						    </div>

							<!-- Insumos del evento -->

                            <div id="seccion_insumos" style="display:none;">
                            
                                <div class="form-group col-lg-12 col-md-12 col-sm-12 col-xs-12">
                            
                                    <div id="catalogo-insumos">
                            
                                        <div class="ci-contenedor">
                            
                                            <!-- Encabezado -->
                            
                                            <div class="ci-encabezado">
                            
                                                <h3>
                                                    <i class="fa fa-list-alt"></i>
                                                    Insumos del evento
                                                </h3>
                            
                                                <div class="ci-descripcion"
                                                     id="ci-informacion">
                            
                                                    Seleccione los insumos necesarios
                                                    para el evento.
                            
                                                </div>
                            
                                            </div>
                            
                                            <!-- Buscador y filtros -->
                            
                                            <div class="ci-herramientas">
                            
                                                <div class="ci-buscador">
                            
                                                    <i class="fa fa-search"></i>
                            
                                                    <input
                                                        type="search"
                                                        id="ci-busqueda"
                                                        autocomplete="off"
                                                        placeholder="Buscar insumos por nombre o ID..."
                                                        aria-label="Buscar insumos"
                                                    >
                            
                                                </div>
                            
                                                <label class="ci-filtro">
                            
                                                    <input
                                                        type="checkbox"
                                                        id="ci-seleccionados"
                                                    >
                            
                                                    Solo seleccionados
                            
                                                </label>
                            
                                                <button
                                                    type="button"
                                                    class="btn btn-default"
                                                    id="ci-recargar"
                                                    title="Actualizar catálogo"
                                                >
                            
                                                    <i class="fa fa-refresh"></i>
                            
                                                </button>
                            
                                            </div>
                            
                                            <!-- Categorías e insumos -->
                            
                                            <div class="ci-layout">
                            
                                                <div
                                                    class="ci-categorias"
                                                    id="ci-categorias"
                                                ></div>
                            
                                                <div class="ci-contenido">
                            
                                                    <h4
                                                        class="ci-titulo-resultados"
                                                        id="ci-titulo-resultados"
                                                    >
                            
                                                        Insumos disponibles
                            
                                                    </h4>
                            
                                                    <div
                                                        class="ci-resultados-info"
                                                        id="ci-resultados-info"
                                                    ></div>
                            
                                                    <div
                                                        class="ci-listado"
                                                        id="ci-listado"
                                                    ></div>
                            
                                                </div>
                            
                                            </div>
                            
                                            <!-- Resumen económico -->
                            
                                            <div class="ci-resumen">
                            
                                                <h4>
                            
                                                    <i class="fa fa-calculator"></i>
                            
                                                    Resumen económico
                            
                                                </h4>
                            
                                                <div id="ci-resumen"></div>
                            
                                                <div class="ci-total">
                            
                                                    <div>
                            
                                                        <strong>Total del detalle</strong>
                            
                                                        <div
                                                            class="ci-descripcion"
                                                            id="ci-total-seleccionados"
                                                        >
                            
                                                            0 insumos registrados
                            
                                                        </div>
                            
                                                    </div>
                            
                                                    <div
                                                        class="ci-total-importe"
                                                        id="ci-total"
                                                    >
                            
                                                        $0.00
                            
                                                    </div>
                            
                                                </div>
                            
                                                <div
                                                    class="ci-estado"
                                                    id="ci-estado"
                                                    role="status"
                                                    aria-live="polite"
                                                ></div>
                            
                                            </div>
                            
                                        </div>
                            
                                    </div>
                            
                                </div>
                            
                            </div>



                            <div class="form-group col-lg-12 col-md-12 col-sm-12 col-xs-12">

								<button class="btn btn-primary" type="submit" id="btnGuardar" name="btnGuardar">

									<i class="fa fa-save"></i> Guardar

								</button>

								<button class="btn btn-danger" type="button" onclick="cancelarform()" id="btnCancelar" name="btnCancelar">

									<i class="fa fa-arrow-circle-left"></i> Cancelar

								</button>

								<div class="box-tools pull-right" id="seccion_preview">

									<button class="btn btn-info" type="button" onclick="vistaPrevia()" id="btnVistaPrevia" name="btnVistaPrevia" >

										<i class="fa fa-eye"></i> Vista previa

									</button>

								</div>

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

<script>

    // Captura el idcotizacion de la URL si existe

    var idCotizacionSeleccionada = "<?php echo isset($_GET['idcotizacionnew']) ? $_GET['idcotizacionnew'] : ''; ?>";

</script>

<script type="text/javascript" src="../librerias/bootstrap-select/js/bootstrap-select.js"></script>

<script type="text/javascript" src="../librerias/plugins/jQueryUI/jquery-ui.js"></script>

<link
    rel="stylesheet"
    href="css/catalogo_insumos.css?v=20261201"
>

<script
    type="text/javascript"
    src="scripts/catalogo_insumos.js?v=20261201.2"
></script>


<link rel="stylesheet"
      href="css/cotizaciones.css?v=20261201.6">

<link rel="stylesheet"
      href="css/cotizacion_detalle.css?v=20261201.7">

<script type="text/javascript"
        src="scripts/cotizacion_detalle.js?v=20261201.7"></script>


<?php

}

ob_end_flush();

?>



