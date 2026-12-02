<?php



ini_set('display_errors', 0);

ini_set('display_startup_errors', 0);

error_reporting(E_ALL);



session_start();

// Validar que exista una sesión autenticada.
if (
    empty($_SESSION['login']) ||
    !isset($_SESSION['permiso']) ||
    !isset($_SESSION['idorgeje'])
) {
    http_response_code(401);

    error_log(
        '[COTIZADOR_SESION] Operación bloqueada por sesión inválida. ' .
        'Operación: ' . ($_GET['op'] ?? 'No especificada')
    );

    exit('Su sesión ha expirado. Por favor, vuelva a iniciar sesión.');
}

// Generar token de protección para eliminación lógica.
if (empty($_SESSION['csrf_eliminacion'])) {
    $_SESSION['csrf_eliminacion'] = bin2hex(random_bytes(32));
}




use PHPMailer\PHPMailer\PHPMailer;

use PHPMailer\PHPMailer\Exception;

// Librería para validación real de teléfonos internacionales

use libphonenumber\PhoneNumberUtil;

use libphonenumber\PhoneNumberFormat;

use libphonenumber\NumberParseException;



require_once "../librerias/PHPMailer/src/Exception.php";

require_once "../librerias/PHPMailer/src/PHPMailer.php";

require_once "../librerias/PHPMailer/src/SMTP.php";



// Cargar autoload de Composer para libphonenumber

require_once "../vendor/autoload.php";



require_once "../modelos/Cotizacion.php";



$cotizacion= new Cotizacion();





function normalizarTelefonoEntrada($telefono) {

    $telefono = trim((string)$telefono);



    // Quita espacios, guiones, paréntesis y puntos

    $telefono = preg_replace('/[\s\-\(\)\.]+/', '', $telefono);



    // Convierte 00 inicial en +

    if (strpos($telefono, '00') === 0) {

        $telefono = '+' . substr($telefono, 2);

    }



    // Deja solo un + al inicio y números en el resto

    if (strpos($telefono, '+') === 0) {

        $telefono = '+' . preg_replace('/\D+/', '', substr($telefono, 1));

    } else {

        $telefono = preg_replace('/\D+/', '', $telefono);

    }



    return $telefono;

}



function validarYFormatearTelefonoInternacional($telefono) {

    $telefono = normalizarTelefonoEntrada($telefono);



    // Para validación real por país sin selector de país,

    // exigimos prefijo internacional con +

    if ($telefono === '' || strpos($telefono, '+') !== 0) {

        return [

            'ok' => false,

            'mensaje' => 'Debe ingresar el teléfono en formato internacional, por ejemplo: +50371234567'

        ];

    }



    try {

        $phoneUtil = PhoneNumberUtil::getInstance();

        $numeroProto = $phoneUtil->parse($telefono, null);



        if (!$phoneUtil->isValidNumber($numeroProto)) {

            return [

                'ok' => false,

                'mensaje' => 'El número de teléfono no es válido para su país.'

            ];

        }



        // Guardamos en formato E.164

        $telefonoFormateado = $phoneUtil->format($numeroProto, PhoneNumberFormat::E164);



        return [

            'ok' => true,

            'telefono' => $telefonoFormateado

        ];

    } catch (NumberParseException $e) {

        return [

            'ok' => false,

            'mensaje' => 'No se pudo interpretar el número de teléfono. Use formato internacional, por ejemplo: +50371234567'

        ];

    } catch (Exception $e) {

        return [

            'ok' => false,

            'mensaje' => 'Ocurrió un error al validar el teléfono.'

        ];

    }

}





//Variables del form



$idcotizacion	        =isset($_POST["idcotizacion"])?limpiarCadena($_POST["idcotizacion"]):"";



$codreferencia		=isset($_POST["codreferencia"])?limpiarCadena($_POST["codreferencia"]):"";



$exentacot = isset($_POST["exentacot"]) ? limpiarCadena($_POST["exentacot"]) : "0";



$cli_nrc            =isset($_POST["cli_nrc"])?limpiarCadena($_POST["cli_nrc"]):"";



$cli_empresa	    =isset($_POST["cli_empresa"])?limpiarCadena($_POST["cli_empresa"]):"";



$cli_contacto       =isset($_POST["cli_contacto"])?limpiarCadena($_POST["cli_contacto"]):""; 



$cli_telefono       =isset($_POST["cli_telefono"])?limpiarCadena($_POST["cli_telefono"]):""; 



$cli_email		    =isset($_POST["cli_email"])?limpiarCadena($_POST["cli_email"]):"";



$tipoevento	        =isset($_POST["tipoevento"])?limpiarCadena($_POST["tipoevento"]):"";



$tipoalquiler       =isset($_POST["tipoalquiler"])?limpiarCadena($_POST["tipoalquiler"]):""; 



$descripcion_cot            =isset($_POST["descripcion_cot"])?limpiarCadena($_POST["descripcion_cot"]):"";







//Variables de sesión



$usuario           =$_SESSION["login"];



$permisorol     = $_SESSION["permiso"];



$idorgeje       = $_SESSION["idorgeje"];



$ip= $_SERVER["REMOTE_ADDR"];







//validando Acción Agregar detalle



if(isset($_SESSION["128AGR44"])&&$_SESSION["128AGR44"]==1){



    $btn_stl_agdet = "style='display: block;'"; 



} else {



    $btn_stl_agdet = "style='display: none;'"; 



}







//validando Acción Editar



if(isset($_SESSION["129EDI44"])&&$_SESSION["129EDI44"]==1){



    $btn_stl_edi = "style='display: block;'"; 



} else {



    $btn_stl_edi = "style='display: none;'"; 



}







//validando Acción Ver 



if(isset($_SESSION["126VER44"])&&$_SESSION["126VER44"]==1){



    $btn_stl_ver = "style='display: block;'"; 



} else {



    $btn_stl_ver = "style='display: none;'"; 



}



//validando Acción cambiar estado



if(isset($_SESSION["130CAM44"])&&$_SESSION["130CAM44"]==1){



    $btn_stl_camb_estado = "style='display: block;'"; 



} else {



    $btn_stl_camb_estado = "style='display: none;'"; 



}



//validando Acción ver pipeline (timeline)

if(isset($_SESSION["137VER44"]) && $_SESSION["137VER44"]==1){

    $btn_stl_pipeline = "style='display: block;'";

} else {

    $btn_stl_pipeline = "style='display: none;'";

}






function notificarEliminacionCotizacion($evento, $idSolicitud)
{
    global $cotizacion;
    try {
        require_once '../config/EmailHelper.php';
        $datos = $cotizacion->datosNotificacionEliminacion((int)$idSolicitud);
        if (!$datos) throw new \RuntimeException('Solicitud sin datos de notificación');
        if ($evento === 'SOLICITADA') {
            $datos['destinatarios'] = $cotizacion->correosRevisoresEliminacion();
            if (!$datos['destinatarios']) {
                error_log('[CORREO_ELIMINACION] No existen revisores con permiso 142VER44');
                return;
            }
        } else {
            $email = (string)($datos['email_solicitante'] ?? '');
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                error_log('[CORREO_ELIMINACION] Solicitante sin correo válido para solicitud ' . (int)$idSolicitud);
                return;
            }
            $datos['destinatarios'] = [$email];
        }
        if (!enviarNotificacionEliminacion($evento, $datos)) {
            error_log('[CORREO_ELIMINACION] Falló envío de ' . $evento . ' para solicitud ' . (int)$idSolicitud);
        }
    } catch (\Throwable $e) {
        error_log('[CORREO_ELIMINACION] ' . $e->getMessage());
    }
}

switch ($_GET["op"]) {







    case 'generarCodigoReferencia':



        // Año actual que se debe mostrar en el código

        $year = date("Y");



        // Obtener el número REF[#] más alto

        $sql = "

            SELECT 

                MAX(

                    CAST(REPLACE(SUBSTRING_INDEX(CODREFERENCIA, '-', 1), 'REF', '') AS UNSIGNED)

                ) AS ultimo_ref

            FROM cot_cotizaciones

        ";



        $result = $conexion->query($sql);

        $row = $result->fetch_assoc();



        // Si no hay registros aún, empezar en 1

        $correlativo = ($row['ultimo_ref']) ? $row['ultimo_ref'] + 1 : 1;



        // Guardamos correlativo provisional

        $_SESSION['correlativo_cotizacion'] = $correlativo;



        // Iniciales del usuario logueado

        $usuario = $_SESSION['login'];

        $iniciales = strtoupper(substr($usuario, 0, 2));



        // Código referencia base (esperando tipo de alquiler)

        $codigo = "REF".$correlativo."-".$iniciales."-".$year."-AL";



        echo $codigo;



    break;



    



    case 'guardaryeditar':



        $validacionTelefono = validarYFormatearTelefonoInternacional($cli_telefono);



        if (!$validacionTelefono['ok']) {

            echo $validacionTelefono['mensaje'];

            break;

        }



        // Reemplazamos el valor original por el valor ya validado y normalizado

        $cli_telefono = $validacionTelefono['telefono'];



        if (empty($idcotizacion)) {



            $rspta = $cotizacion->insertar(

                $idcotizacion,

                $codreferencia,

                $cli_nrc,

                $cli_empresa,

                $cli_contacto,

                $cli_telefono,

                $cli_email,

                $tipoevento,

                $tipoalquiler,

                $exentacot,

                $descripcion_cot,

                $usuario,

                $ip,

                $idorgeje

            );



            echo $rspta;



        } else {
            if (!$cotizacion->cotizacionActiva((int)$idcotizacion)) {
                echo 'Cotización no disponible.';
                break;
            }

            $rspta = $cotizacion->editar(

                $idcotizacion,

                $codreferencia,

                $cli_nrc,

                $cli_empresa,

                $cli_contacto,

                $cli_telefono,

                $cli_email,

                $tipoevento,

                $tipoalquiler,

                $exentacot,

                $descripcion_cot

            );



            if ($rspta) {

                echo "Cotizacion Actualizada";

            } else {

                echo "La cotizacion no se pudo actualizar";

            }

        }



    break;







    
    // =========================================================
    // SOLICITUDES DE ELIMINACION LOGICA
    // =========================================================

    case 'permisos_eliminacion':
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        if (empty($_SESSION['login']) || (int)($_SESSION['044COT'] ?? 0) !== 1) {
            http_response_code(403);
            echo json_encode(['ok' => false, 'mensaje' => 'Acceso denegado']);
            break;
        }
        echo json_encode([
            'ok' => true,
            'solicitar' => (int)($_SESSION['141SOL44'] ?? 0) === 1,
            'revisar' => (int)($_SESSION['142VER44'] ?? 0) === 1
        ]);
    break;

    case 'solicitar_eliminacion':

        header('Content-Type: application/json; charset=utf-8');

        $usuarioSolicitud = $_SESSION['login'] ?? '';
        // Los permisos se resuelven por acción asignada, no por número de rol.

        if (
            $usuarioSolicitud === '' ||
            (!isset($_SESSION['044COT']) || (int)$_SESSION['044COT'] !== 1) ||
            (int)($_SESSION['141SOL44'] ?? 0) !== 1
        ) {
            http_response_code(403);
            echo json_encode([
                'ok' => false,
                'mensaje' => 'Usuario no autorizado'
            ]);
            break;
        }

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode([
                'ok' => false,
                'mensaje' => 'Método no permitido'
            ]);
            break;
        }

        if (
            empty($_SESSION['csrf_eliminacion']) ||
            !hash_equals(
                $_SESSION['csrf_eliminacion'],
                (string) ($_POST['csrf_token'] ?? '')
            )
        ) {
            http_response_code(403);
            echo json_encode([
                'ok' => false,
                'mensaje' => 'Token de seguridad inválido'
            ]);
            break;
        }

        try {
            $idSolicitud = $cotizacion->solicitarEliminacion(
                (int) ($_POST['idcotizacion'] ?? 0),
                (string) ($_POST['motivo'] ?? ''),
                $usuarioSolicitud
            );

            notificarEliminacionCotizacion('SOLICITADA', $idSolicitud);

            echo json_encode([
                'ok' => true,
                'mensaje' => 'Solicitud registrada correctamente',
                'id_solicitud' => $idSolicitud
            ]);

        } catch (Throwable $e) {
            error_log('[ELIMINACION_LOGICA] ' . $e->getMessage());

            echo json_encode([
                'ok' => false,
                'mensaje' => 'No se pudo registrar la solicitud'
            ]);
        }

    break;


    case 'listar_solicitudes_eliminacion':

        header('Content-Type: application/json; charset=utf-8');

        $usuarioSolicitud = $_SESSION['login'] ?? '';
        // Los permisos se resuelven por acción asignada, no por número de rol.

        if (
            $usuarioSolicitud === '' ||
            (int)($_SESSION['044COT'] ?? 0) !== 1 ||
            (int)($_SESSION['142VER44'] ?? 0) !== 1
        ) {
            http_response_code(403);
            echo json_encode([
                'ok' => false,
                'mensaje' => 'Acceso denegado'
            ]);
            break;
        }

        try {
            $resultado = $cotizacion->listarSolicitudesEliminacion();

            if (!$resultado) {
                throw new Exception('Error consultando solicitudes');
            }

            $solicitudes = [];

            while ($fila = $resultado->fetch_assoc()) {
                $solicitudes[] = $fila;
            }

            echo json_encode([
                'ok' => true,
                'data' => $solicitudes
            ], JSON_UNESCAPED_UNICODE);

        } catch (Throwable $e) {
            error_log('[ELIMINACION_LOGICA] ' . $e->getMessage());

            echo json_encode([
                'ok' => false,
                'mensaje' => 'No se pudieron consultar las solicitudes'
            ]);
        }

    break;


    case 'revisar_solicitud_eliminacion':

        header('Content-Type: application/json; charset=utf-8');

        $usuarioSolicitud = $_SESSION['login'] ?? '';
        // Los permisos se resuelven por acción asignada, no por número de rol.

        if (
            $usuarioSolicitud === '' ||
            (int)($_SESSION['044COT'] ?? 0) !== 1 ||
            (int)($_SESSION['142VER44'] ?? 0) !== 1
        ) {
            http_response_code(403);
            echo json_encode([
                'ok' => false,
                'mensaje' => 'No tiene permisos para revisar solicitudes'
            ]);
            break;
        }

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode([
                'ok' => false,
                'mensaje' => 'Método no permitido'
            ]);
            break;
        }

        if (
            empty($_SESSION['csrf_eliminacion']) ||
            !hash_equals(
                $_SESSION['csrf_eliminacion'],
                (string) ($_POST['csrf_token'] ?? '')
            )
        ) {
            http_response_code(403);
            echo json_encode([
                'ok' => false,
                'mensaje' => 'Token de seguridad inválido'
            ]);
            break;
        }

        try {
            $cotizacion->revisarSolicitudEliminacion(
                (int) ($_POST['id_solicitud'] ?? 0),
                (string) ($_POST['decision'] ?? ''),
                $usuarioSolicitud,
                (string) ($_POST['observacion'] ?? '')
            );

            $decisionCorreo = strtoupper(trim((string)($_POST['decision'] ?? '')));
            notificarEliminacionCotizacion($decisionCorreo, (int)($_POST['id_solicitud'] ?? 0));

            echo json_encode([
                'ok' => true,
                'mensaje' => 'Solicitud revisada correctamente'
            ]);

        } catch (Throwable $e) {

            error_log(
                '[ELIMINACION_LOGICA] ' . $e->getMessage()
            );
        
            $mensajesPermitidos = [
        
                'No puede revisar su propia solicitud' =>
                    'No puede revisar una solicitud de eliminación ' .
                    'realizada por usted mismo. La solicitud debe ' .
                    'ser revisada por otro usuario autorizado.',
        
                'La solicitud ya fue revisada' =>
                    'Esta solicitud ya fue revisada por otro usuario.',
        
                'Cotización no disponible' =>
                    'La cotización ya no se encuentra disponible.',
        
                'Solicitud no encontrada' =>
                    'No se encontró la solicitud de eliminación.',
        
                'Debe indicar el motivo del rechazo' =>
                    'Debe indicar el motivo por el cual rechaza ' .
                    'la solicitud.',
        
                'Decisión inválida' =>
                    'La decisión seleccionada no es válida.'
        
            ];
        
            $mensaje = $mensajesPermitidos[$e->getMessage()]
                ?? 'No se pudo revisar la solicitud. ' .
                   'Por favor, intente nuevamente.';
        
            echo json_encode([
        
                'ok' => false,
        
                'mensaje' => $mensaje
        
            ], JSON_UNESCAPED_UNICODE);
        
        }

    break;

    case 'eliminar':



        $rspta=false; // Ruta de eliminación física deshabilitada definitivamente.



        echo $rspta?"¡cotizacion Eliminada!":"cotizacion no se pudo eliminar";



    break;



        



    case 'mostrar':



        if (!$cotizacion->cotizacionActiva((int)$idcotizacion)) {
            http_response_code(404);
            echo json_encode(null);
            break;
        }
        $rspta=$cotizacion->mostrar($idcotizacion);



        //Codificar el resultado utilizando json



        echo json_encode($rspta);		



    break;







    case 'listar':
    case 'exportar_listado':
        $esExportacion = ($_GET['op'] === 'exportar_listado');
        $draw = max(0, (int)($_GET['draw'] ?? 0));
        try {
            if (empty($_SESSION['login']) || !isset($_SESSION['044COT']) || (int)$_SESSION['044COT'] !== 1) {
                http_response_code(403);
                throw new Exception('Acceso denegado');
            }
            $busqueda = (string)($_GET['search']['value'] ?? $_GET['buscar'] ?? '');
            $columna = (int)($_GET['order'][0]['column'] ?? $_GET['columna'] ?? 0);
            $direccion = (string)($_GET['order'][0]['dir'] ?? $_GET['direccion'] ?? 'desc');
            $resultado = $cotizacion->listarPaginado(
                (int)($_GET['start'] ?? 0),
                (int)($_GET['length'] ?? 10),
                $busqueda,
                $columna,
                $direccion,
                $esExportacion,
                (string)($_GET['estado_filtro'] ?? '')
            );

            $encabezados = [
                'ID', 'Referencia', 'Empresa', 'Contacto', 'Teléfono', 'Correo',
                'Tipo evento', 'Tipo alquiler', 'Usuario', 'Fecha', 'Estado'
            ];
            $filasExportacion = [];
            $data = [];
            foreach ($resultado['filas'] as $reg) {
                $fecha = !empty($reg['FECHAREGCOT'])
                    ? date('d-m-Y', strtotime($reg['FECHAREGCOT'])) : '';
                $valores = [
                    $reg['IDCOTIZACION'], $reg['CODREFERENCIA'], $reg['EMPRESA'],
                    $reg['NOMBRECONTACTO'], $reg['TELCONTACTO'], $reg['CORREOCONTACTO'],
                    $reg['NOMBRETIPOEVENTO'], $reg['NOMBRETIPOALQUILER'],
                    $reg['USURECOT'], $fecha, $reg['NOMBREESTADOCOT']
                ];
                if ($esExportacion) {
                    $filasExportacion[] = $valores;
                    continue;
                }
                $id = (int)$reg['IDCOTIZACION'];
                $estado = (int)$reg['ESTADOCOT'];
                $telefono = htmlspecialchars((string)$reg['TELCONTACTO'], ENT_QUOTES, 'UTF-8');
                $correo = htmlspecialchars((string)$reg['CORREOCONTACTO'], ENT_QUOTES, 'UTF-8');
                $botones = '<div class="btn-group btn-group-sm" style="display:flex;">'
                    . '<button '.$btn_stl_agdet.' class="btn btn-info" onclick="agregardetalle('.$id.')" title="Agregar Detalle"><i class="fa fa-plus"></i></button>'
                    . '<button '.$btn_stl_edi.' class="btn btn-warning" onclick="mostrar('.$id.')" title="Editar Información"><i class="fa fa-pencil"></i></button>'
                    . '<button '.$btn_stl_camb_estado.' class="btn btn-primary" onclick="cambiarestado('.$id.', '.$estado.')" title="Cambiar Estado"><i class="fa fa-exchange"></i></button>'
                    . '<button '.$btn_stl_pipeline.' class="btn btn-link" onclick="verTimeline('.$id.')" title="Pipeline de estados"><i class="fa fa-commenting"></i></button>'
                    . ((int)($_SESSION['141SOL44'] ?? 0) === 1
                        ? '<button class="btn btn-danger" onclick="solicitarEliminacionCotizacion('.$id.')" title="Solicitar eliminación"><i class="fa fa-trash-o"></i></button>'
                        : '')
                    . '<button '.$btn_stl_ver.' class="btn btn-success" onclick="vercotizacion('.$id.')" title="Ver cotización"><i class="fa fa-eye"></i></button>'
                    . '</div>';
                $valores[4] = '<a href="tel:'.$telefono.'">'.$telefono.'</a>';
                $valores[5] = '<a href="mailto:'.$correo.'">'.$correo.'</a>';
                $valores[] = $botones;
                $data[] = $valores;
            }

            if ($esExportacion) {
                $formato = (string)($_GET['formato'] ?? 'json');
                if ($formato === 'csv') {
                    header('Content-Type: text/csv; charset=UTF-8');
                    header('Content-Disposition: attachment; filename="cotizaciones_fepade.csv"');
                    header('Cache-Control: no-store');
                    $salida = fopen('php://output', 'w');
                    fwrite($salida, "\xEF\xBB\xBF");
                    fputcsv($salida, $encabezados, ';');
                    foreach ($filasExportacion as $fila) {
                        // Evitar interpretación de fórmulas en hojas de cálculo.
                        foreach ($fila as &$celda) {
                            $celda = (string)($celda ?? '');
                            if (preg_match('/^[\x00-\x20]*[=+@\-]/u', $celda)) $celda = "'" . $celda;
                        }
                        unset($celda);
                        fputcsv($salida, $fila, ';');
                    }
                    fclose($salida);
                } else {
                    header('Content-Type: application/json; charset=utf-8');
                    header('Cache-Control: no-store');
                    
                    echo json_encode([
                        'encabezados' => $encabezados,
                        'filas' => $filasExportacion,
                        'total' => $resultado['filtrados']
                    ], JSON_INVALID_UTF8_SUBSTITUTE);

                }
            } else {
                header('Content-Type: application/json; charset=utf-8');
                echo json_encode([
                    'draw' => $draw,
                    'recordsTotal' => $resultado['total'],
                    'recordsFiltered' => $resultado['filtrados'],
                    'contadores' => $resultado['contadores'],
                    'data' => $data
                ], JSON_INVALID_UTF8_SUBSTITUTE);
            }
        } catch (Throwable $e) {
            error_log('[LISTADO_COTIZACIONES] ' . $e->getMessage());
            if (!headers_sent()) header('Content-Type: application/json; charset=utf-8');
            echo json_encode([
                'draw' => $draw, 'recordsTotal' => 0, 'recordsFiltered' => 0,
                'data' => [], 'error' => 'No fue posible consultar las cotizaciones.'
            ]);
        }
    break;


    case 'listar_estados':



        $rspta = $cotizacion->listarEstados();



        $data = array();







        while ($reg = $rspta->fetch_object()) {



            $data[] = array(



                "id" => $reg->IDESTADOCOT,



                "nombre" => $reg->NOMBREESTADOCOT



            );



        }



        echo json_encode($data);



    break;







    case 'cambiarestado':



        $idcotizacion = isset($_POST['idcotizacion']) ? intval($_POST['idcotizacion']) : 0;

        $estadoNuevo  = isset($_POST['estado']) ? intval($_POST['estado']) : 0;



        $usuario = isset($_SESSION["login"]) ? $_SESSION["login"] : null;

        $rol = isset($_SESSION["idrol"]) ? intval($_SESSION["idrol"]) : 0;



        //Agregamos campos de Observación

        $observaciones = $_POST['observaciones'] ?? null; 

        $idobservacion = isset($_POST['idobservacion']) ? intval($_POST['idobservacion']) : 0;

        $obsTexto = isset($_POST['observacion_texto']) ? trim($_POST['observacion_texto']) : null;



        if ($idcotizacion <= 0 || $estadoNuevo <= 0) {

            echo "Parámetros inválidos";

            exit;

        }



        // 1) Obtener estado actual desde BD (no confiar en el front)

        if (!$cotizacion->cotizacionActiva($idcotizacion)) {
            echo 'Cotización no disponible';
            break;
        }
        $row = $cotizacion->obtenerEstadoActual($idcotizacion);

        if (!$row) {

            echo "Cotización no encontrada";

            exit;

        }

        $estadoActual = intval($row["ESTADOCOT"]);



        // 2) Validar transición permitida (backend)

        if (!$cotizacion->transicionPermitida($estadoActual, $estadoNuevo, $rol)) {

            echo "Transición de estado no permitida";

            exit;

        }



        // Observaciones (puede venir null)

        $observaciones = isset($_POST['observaciones']) ? trim($_POST['observaciones']) : null;



        // Si el estado nuevo es Denegada/Suspendida, la observación es obligatoria

        if (in_array(intval($estadoNuevo), [5,6,7], true)) {



            if ($idobservacion <= 0) {

                echo "Debe seleccionar un motivo de observación.";

                exit;

            }



            $esOtros = $cotizacion->esObservacionOtros($idobservacion);

            if ($esOtros && ($obsTexto === null || $obsTexto === '')) {

                echo "Debe escribir el detalle cuando selecciona 'Otros'.";

                exit;

            }



        } else {

            $idobservacion = null;

            $obsTexto = null;

        }



        // 3) Actualizar estado actual

        $rspta = $cotizacion->cambiarEstado($idcotizacion, $estadoNuevo, null, $idobservacion, $obsTexto);

        if (!$rspta) {

            echo "No se pudo cambiar el estado";

            exit;

        }



        // 4) Insertar historial con fecha real y usuario real

        $okHist = $cotizacion->insertarHistorialEstado($idcotizacion, $estadoNuevo, $usuario);

        if (!$okHist) {

            // No detengo el flujo: ya cambió el estado. Solo log.

            error_log("No se pudo insertar historial: cot=$idcotizacion estado=$estadoNuevo user=$usuario");

        }



        // 5) Lógica de correos (la dejas igual)

        if ($estadoNuevo == 2) {

            require_once "../modelos/Usuario.php";

            require_once "../config/EmailHelper.php";



            $data = $cotizacion->obtenerCodReferencia($idcotizacion);

            $codreferencia = $data['CODREFERENCIA'] ?? '';



            $usuarioM = new Usuario();

            $rolesCorreo = [1, 3];



            $usuarios = $usuarioM->listarPorRoles($rolesCorreo);



            while ($u = $usuarios->fetch_assoc()) {

                $ok = enviarCorreoSupervisor($u['EMAIL'], $idcotizacion, $codreferencia);

                if (!$ok) {

                    error_log("No se pudo enviar correo a: " . $u['EMAIL']);

                }

            }

        }

        if ($estadoNuevo == 3) {

            require_once "../modelos/Usuario.php";
            require_once "../config/EmailHelper.php";

            $vendedor = $cotizacion->obtenerCorreoVendedor($idcotizacion);

            if (!empty($vendedor['EMAIL'])) {

                enviarCorreoVendedor(
                    $vendedor['EMAIL'],
                    $idcotizacion,
                    $vendedor['CODREFERENCIA']
                );

            }

            $usuarioM = new Usuario();

            $rolesCorreo = [1]; // Administradores

            $usuariosAdmin = $usuarioM->listarPorRoles($rolesCorreo);

            while ($admin = $usuariosAdmin->fetch_assoc()) {

                if (!empty($admin['EMAIL'])) {

                    enviarCorreoVendedor(
                        $admin['EMAIL'],
                        $idcotizacion,
                        $vendedor['CODREFERENCIA']
                    );

                }

            }
        }



        echo "Estado actualizado correctamente";

    break;



    case 'listar_observaciones':



        // Si quieres validar permiso para ver/usar observaciones, aquí puedes hacerlo.

        // Normalmente no hace falta, porque solo se usa en el modal de denegación/suspensión.

        // if(!isset($_SESSION["XXX"]) || $_SESSION["XXX"] != 1){ ... }



        $rspta = $cotizacion->listarObservaciones();



        $data = array();

        while ($reg = $rspta->fetch_object()) {

            $data[] = array(

                "id"    => intval($reg->IDOBSERVACION),

                "nombre"=> $reg->NOMBREOBSERVACION,

                "otros" => intval($reg->ES_OTROS)

            );

        }



        echo json_encode($data);

    break;



    case 'timeline':



        $idcotizacion = intval($_GET['idcotizacion'] ?? 0);



        // validar permiso del botón

        if(!isset($_SESSION["137VER44"]) || $_SESSION["137VER44"] != 1){

            echo json_encode(["success" => false, "message" => "No tiene permisos para ver el pipeline."]);

            exit;

        }



        if ($idcotizacion <= 0) {

            echo json_encode(["success" => false, "message" => "Parámetros inválidos"]);

            exit;

        }



        if (!$cotizacion->cotizacionActiva($idcotizacion)) {
            http_response_code(404);
            echo json_encode(['success'=>false,'message'=>'Cotización no disponible']);
            break;
        }
        $rspta = $cotizacion->obtenerTimeline($idcotizacion);



        $data = [];

        while ($row = $rspta->fetch_assoc()){

            $data[] = $row;

        }



        echo json_encode(["success" => true, "data" => $data]);

    break;



	



	case 'selectTipoEvento':



        $rspta=$cotizacion->selectTipoEvento();



		echo '<option value="">--Seleccione un tipo--</option>';



        while ($reg = $rspta->fetch_object()) {



            echo '<option value='.$reg->IDTIPOEVENTO.'>'.$reg->NOMBRETIPOEVENTO.'</option>';



        }



	break;







    case 'selTipoAlquiler':



        $rspta=$cotizacion->selTipoAlquiler();



		echo '<option value="">--Seleccione una tipo--</option>';



        while ($reg = $rspta->fetch_object()) {



            echo '<option value='.$reg->IDTIPOALQUILER.'>'.$reg->NOMBRETIPOALQUILER.'</option>';



        }



	break;







    case 'vercotizacion':



        $idcotizacion = (int)($_POST['idcotizacion'] ?? 0);
        if (!$cotizacion->cotizacionActiva($idcotizacion)) {
            http_response_code(404);
            echo json_encode(['success'=>false,'message'=>'Cotización no disponible']);
            break;
        }







        // Obtener el tipo de alquiler de la cotización



        $rspta = $cotizacion->obtenerTipoAlquiler($idcotizacion);







        if ($rspta) {



            $tipoalquiler = $rspta['IDTIPOALQUILER'];







            // Definimos la URL según el tipo



            if ($tipoalquiler == 1) {



                $url = "../vistas/reportes/cotizacion_auditorio_final_preview.php?idcotizacion=".$idcotizacion;



            } elseif ($tipoalquiler == 2) {



                $url = "../vistas/reportes/cotizacion_sala_final_preview.php?idcotizacion=".$idcotizacion;



            } else {



                $url = ""; // No aplica



            }







            echo json_encode(["success" => true, "url" => $url]);



        } else {



            echo json_encode(["success" => false, "message" => "No se encontró la cotización."]);



        }



    break;



}



?>