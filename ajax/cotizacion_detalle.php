<?php

session_start();

if (
    empty($_SESSION["login"]) ||
    !isset($_SESSION["permiso"]) ||
    !isset($_SESSION["idorgeje"])
) {
    http_response_code(401);

    exit(
        "Su sesión ha expirado. " .
        "Por favor, vuelva a iniciar sesión."
    );
}

if ((int) ($_SESSION["045DET"] ?? 0) !== 1) {
    http_response_code(403);

    exit("No tiene permisos para acceder a este módulo.");
}

require_once "../modelos/Cotizacion_detalle.php";



$detalle= new Cotizacion_detalle();



//Datos del formulario

$iddetallecot     =isset($_POST["iddetallecot"])?limpiarCadena($_POST["iddetallecot"]):"";

$idcotizacion        =isset($_POST["idcotizacion"])?limpiarCadena($_POST["idcotizacion"]):"";

$cantpar         =isset($_POST["cantpar"])?limpiarCadena($_POST["cantpar"]):"";

$fechacot         =isset($_POST["fechacot"])?limpiarCadena($_POST["fechacot"]):"";

$horainicot       =isset($_POST["horainicot"])?limpiarCadena($_POST["horainicot"]):"";

$horafincot       =isset($_POST["horafincot"])?limpiarCadena($_POST["horafincot"]):"";

$duracion        =isset($_POST["duracion"])?limpiarCadena($_POST["duracion"]):"";



//Datos de sesión

$usuario        = $_SESSION["login"];

$permisorol     = $_SESSION["permiso"];

$idorgeje       = $_SESSION["idorgeje"];

$ip= $_SERVER["REMOTE_ADDR"];



//validando Acción Ver

if(isset($_SESSION["131VER45"])&&$_SESSION["131VER45"]==1){

    $btn_stl_ver = "style='display: block;'"; 

} else {

    $btn_stl_ver = "style='display: none;'"; 

}

//validando Acción Editar

if(isset($_SESSION["133EDI45"])&&$_SESSION["133EDI45"]==1){

    $btn_stl_edi = "style='display: block;'"; 

} else {

    $btn_stl_edi = "style='display: none;'"; 

}



//validando Acción Eliminar

if(isset($_SESSION["134ELI45"])&&$_SESSION["134ELI45"]==1){

    $btn_stl_elim = "style='display: block;'"; 

} else {

    $btn_stl_elim = "style='display: none;'"; 

}



//validando Acción Activar

if(isset($_SESSION["135ACT45"])&&$_SESSION["135ACT45"]==1){

    $btn_stl_act = "style='display: block;'"; 

} else {

    $btn_stl_act = "style='display: none;'"; 

}



//validando Acción Desactivar

if(isset($_SESSION["136DES45"])&&$_SESSION["136DES45"]==1){

    $btn_stl_desact = "style='display: block;'"; 

} else {

    $btn_stl_desact = "style='display: none;'"; 

}


$operacion = $_GET["op"] ?? "";

$permisosOperacion = [
    "guardaryeditar" => empty($iddetallecot)
        ? "132AGR45"
        : "133EDI45",

    "mostrar" => "133EDI45",
    "activar" => "135ACT45",
    "desactivar" => "136DES45",
    "listarInsumosPorTipo" => "133EDI45",
    "guardarInsumo" => "133EDI45",
    "eliminarInsumo" => "133EDI45",
    "listarCatalogoInsumos" => "133EDI45",
];

if (isset($permisosOperacion[$operacion])) {

    $permisoRequerido = $permisosOperacion[$operacion];

    if ((int) ($_SESSION[$permisoRequerido] ?? 0) !== 1) {

        http_response_code(403);

        exit("No tiene permisos para realizar esta operación.");
    }
}

$operacionesDetalle = [
    "mostrar",
    "activar",
    "desactivar",
    "listarInsumosPorTipo",
    "guardarInsumo",
    "eliminarInsumo"
];

if (in_array($operacion, $operacionesDetalle, true)) {

    if (!$detalle->detalleDisponible($iddetallecot)) {

        http_response_code(404);

        exit("El detalle de cotización no está disponible.");
    }
}

if ($operacion === "guardaryeditar") {

    if (!$detalle->cotizacionDisponible($idcotizacion)) {

        http_response_code(404);

        exit("La cotización no está disponible.");
    }

    if (
        !empty($iddetallecot) &&
        !$detalle->detalleDisponible($iddetallecot)
    ) {

        http_response_code(404);

        exit("El detalle de cotización no está disponible.");
    }
}

switch ($_GET["op"]) {

    case 'guardaryeditar':

        header(
            "Content-Type: application/json; charset=utf-8"
        );
    
        try {
    
            $esNuevo = empty($iddetallecot);
    
            $idValido = filter_var(
                $idcotizacion,
                FILTER_VALIDATE_INT,
                ["options" => ["min_range" => 1]]
            );
    
            if ($idValido === false) {
                throw new \InvalidArgumentException(
                    "Seleccione una cotización válida."
                );
            }
    
            if (!$esNuevo && filter_var(
                $iddetallecot,
                FILTER_VALIDATE_INT,
                ["options" => ["min_range" => 1]]
            ) === false) {
                throw new \InvalidArgumentException(
                    "El detalle seleccionado no es válido."
                );
            }
    
            $datos = $detalle->validarEncabezado(
                $cantpar,
                $fechacot,
                $horainicot,
                $horafincot
            );
    
            if ($esNuevo) {
    
                $nuevoId = $detalle->insertar(
                    $idcotizacion,
                    $datos["cantpar"],
                    $datos["fechacot"],
                    $datos["horainicot"],
                    $datos["horafincot"],
                    $datos["duracion"],
                    $idorgeje,
                    $ip,
                    $usuario
                );
    
                if (!$nuevoId) {
                    throw new \RuntimeException(
                        "No se pudo registrar el detalle."
                    );
                }
    
                $iddetallecot = (int) $nuevoId;
    
            } else {
    
                $resultado = $detalle->editar(
                    $iddetallecot,
                    $idcotizacion,
                    $datos["cantpar"],
                    $datos["fechacot"],
                    $datos["horainicot"],
                    $datos["horafincot"],
                    $datos["duracion"]
                );
    
                if (!$resultado) {
                    throw new \RuntimeException(
                        "No se pudo actualizar el detalle."
                    );
                }
            }
    
            echo json_encode([
    
                "ok" => true,
    
                "nuevo" => $esNuevo,
    
                "iddetallecot" => (int) $iddetallecot,
    
                "idcotizacion" => (int) $idcotizacion,
    
                "duracion" => $datos["duracion"],
    
                "puedeAgregarInsumos" =>
                    (int) ($_SESSION["133EDI45"] ?? 0) === 1,
    
                "mensaje" => $esNuevo
                    ? "El detalle se ha registrado correctamente."
                    : "El detalle se ha actualizado correctamente."
    
            ], JSON_UNESCAPED_UNICODE);
    
        } catch (\InvalidArgumentException $e) {
    
            http_response_code(422);
    
            echo json_encode([
                "ok" => false,
                "mensaje" => $e->getMessage()
            ], JSON_UNESCAPED_UNICODE);
    
        } catch (\Throwable $e) {
    
            error_log(
                "[COTIZADOR_DETALLE_GUARDAR] " .
                $e->getMessage()
            );
    
            http_response_code(500);
    
            echo json_encode([
                "ok" => false,
                "mensaje" =>
                    "No se pudo guardar el detalle. " .
                    "Verifique su disponibilidad e intente nuevamente."
            ], JSON_UNESCAPED_UNICODE);
        }
    
    break;

    //Se agregó opción eliminar

    /*case 'eliminar':

        $rspta=$detalle->eliminar($iddetallecot);

        echo $rspta?"Detalle de cotizacion Eliminada!":"El Detalle de cotizacion no se pudo eliminar.";

    break;*/



    case 'mostrar':

        $rspta=$detalle->mostrar($iddetallecot);

        //Codificar el resultado utilizando json

        echo json_encode($rspta);

    break;



    case 'desactivar':

        $rspta=$detalle->desactivar($iddetallecot);

        echo $rspta?"Detalle de cotizacion Desactivada":"Detalle de cotizacion no se pudo desactivar";

    break;



    case 'activar':

        $rspta=$detalle->activar($iddetallecot);

        echo $rspta?"Detalle de cotizacion Activada":"Detalle de cotizacion no se pudo activar";

    break;



    case 'listar':

        header("Content-Type: application/json; charset=utf-8");
    
        $draw = max(
            0,
            (int) (
                $_REQUEST["draw"] ??
                $_REQUEST["sEcho"] ??
                1
            )
        );
    
        try {
    
            $fecha = trim(
                (string) ($_REQUEST["fecha"] ?? "")
            );
    
            $cotizacion = trim(
                (string) ($_REQUEST["cotizacion"] ?? "")
            );
    
            $resultado = $detalle->listar(
                $fecha,
                $cotizacion,
                $_REQUEST
            );
    
            $rspta = $resultado["registros"];
    
            $data = [];
    
            while ($reg = $rspta->fetch_object()) {
    
                $id = (int) $reg->IDDETALLECOT;
    
                $activo = (int) $reg->ESTADOCOT === 1;
    
                $referencia = htmlspecialchars(
                    (string) $reg->CODREFERENCIA,
                    ENT_QUOTES,
                    "UTF-8"
                );
    
                $estado = $activo
                    ? '<span class="label bg-green">Activada</span>'
                    : '<span class="label bg-red">Desactivada</span>';
    
                $acciones = '
                    <div class="btn-group btn-group-sm"
                         style="display:flex;">';
    
                // Vista previa.
                if ((int) ($_SESSION["131VER45"] ?? 0) === 1) {
    
                    $acciones .= '
                        <button
                            class="btn btn-info"
                            type="button"
                            onclick="verdetalle(' . $id . ')"
                            title="Ver detalle">
                            <i class="fa fa-eye"></i>
                        </button>';
                }
    
                // Editar.
                if ((int) ($_SESSION["133EDI45"] ?? 0) === 1) {
    
                    $acciones .= '
                        <button
                            class="btn btn-warning"
                            type="button"
                            onclick="mostrar(' . $id . ')"
                            title="Editar información">
                            <i class="fa fa-pencil"></i>
                        </button>';
                }
    
                // Desactivar.
                if (
                    $activo &&
                    (int) ($_SESSION["136DES45"] ?? 0) === 1
                ) {
    
                    $acciones .= '
                        <button
                            class="btn btn-danger"
                            type="button"
                            onclick="desactivar(' . $id . ')"
                            title="Desactivar detalle">
                            <i class="fa fa-close"></i>
                        </button>';
                }
    
                // Activar.
                if (
                    !$activo &&
                    (int) ($_SESSION["135ACT45"] ?? 0) === 1
                ) {
    
                    $acciones .= '
                        <button
                            class="btn btn-primary"
                            type="button"
                            onclick="activar(' . $id . ')"
                            title="Activar detalle">
                            <i class="fa fa-check"></i>
                        </button>';
                }
    
                $acciones .= '</div>';
    
                $data[] = [
                    "0" => $id,
                    "1" => $referencia,
                    "2" => $reg->FECHACOT,
                    "3" => $reg->HORAINICOT,
                    "4" => $reg->HORAFINCOT,
                    "5" => $reg->CANTIDADCOT,
                    "6" => $estado,
                    "7" => $acciones
                ];
            }
    
            // Compatibilidad con versiones antiguas
            // y modernas de DataTables.
            echo json_encode([
                "draw" => $draw,
                "recordsTotal" => $resultado["total"],
                "recordsFiltered" => $resultado["filtrado"],
                "data" => $data,
    
                "sEcho" => $draw,
                "iTotalRecords" => $resultado["total"],
                "iTotalDisplayRecords" => $resultado["filtrado"],
                "aaData" => $data
            ], JSON_UNESCAPED_UNICODE);
    
        } catch (\Throwable $e) {
    
            error_log(
                "[COTIZADOR_DETALLE_LISTAR] " .
                $e->getMessage()
            );
    
            $mensaje = $e instanceof \InvalidArgumentException
                ? $e->getMessage()
                : "No se pudo cargar el listado de detalles.";
    
            echo json_encode([
                "draw" => $draw,
                "recordsTotal" => 0,
                "recordsFiltered" => 0,
                "data" => [],
    
                "sEcho" => $draw,
                "iTotalRecords" => 0,
                "iTotalDisplayRecords" => 0,
                "aaData" => [],
    
                "error" => $mensaje
            ], JSON_UNESCAPED_UNICODE);
        }
    
    break;



	case 'selectCotizacion':

        $rspta=$detalle->selectCotizacion();

		echo '<option value="">-- Seleccione una cotización --</option>';

        while ($reg = $rspta->fetch_object()) {

            echo '<option value='.$reg->IDCOTIZACION.'>'.$reg->CODREFERENCIA.' - '.$reg->EMPRESA.' - '.$reg->NOMBRETIPOEVENTO.'</option>';

        }

    break;

    case 'listarCatalogoInsumos':

        header(
            "Content-Type: application/json; charset=utf-8"
        );
    
        header(
            "Cache-Control: no-store, no-cache, must-revalidate"
        );
    
        try {
    
            $idDetalle = filter_var(
                $_POST["iddetallecot"] ?? null,
                FILTER_VALIDATE_INT,
                ["options" => ["min_range" => 1]]
            );
    
            if (!$idDetalle) {
    
                http_response_code(422);
    
                echo json_encode([
                    "ok" => false,
                    "mensaje" =>
                        "Seleccione un detalle válido."
                ], JSON_UNESCAPED_UNICODE);
    
                break;
            }
    
            if (!$detalle->detalleDisponible($idDetalle)) {
    
                http_response_code(404);
    
                echo json_encode([
                    "ok" => false,
                    "mensaje" =>
                        "El detalle de cotización no está disponible."
                ], JSON_UNESCAPED_UNICODE);
    
                break;
            }
    
            $catalogo =
                $detalle->listarCatalogoInsumosDetalle(
                    $idDetalle
                );
    
            echo json_encode([
                "ok" => true,
                "data" => $catalogo
            ], JSON_UNESCAPED_UNICODE);
    
        } catch (\Throwable $e) {
    
            error_log(
                "[COTIZADOR_CATALOGO_INSUMOS] " .
                $e->getMessage()
            );
    
            http_response_code(500);
    
            echo json_encode([
                "ok" => false,
                "mensaje" =>
                    "No se pudo cargar el catálogo de insumos."
            ], JSON_UNESCAPED_UNICODE);
        }
    
    break;


    case 'listarTiposInsumos':

        $rspta = $detalle->listarTiposInsumos();

        $data = array();

        while ($reg = $rspta->fetch_object()) {

            $data[] = array(

                "id" => $reg->IDTIPOINSUMO,

                "nombre" => $reg->NOMBRETIPOINSUMO

            );

        }

        echo json_encode($data);

    break;



    case 'listarInsumosPorTipo':

        $idtipoinsumo = $_POST['idtipoinsumo'];

        $iddetallecot = $_POST['iddetallecot'];

        $rspta = $detalle->listarInsumosPorTipoConDetalle($idtipoinsumo, $iddetallecot);



        $columns = [];

        $rows = [];

        while ($reg = $rspta->fetch_assoc()) {

            // Detectar solo columnas con datos no nulos

            if (empty($columns)) {

                foreach ($reg as $key => $val) {

                    if (
                        !is_null($val) &&
                        $key !== "PRECIO_REGISTRADO"
                    ) {
                        $columns[] = $key;
                    }

                }

            }

            $row = [];

            foreach ($columns as $col) {

                $row[$col] = $reg[$col];

            }
            
            $row["PRECIO_REGISTRADO"] = $reg["PRECIO_REGISTRADO"];
            $rows[] = $row;

        }

        echo json_encode(["columns" => $columns, "data" => $rows]);

    break;



    case 'guardarInsumo':

        $iddetallecot = (int) ($_POST['iddetallecot'] ?? 0);
        $idinsumo = (int) ($_POST['idinsumo'] ?? 0);
    
        $cantidad = $_POST['cantidad'] ?? null;
        $precio = $_POST['precio'] ?? null;
        $total = $_POST['total'] ?? null;
    
        $rspta = $detalle->guardarInsumo(
            $iddetallecot,
            $idinsumo,
            $cantidad,
            $precio,
            $total
        );
    
        echo $rspta ? "Guardado" : "Error";
    
    break;



    case 'eliminarInsumo':

        $iddetallecot = (int) ($_POST['iddetallecot'] ?? 0);
        $idinsumo = (int) ($_POST['idinsumo'] ?? 0);
    
        $rspta = $detalle->eliminarInsumo(
            $iddetallecot,
            $idinsumo
        );
    
        echo $rspta ? "Eliminado" : "Error";
    
    break;

    

}

?>