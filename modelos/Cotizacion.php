<?php







//Incluimos la conexion a la base de datos



require_once "../config/Conexion.php";







class Cotizacion{



    //Implementar nuestro constructor



    public function __construct()



    {



    }



    //Implementamos un método para insertar registros



    public function insertar($idcotizacion, $codreferencia, $cli_nrc, $cli_empresa, $cli_contacto, $cli_telefono, $cli_email, $tipoevento, $tipoalquiler, $exentacot, $descripcion_cot, $usuario, $ip, $idorgeje) 

    { 

        // usuario y ip (asegúrate que $_SESSION['login'] está definido)

       // No permitir cotizaciones sin usuario autenticado.
        if (
            !isset($_SESSION['login']) ||
            trim((string) $_SESSION['login']) === ''
        ) {
            error_log(
                '[COTIZADOR] Registro bloqueado: usuario de sesión no disponible.'
            );
        
            return false;
        }
        
        $usuario = trim((string) $_SESSION['login']);
        $ip = $_SERVER['REMOTE_ADDR'] ?? '';



        // Consecutivo por año

        $anio = date("Y");



        $ultimo = $this->obtenerUltimoRefPorAnio($anio);



        if ($ultimo && isset($ultimo['CODREFERENCIA'])) {

            $partes = explode("-", $ultimo['CODREFERENCIA']);

            $num = intval(str_replace("REF", "", $partes[0])) + 1;

        } else {

            $num = 1;

        }



        // Iniciales: primeras 2 letras de $usuario

        // Limpiar el nombre de usuario para quedar solo con letras

        $u = preg_replace('/[^A-Za-zÑñ]/u', '', (string)$usuario);

        $u = trim($u);



        if ($u === '') {

            // fallback si por alguna razón $usuario viene vacío

            $ini = 'XX';

        } else {

            $ini = strtoupper(substr($u, 0, 2));

            // si quedó una sola letra, duplicarla (ej: "A" -> "AA")

            if (strlen($ini) === 1) $ini = $ini . $ini;

        }



        // Sufijo SA / AU

        $tipo = ($tipoalquiler == 1) ? "AU" : "SA";



        // Construir CODREFERENCIA inicial

        $codreferencia = "REF{$num}-{$ini}-{$anio}-AL-{$tipo}";



        $mensajeExtra = "";



        // --- Validar solo REF[#] --- //

        $inicioNum = $num;



        while ($this->existeRefNumero($num, $anio)) {

            $num++;

        }



        // Si cambió, informar al usuario

        if ($num != $inicioNum) {

            $codreferencia = "REF{$num}-{$ini}-{$anio}-AL-{$tipo}";

            $mensajeExtra = "El número de referencia ya existía. Se ha registrado como: $codreferencia";

        }



        // === INSERT ===

        $sql = "INSERT INTO cot_cotizaciones(

                CODREFERENCIA, NRC, EMPRESA, NOMBRECONTACTO, TELCONTACTO, CORREOCONTACTO, 

                IDTIPOEVENTO, IDTIPOALQUILER, EXENTACOT, DESCRIPCIONCOT, 

                USURECOT, IPREGCOT, IDORGEJE, FECHAREGCOT, FECHAMODCOT, USUMODCOT

            ) 

            VALUES (

                '$codreferencia', '$cli_nrc', '$cli_empresa', '$cli_contacto', '$cli_telefono', '$cli_email',

                $tipoevento, $tipoalquiler, '$exentacot', '$descripcion_cot',

                '$usuario', '$ip', '$idorgeje', NOW(), NOW(), '$usuario'

            )";



        $resultado = ejecutarConsulta($sql);



        // Devolver mensaje final

        if ($resultado) {

            if ($mensajeExtra != "") {

                return "Cotización registrada.\n$mensajeExtra";

            } else {

                return "Cotización registrada con éxito.";

            }

        }



        return "La cotización no se pudo registrar.";

    }



    public function existeCodRef($cod) {

        $sql = "SELECT IDCOTIZACION FROM cot_cotizaciones WHERE CODREFERENCIA = '$cod' LIMIT 1";

        return ejecutarConsultaSimpleFila($sql);

    }



    public function existeRefNumero($num, $anio) {

        $sql = "SELECT 1 

                FROM cot_cotizaciones 

                WHERE CODREFERENCIA LIKE 'REF{$num}-%-$anio-%'

                LIMIT 1";

        return ejecutarConsultaSimpleFila($sql);

    }



    public function obtenerUltimoRefPorAnio($anio) {

        $sql = "SELECT CODREFERENCIA

                FROM cot_cotizaciones

                WHERE CODREFERENCIA LIKE '%-$anio-%'

                ORDER BY IDCOTIZACION DESC

                LIMIT 1";



        return ejecutarConsultaSimpleFila($sql);

    }



    //Implementamos un método para editar registros



    public function editar($idcotizacion,$codreferencia,$cli_nrc,$cli_empresa,$cli_contacto,$cli_telefono,$cli_email,$tipoevento,$tipoalquiler,$exentacot,$descripcion_cot){ 



            $usuario = $_SESSION["login"];	



        	$sql="UPDATE cot_cotizaciones SET CODREFERENCIA='$codreferencia',



                               NRC='$cli_nrc', 						   



							   EMPRESA='$cli_empresa',



							   NOMBRECONTACTO='$cli_contacto',



							   TELCONTACTO='$cli_telefono',



							   CORREOCONTACTO='$cli_email',							   							 



							   IDTIPOEVENTO=$tipoevento,



							   IDTIPOALQUILER=$tipoalquiler,

                               

                               EXENTACOT = '$exentacot',



                               DESCRIPCIONCOT='$descripcion_cot',



                               FECHAMODCOT=NOW(),



                               USUMODCOT='$usuario'						 



					    WHERE IDCOTIZACION=$idcotizacion AND deleted_at IS NULL";		   		



        	return ejecutarConsulta($sql);		



    }







    //Se agregó el query para función eliminar



    public function eliminar($idcotizacion)
    {
        // Eliminación física deshabilitada.
        // La eliminación lógica requiere aprobación administrativa.
        return false;
    }







    //Implementar un mastodon para mostrar los datos de un registro a modificar



    public function mostrar($idcotizacion){



        $sqlActividad="SELECT 



                        o.IDCOTIZACION, 



                        o.CODREFERENCIA, 



                        o.NRC,



                        o.DESCRIPCIONCOT,



                        o.EMPRESA,



                        o.NOMBRECONTACTO,



                        o.TELCONTACTO,



                        o.CORREOCONTACTO,



                        o.IDENTIDAD, 



                        o.IDTIPOEVENTO,



                        o.EXENTACOT,



                        te.NOMBRETIPOEVENTO, 



                        o.IDTIPOALQUILER,



                        ta.NOMBRETIPOALQUILER, 



                        o.ESTADOCOT 



                    FROM cot_cotizaciones as o



                    LEFT OUTER JOIN cot_tipo_evento as te 



                    ON te.IDTIPOEVENTO = o.IDTIPOEVENTO



                    LEFT OUTER JOIN cot_tipo_alquiler as ta 



                    ON ta.IDTIPOALQUILER = o.IDTIPOALQUILER



                WHERE o.IDCOTIZACION=$idcotizacion AND o.deleted_at IS NULL";



	



        $cotizacion = ejecutarConsultaSimpleFila($sqlActividad);



        return $cotizacion;



    }







    //Implementar un método para mostrar todos los registros



    /**
     * Listado paginado y exportaciones. Los filtros de acceso se aplican en SQL,
     * antes de contar, buscar, ordenar y limitar los registros.
     */
    public function listarPaginado($inicio, $longitud, $busqueda, $columna, $direccion, $exportar = false, $estadoFiltro = "")
    {
        global $conexion;

        $usuario = (string)($_SESSION['login'] ?? '');
        $permiso = (string)($_SESSION['permiso'] ?? '0');
        $orgeje = (string)($_SESSION['idorgeje'] ?? '');
        $area = (string)($_SESSION['areares'] ?? '');
        if ($usuario === '') {
            throw new Exception('Sesión no válida');
        }

        $desde = ' FROM cot_cotizaciones o
            LEFT JOIN cot_tipo_evento te ON te.IDTIPOEVENTO = o.IDTIPOEVENTO
            LEFT JOIN cot_tipo_alquiler ta ON ta.IDTIPOALQUILER = o.IDTIPOALQUILER
            LEFT JOIN cot_estados e ON e.IDESTADOCOT = o.ESTADOCOT ';
        $condiciones = ['o.deleted_at IS NULL'];
        $tipos = '';
        $parametros = [];

        if ($area !== '0') {
            $condiciones[] = 'o.IDAREARESPONSABLE = ?';
            $tipos .= 's';
            $parametros[] = $area;
        }
        if ($permiso === '2') {
            $condiciones[] = 'o.IDORGEJE = ?';
            $tipos .= 's';
            $parametros[] = $orgeje;
        } elseif ($permiso !== '1') {
            // Mantener exactamente el criterio del listado original.
            $condiciones[] = 'o.USUREACT = ?';
            $tipos .= 's';
            $parametros[] = $usuario;
        }
        $base = $desde . ' WHERE ' . implode(' AND ', $condiciones);
        
        $total = $this->contarListado($base, $tipos, $parametros);

        // Los indicadores utilizan exactamente los mismos
        // permisos y restricciones del listado principal.

        $contadores = [];

        if (!$exportar) {

            $contadores = $this->contarPorEstadoListado(
                $base,
                $tipos,
                $parametros
            );
        }

        // El filtro de estado se aplica despues del conteo general.

        $estadoFiltro = (string)$estadoFiltro;

        if ($estadoFiltro !== '') {

            $estadoValidado = filter_var(
                $estadoFiltro,
                FILTER_VALIDATE_INT
            );

            if ($estadoValidado === false) {

                throw new Exception('Filtro de estado no valido');
            }

            $base .= ' AND o.ESTADOCOT = ?';

            $tipos .= 'i';

            $parametros[] = $estadoValidado;
        }


        $busqueda = trim((string)$busqueda);
        if ($busqueda !== '') {
            // utf8mb4_unicode_ci compara texto con y sin tildes.
            $campos = [
                'o.IDCOTIZACION', 'o.CODREFERENCIA', 'o.EMPRESA',
                'o.NOMBRECONTACTO', 'o.TELCONTACTO', 'o.CORREOCONTACTO',
                'te.NOMBRETIPOEVENTO', 'ta.NOMBRETIPOALQUILER',
                'o.USURECOT', 'o.FECHAREGCOT', 'e.NOMBREESTADOCOT'
            ];
            $comparaciones = [];
            foreach ($campos as $campo) {
                $comparaciones[] = "CONVERT($campo USING utf8mb4) COLLATE utf8mb4_unicode_ci LIKE ?";
                $tipos .= 's';
                $parametros[] = '%' . $busqueda . '%';
            }
            $base .= ' AND (' . implode(' OR ', $comparaciones) . ')';
        }
        
        $filtrados = (
            $busqueda === '' &&
            $estadoFiltro === ''
        )
            ? $total
            : $this->contarListado(
                $base,
                $tipos,
                $parametros
            );


        $ordenables = [
            'o.IDCOTIZACION', 'o.CODREFERENCIA', 'o.EMPRESA',
            'o.NOMBRECONTACTO', 'o.TELCONTACTO', 'o.CORREOCONTACTO',
            'te.NOMBRETIPOEVENTO', 'ta.NOMBRETIPOALQUILER',
            'o.USURECOT', 'o.FECHAREGCOT', 'e.NOMBREESTADOCOT'
        ];
        $indice = (int)$columna;
        $orden = isset($ordenables[$indice]) ? $ordenables[$indice] : 'o.IDCOTIZACION';
        $direccion = strtolower((string)$direccion) === 'asc' ? 'ASC' : 'DESC';
        $sql = 'SELECT o.IDCOTIZACION, o.CODREFERENCIA, o.EMPRESA,
                    o.NOMBRECONTACTO, o.TELCONTACTO, o.CORREOCONTACTO,
                    te.NOMBRETIPOEVENTO, ta.NOMBRETIPOALQUILER,
                    o.USURECOT, o.FECHAREGCOT, o.ESTADOCOT, e.NOMBREESTADOCOT '
                    . $base . " ORDER BY $orden $direccion, o.IDCOTIZACION DESC";
        if (!$exportar) {
            $inicio = max(0, (int)$inicio);
            $longitud = max(1, min(100, (int)$longitud));
            $sql .= ' LIMIT ? OFFSET ?';
            $tipos .= 'ii';
            $parametros[] = $longitud;
            $parametros[] = $inicio;
        }
        $stmt = $conexion->prepare($sql);
        if (!$stmt) throw new Exception('No se pudo preparar el listado');
        if ($tipos !== '') $stmt->bind_param($tipos, ...$parametros);
        if (!$stmt->execute()) {
            $stmt->close();
            throw new Exception('No se pudo consultar el listado');
        }
        $resultado = $stmt->get_result();
        $filas = $resultado->fetch_all(MYSQLI_ASSOC);
        $stmt->close();
        
        return [
            'total' => $total,
            'filtrados' => $filtrados,
            'filas' => $filas,
            'contadores' => $contadores
        ];

    }


    /**
     * Conteo de cotizaciones disponibles por estado.
     *
     * Recibe la misma consulta base del listado, incluyendo
     * permisos, area responsable y eliminacion logica.
     */
    private function contarPorEstadoListado(
        $base,
        $tipos,
        $parametros
    ) {

        global $conexion;

        $sql = 'SELECT
                    o.ESTADOCOT AS id,
                    COUNT(*) AS cantidad '
                    . $base .
                    ' GROUP BY o.ESTADOCOT';

        $stmt = $conexion->prepare($sql);

        if (!$stmt) {

            throw new Exception(
                'No se pudo preparar el conteo por estado'
            );
        }

        if ($tipos !== '') {

            $stmt->bind_param(
                $tipos,
                ...$parametros
            );
        }

        if (!$stmt->execute()) {

            $stmt->close();

            throw new Exception(
                'No se pudo consultar el conteo por estado'
            );
        }

        $resultado = $stmt->get_result();

        $cantidades = [];

        while ($fila = $resultado->fetch_assoc()) {

            $cantidades[(string)$fila['id']] =
                (int)$fila['cantidad'];
        }

        $stmt->close();

        // Obtener nombres reales del catalogo.

        $catalogo = $this->listarEstados();

        if (!$catalogo) {

            throw new Exception(
                'No se pudo consultar el catalogo de estados'
            );
        }

        $estados = [];

        while ($fila = $catalogo->fetch_assoc()) {

            $id = (string)$fila['IDESTADOCOT'];

            $estados[] = [
                'id' => $id,
                'nombre' => $fila['NOMBREESTADOCOT'],
                'cantidad' => $cantidades[$id] ?? 0
            ];
        }

        return $estados;
    }

    private function contarListado($desdeYWhere, $tipos, $parametros)
    {
        global $conexion;
        $stmt = $conexion->prepare('SELECT COUNT(*) AS total ' . $desdeYWhere);
        if (!$stmt) throw new Exception('No se pudo preparar el conteo');
        if ($tipos !== '') $stmt->bind_param($tipos, ...$parametros);
        if (!$stmt->execute()) {
            $stmt->close();
            throw new Exception('No se pudo contar el listado');
        }
        $fila = $stmt->get_result()->fetch_assoc();
        $stmt->close();
        return (int)$fila['total'];
    }

    // Compatibilidad con llamadas existentes fuera del endpoint paginado.
    public function listar()
    {
        $resultado = $this->listarPaginado(0, 100, '', 0, 'desc', true);
        return $resultado['filas'];
    }


    // Listar estados disponibles



    public function listarEstados(){



        $sql = "SELECT IDESTADOCOT, NOMBREESTADOCOT FROM cot_estados WHERE ESTADOESTCOT = 1"; // solo activos



        return ejecutarConsulta($sql);



    }



    //Cambiar estado

    public function cambiarEstado($idcotizacion, $estado, $observaciones = null, $idobservacion = null, $obsTexto = null){



        $usuario = $_SESSION["login"];



        $idcotizacion = intval($idcotizacion);

        $estado = intval($estado);



        // defaults

        $idObsSql = "NULL";

        $obsTextoSql = "NULL";

        $obsFinal = null;



        // Si viene catálogo seleccionado

        if ($idobservacion !== null && intval($idobservacion) > 0) {



            $idobservacion = intval($idobservacion);

            $idObsSql = $idobservacion;



            $rowObs = $this->obtenerNombreObservacion($idobservacion);



            if ($rowObs) {



                $esOtros = intval($rowObs["ES_OTROS"]) === 1;

                $nombre  = $rowObs["NOMBREOBSERVACION"];



                if ($esOtros) {

                    $obsTexto = trim((string)$obsTexto);

                    if ($obsTexto !== "") {

                        // escape básico

                        $obsTextoEsc = str_replace(["\\","'","\""], ["\\\\","\\'","\\\""], $obsTexto);

                        $obsTextoSql = "'$obsTextoEsc'";

                        $obsFinal = "Otros: " . $obsTexto;

                    } else {

                        $obsFinal = "Otros";

                    }

                } else {

                    $obsFinal = $nombre;

                }

            }

        }



        // Si por alguna razón no se pudo formar obsFinal, cae a observaciones directo

        if ($obsFinal === null && $observaciones !== null && trim($observaciones) !== "") {

            $obsFinal = trim($observaciones);

        }



        // SQL para OBSERVACIONES final

        $obsSql = "NULL";

        if ($obsFinal !== null && trim($obsFinal) !== "") {

            $obsFinalEsc = str_replace(["\\","'","\""], ["\\\\","\\'","\\\""], $obsFinal);

            $obsSql = "'$obsFinalEsc'";

        }



        $sql = "UPDATE cot_cotizaciones 

                SET ESTADOCOT = $estado,

                    OBSERVACIONES = $obsSql,

                    IDOBSERVACION = $idObsSql,

                    OBSERVACION_TEXTO = $obsTextoSql,

                    FECHAMODCOT = NOW(),

                    USUMODCOT = '$usuario'

                WHERE IDCOTIZACION = $idcotizacion AND deleted_at IS NULL";



        return ejecutarConsulta($sql);

    }



    // Listar catálogo de observaciones activas

    public function listarObservaciones(){

        $sql = "SELECT IDOBSERVACION, NOMBREOBSERVACION, ES_OTROS

                FROM cot_observaciones

                WHERE ACTIVA = 1

                ORDER BY ES_OTROS ASC, IDOBSERVACION ASC";

        return ejecutarConsulta($sql);

    }



    // Saber si una observación es "Otros"

    public function esObservacionOtros($idobservacion){

        $idobservacion = intval($idobservacion);

        $sql = "SELECT ES_OTROS 

                FROM cot_observaciones 

                WHERE IDOBSERVACION = $idobservacion 

                LIMIT 1";

        $row = ejecutarConsultaSimpleFila($sql);

        return $row ? intval($row["ES_OTROS"]) === 1 : false;

    }



    public function obtenerEstadoActual($idcotizacion) {

        $idcotizacion = intval($idcotizacion);

        $sql = "SELECT ESTADOCOT FROM cot_cotizaciones WHERE IDCOTIZACION = $idcotizacion AND deleted_at IS NULL LIMIT 1";

        return ejecutarConsultaSimpleFila($sql);

    }



    public function insertarHistorialEstado($idcotizacion, $estado, $usuario) {

        $idcotizacion = intval($idcotizacion);

        $estado = intval($estado);



        $usuarioSql = ($usuario !== null && $usuario !== '')

            ? "'" . limpiarCadena($usuario) . "'"

            : "NULL";



        $sql = "INSERT INTO cot_estado_historial (IDCOTIZACION, ESTADOCOT, FECHAEVENTO, USUARIO)

                VALUES ($idcotizacion, $estado, NOW(), $usuarioSql)";

        return ejecutarConsulta($sql);

    }



    public function transicionPermitida($actual, $nuevo, $rol) {

        $actual = intval($actual);

        $nuevo  = intval($nuevo);



        // Permitir reiniciar a "En proceso" desde cualquier estado

        if ($nuevo === 1) return true;



        // Si quieres bloquear "mismo estado"

        if ($nuevo === $actual) return false;



        // Reglas

        if ($actual === 1) return ($nuevo === 2);

        if ($actual === 2) return ($nuevo === 3 && in_array($rol, [1,3], true)); // ajusta rol si aplica

        if ($actual === 3) return ($nuevo === 8);               // Autorizada -> Enviada

        if ($actual === 8) return in_array($nuevo, [4,5,6,7], true); // Enviada -> cliente/otros



        // Si ya está en estados finales, solo reinicio (arriba)

        if (in_array($actual, [4,5,6,7], true)) return false;



        return false;

    }



    public function obtenerNombreObservacion($idobservacion){

        $idobservacion = intval($idobservacion);

        $sql = "SELECT NOMBREOBSERVACION, ES_OTROS

                FROM cot_observaciones

                WHERE IDOBSERVACION = $idobservacion

                LIMIT 1";

        return ejecutarConsultaSimpleFila($sql);

    }



    public function obtenerCodReferencia($idcotizacion)

    {

        $sql = "SELECT CODREFERENCIA 

                FROM cot_cotizaciones 

                WHERE IDCOTIZACION = '$idcotizacion' AND deleted_at IS NULL";

        return ejecutarConsultaSimpleFila($sql);

    }



    public function obtenerTimeline($idcotizacion){

        $idcotizacion = intval($idcotizacion);



        $sql = "SELECT 

                h.ESTADOCOT,

                e.NOMBREESTADOCOT,

                h.FECHAEVENTO,

                h.USUARIO,

                c.OBSERVACIONES

                FROM cot_estado_historial h

                INNER JOIN cot_estados e ON e.IDESTADOCOT = h.ESTADOCOT

                INNER JOIN cot_cotizaciones c ON c.IDCOTIZACION = h.IDCOTIZACION

                WHERE h.IDCOTIZACION = $idcotizacion AND c.deleted_at IS NULL

                ORDER BY h.FECHAEVENTO ASC, h.IDHIST ASC";



        return ejecutarConsulta($sql);

    }



    //Query con tipo evento



	public function selectTipoEvento(){



        //Validando que muestre solo los activos



        $sql="SELECT * FROM cot_tipo_evento WHERE ESTADOTIPOEVENT = 1 ORDER BY NOMBRETIPOEVENTO ASC";



        return ejecutarConsulta($sql);



    }







    //Query con tipo alquiler



    public function selTipoAlquiler(){



        $sql="SELECT * FROM cot_tipo_alquiler WHERE ESTADOTIPOALQUILER = 1 ORDER BY NOMBRETIPOALQUILER ASC";



        return ejecutarConsulta($sql);



    }







    // Obtener tipo de alquiler por cotización



    public function obtenerTipoAlquiler($idcotizacion){



        $sql = "SELECT IDTIPOALQUILER FROM cot_cotizaciones WHERE IDCOTIZACION = '$idcotizacion' AND deleted_at IS NULL LIMIT 1";



        return ejecutarConsultaSimpleFila($sql);



    }

    public function obtenerCorreoVendedor($idcotizacion)
    {
        $sql = "SELECT
                    u.EMAIL,
                    u.NOMBREUSU,
                    c.CODREFERENCIA
                FROM cot_cotizaciones c
                INNER JOIN usuarios u
                    ON u.USERUSU = c.USURECOT
                WHERE c.IDCOTIZACION ='$idcotizacion' AND c.deleted_at IS NULL
                LIMIT 1";

        return ejecutarConsultaSimpleFila($sql);
    }




    public function cotizacionActiva($idcotizacion)
    {
        global $conexion;
        $idcotizacion = (int)$idcotizacion;
        if ($idcotizacion <= 0) return false;
        $stmt = $conexion->prepare("SELECT IDCOTIZACION FROM cot_cotizaciones WHERE IDCOTIZACION = ? AND deleted_at IS NULL LIMIT 1");
        if (!$stmt) return false;
        $stmt->bind_param('i', $idcotizacion);
        $stmt->execute();
        $existe = (bool)$stmt->get_result()->fetch_assoc();
        $stmt->close();
        return $existe;
    }

    // =========================================================
    // MODULO DE ELIMINACION LOGICA DE COTIZACIONES
    // =========================================================

    public function solicitarEliminacion($idcotizacion, $motivo, $usuario)
    {
        global $conexion;

        $idcotizacion = (int) $idcotizacion;
        $motivo = trim($motivo);
        $usuario = trim($usuario);

        if ($idcotizacion <= 0 || $usuario === '') {
            throw new Exception('Datos inválidos');
        }

        if (mb_strlen($motivo, 'UTF-8') < 10) {
            throw new Exception('El motivo debe contener al menos 10 caracteres');
        }

        $conexion->begin_transaction();

        try {
            $stmt = $conexion->prepare(
                "SELECT IDCOTIZACION, deleted_at
                 FROM cot_cotizaciones
                 WHERE IDCOTIZACION = ?
                 FOR UPDATE"
            );

            $stmt->bind_param('i', $idcotizacion);
            $stmt->execute();

            $cotizacion = $stmt->get_result()->fetch_assoc();
            $stmt->close();

            if (!$cotizacion) {
                throw new Exception('Cotización no encontrada');
            }

            if ($cotizacion['deleted_at'] !== null) {
                throw new Exception('La cotización ya fue eliminada');
            }

            $stmt = $conexion->prepare(
                "SELECT id
                 FROM cot_solicitudes_eliminacion
                 WHERE idcotizacion = ?
                   AND estado = 'PENDIENTE'
                 LIMIT 1"
            );

            $stmt->bind_param('i', $idcotizacion);
            $stmt->execute();

            $pendiente = $stmt->get_result()->fetch_assoc();
            $stmt->close();

            if ($pendiente) {
                throw new Exception('Ya existe una solicitud pendiente');
            }

            $stmt = $conexion->prepare(
                "INSERT INTO cot_solicitudes_eliminacion
                    (idcotizacion, motivo, solicitado_por)
                 VALUES (?, ?, ?)"
            );

            $stmt->bind_param('iss', $idcotizacion, $motivo, $usuario);
            $stmt->execute();

            $idSolicitud = $conexion->insert_id;
            $stmt->close();

            $conexion->commit();

            return $idSolicitud;

        } catch (Throwable $e) {
            $conexion->rollback();
            throw $e;
        }
    }

    public function listarSolicitudesEliminacion()
    {
        global $conexion;

        $sql = "SELECT
                    s.id,
                    s.idcotizacion,
                    c.CODREFERENCIA,
                    c.EMPRESA,
                    s.motivo,
                    s.solicitado_por,
                    s.solicitado_at,
                    s.estado
                FROM cot_solicitudes_eliminacion s
                INNER JOIN cot_cotizaciones c
                    ON c.IDCOTIZACION = s.idcotizacion
                WHERE s.estado = 'PENDIENTE'
                  AND c.deleted_at IS NULL
                ORDER BY s.solicitado_at ASC, s.id ASC";

        return $conexion->query($sql);
    }

    public function revisarSolicitudEliminacion(
        $idSolicitud,
        $decision,
        $usuario,
        $observacion = ''
    ) {
        global $conexion;

        $idSolicitud = (int) $idSolicitud;
        $decision = strtoupper(trim($decision));
        $usuario = trim($usuario);
        $observacion = trim($observacion);

        if ($idSolicitud <= 0 || $usuario === '') {
            throw new Exception('Datos inválidos');
        }

        if ($decision === 'RECHAZADA' && $observacion === '') {
            throw new Exception('Debe indicar el motivo del rechazo');
        }

        if (!in_array($decision, ['APROBADA', 'RECHAZADA'], true)) {
            throw new Exception('Decisión inválida');
        }

        $conexion->begin_transaction();

        try {
            $stmt = $conexion->prepare(
                "SELECT idcotizacion
                 FROM cot_solicitudes_eliminacion
                 WHERE id = ?"
            );

            $stmt->bind_param('i', $idSolicitud);
            $stmt->execute();

            $referencia = $stmt->get_result()->fetch_assoc();
            $stmt->close();

            if (!$referencia) {
                throw new Exception('Solicitud no encontrada');
            }

            $idcotizacion = (int) $referencia['idcotizacion'];

            $stmt = $conexion->prepare(
                "SELECT deleted_at
                 FROM cot_cotizaciones
                 WHERE IDCOTIZACION = ?
                 FOR UPDATE"
            );

            $stmt->bind_param('i', $idcotizacion);
            $stmt->execute();

            $cotizacion = $stmt->get_result()->fetch_assoc();
            $stmt->close();

            if (!$cotizacion || $cotizacion['deleted_at'] !== null) {
                throw new Exception('Cotización no disponible');
            }

            $stmt = $conexion->prepare(
                "SELECT estado, solicitado_por
                 FROM cot_solicitudes_eliminacion
                 WHERE id = ?
                 FOR UPDATE"
            );

            $stmt->bind_param('i', $idSolicitud);
            $stmt->execute();

            $solicitud = $stmt->get_result()->fetch_assoc();
            $stmt->close();

            if (!$solicitud || $solicitud['estado'] !== 'PENDIENTE') {
                throw new Exception('La solicitud ya fue revisada');
            }

            if ($solicitud['solicitado_por'] === $usuario) {
                throw new Exception(
                    'No puede revisar su propia solicitud'
                );
            }

            if ($decision === 'APROBADA') {
                $stmt = $conexion->prepare(
                    "UPDATE cot_cotizaciones
                     SET deleted_at = NOW(),
                         deleted_by = ?
                     WHERE IDCOTIZACION = ?
                       AND deleted_at IS NULL"
                );

                $stmt->bind_param('si', $usuario, $idcotizacion);
                $stmt->execute();

                if ($stmt->affected_rows !== 1) {
                    throw new Exception('No se pudo eliminar la cotización');
                }

                $stmt->close();
            }

            $stmt = $conexion->prepare(
                "UPDATE cot_solicitudes_eliminacion
                 SET estado = ?,
                     revisado_por = ?,
                     revisado_at = NOW(),
                     observacion_revision = ?
                 WHERE id = ?
                   AND estado = 'PENDIENTE'"
            );

            $stmt->bind_param(
                'sssi',
                $decision,
                $usuario,
                $observacion,
                $idSolicitud
            );

            $stmt->execute();

            if ($stmt->affected_rows !== 1) {
                throw new Exception('No se pudo actualizar la solicitud');
            }

            $stmt->close();

            $conexion->commit();

            return true;

        } catch (Throwable $e) {
            $conexion->rollback();
            throw $e;
        }
    }


    // Consultas de notificación posteriores al commit; incluyen cotizaciones ya eliminadas.
    public function datosNotificacionEliminacion($idSolicitud)
    {
        global $conexion;
        $stmt = $conexion->prepare("SELECT s.id, s.idcotizacion, s.motivo, s.solicitado_por,
                   s.estado, s.revisado_por, s.observacion_revision,
                   c.CODREFERENCIA, c.EMPRESA, u.EMAIL AS email_solicitante
            FROM cot_solicitudes_eliminacion s
            JOIN cot_cotizaciones c ON c.IDCOTIZACION = s.idcotizacion
            LEFT JOIN usuarios u ON u.USERUSU = s.solicitado_por
            WHERE s.id = ? LIMIT 1");
        if (!$stmt) throw new \RuntimeException('No se pudo preparar consulta de notificación');
        $idSolicitud = (int)$idSolicitud;
        $stmt->bind_param('i', $idSolicitud);
        $stmt->execute();
        $fila = $stmt->get_result()->fetch_assoc();
        $stmt->close();
        return $fila ?: null;
    }

    // Roles con permiso explícito de revisión 142VER44.
    public function correosRevisoresEliminacion()
    {
        global $conexion;
        $sql = "SELECT DISTINCT u.EMAIL FROM usuarios u
            JOIN accesoacciones aa ON aa.IDROL = u.IDROL
            JOIN acceso ac ON ac.IDROL = u.IDROL AND ac.IDMODULO = 44
            WHERE aa.IDACCION = 142 AND u.ESTADOUSU = 1 AND u.EMAIL IS NOT NULL AND u.EMAIL <> ''";
        $rs = $conexion->query($sql);
        if (!$rs) throw new \RuntimeException('No se pudieron consultar revisores');
        $emails = [];
        while ($r = $rs->fetch_assoc()) {
            if (filter_var($r['EMAIL'], FILTER_VALIDATE_EMAIL)) $emails[] = $r['EMAIL'];
        }
        return array_values(array_unique($emails));
    }

}