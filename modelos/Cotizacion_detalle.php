<?php

//Incluimos la conexion a la base de datos

require "../config/Conexion.php";



class Cotizacion_detalle{

    //Implementar nuestro constructor

    public function __construct()

    {



    }
    
    /**
     * Valida los datos del encabezado y calcula
     * la duración real de la jornada.
     */
    public function validarEncabezado(
        $cantpar,
        $fechacot,
        $horainicot,
        $horafincot
    ) {
        $participantes = filter_var(
            $cantpar,
            FILTER_VALIDATE_INT,
            [
                "options" => [
                    "min_range" => 1,
                    "max_range" => 2147483647
                ]
            ]
        );
    
        if ($participantes === false) {
            throw new \InvalidArgumentException(
                "Ingrese una cantidad válida de participantes."
            );
        }
    
        $fecha = \DateTime::createFromFormat(
            "!Y-m-d",
            (string) $fechacot
        );
    
        if (
            !$fecha ||
            $fecha->format("Y-m-d") !== $fechacot
        ) {
            throw new \InvalidArgumentException(
                "Ingrese una fecha válida para el evento."
            );
        }
    
        $inicio = $this->horaEnSegundos($horainicot);
        $fin = $this->horaEnSegundos($horafincot);
    
        if ($fin <= $inicio) {
            throw new \InvalidArgumentException(
                "La hora de finalización debe ser posterior " .
                "a la hora de inicio."
            );
        }
    
        $segundos = $fin - $inicio;
    
        if ($segundos < 3600) {
            throw new \InvalidArgumentException(
                "La jornada no puede durar menos de una hora."
            );
        }
    
        return [
            "cantpar" => $participantes,
            "fechacot" => $fecha->format("Y-m-d"),
            "horainicot" => $this->formatearSegundos($inicio),
            "horafincot" => $this->formatearSegundos($fin),
            "duracion" => $this->formatearSegundos($segundos)
        ];
    }
    
    
    /**
     * Convierte una hora válida a segundos.
     */
    private function horaEnSegundos($hora)
    {
        $hora = trim((string) $hora);
    
        if (!preg_match(
            '/^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/D',
            $hora,
            $partes
        )) {
            throw new \InvalidArgumentException(
                "Ingrese un horario válido."
            );
        }
    
        return
            ((int) $partes[1] * 3600) +
            ((int) $partes[2] * 60) +
            (int) ($partes[3] ?? 0);
    }
    
    
    /**
     * Convierte segundos al formato HH:MM:SS.
     */
    private function formatearSegundos($segundos)
    {
        return sprintf(
            "%02d:%02d:%02d",
            intdiv($segundos, 3600),
            intdiv($segundos % 3600, 60),
            $segundos % 60
        );
    }

    public function insertar(
        $idcotizacion,
        $cantpar,
        $fechacot,
        $horainicot,
        $horafincot,
        $duracion,
        $idorgeje,
        $ip,
        $usuario
    ) {
        global $conexion;
    
        $idcotizacion = (int) $idcotizacion;
    
        $usuario = trim(
            (string) ($_SESSION["login"] ?? "")
        );
    
        $ip = $_SERVER["REMOTE_ADDR"] ?? "";
    
        if ($usuario === "" || $idcotizacion <= 0) {
            return false;
        }
    
        $datos = $this->validarEncabezado(
            $cantpar,
            $fechacot,
            $horainicot,
            $horafincot
        );
    
        $cantpar = $datos["cantpar"];
        $fechacot = $datos["fechacot"];
        $horainicot = $datos["horainicot"];
        $horafincot = $datos["horafincot"];
        $duracion = $datos["duracion"];
    
        try {
    
            if (!$conexion->begin_transaction()) {
                throw new \RuntimeException(
                    "No se pudo iniciar la transacción."
                );
            }
    
            if (!$this->bloquearCotizacionDisponible(
                $idcotizacion
            )) {
                throw new \RuntimeException(
                    "Cotización no disponible."
                );
            }
    
            $sql = "INSERT INTO cot_detalle_cotizaciones (
                        IDCOTIZACION,
                        CANTIDADCOT,
                        FECHACOT,
                        HORAINICOT,
                        HORAFINCOT,
                        DURACIONCOT,
                        ESTADOCOT,
                        IPREGCOT,
                        USUREGCOT,
                        FECHAREGCOT,
                        USUMODCOT,
                        FECHAMODCOT
                    ) VALUES (
                        ?, ?, ?, ?, ?, ?, 1,
                        ?, ?, NOW(), ?, NOW()
                    )";
    
            $stmt = $conexion->prepare($sql);
    
            if (!$stmt) {
                throw new \RuntimeException(
                    "No se pudo preparar el registro."
                );
            }
    
            $stmt->bind_param(
                "iisssssss",
                $idcotizacion,
                $cantpar,
                $fechacot,
                $horainicot,
                $horafincot,
                $duracion,
                $ip,
                $usuario,
                $usuario
            );
    
            $resultado = $stmt->execute();
    
            $nuevoId = (int) $stmt->insert_id;
    
            $stmt->close();
    
            if (!$resultado || $nuevoId <= 0) {
                throw new \RuntimeException(
                    "No se pudo registrar el detalle."
                );
            }
    
            if (!$conexion->commit()) {
                throw new \RuntimeException(
                    "No se pudo confirmar el registro."
                );
            }
    
            return $nuevoId;
    
        } catch (\Throwable $e) {
    
            $conexion->rollback();
    
            error_log(
                "[COTIZADOR_DETALLE_INSERTAR] " .
                $e->getMessage()
            );
    
            return false;
        }
    }



    public function editar(
        $iddetallecot,
        $idcotizacion,
        $cantpar,
        $fechacot,
        $horainicot,
        $horafincot,
        $duracion
    ) {
        global $conexion;
    
        $iddetallecot = (int) $iddetallecot;
        $idcotizacion = (int) $idcotizacion;
    
        $usuario = trim(
            (string) ($_SESSION["login"] ?? "")
        );
    
        if (
            $usuario === "" ||
            $iddetallecot <= 0 ||
            $idcotizacion <= 0
        ) {
            return false;
        }
    
        $datos = $this->validarEncabezado(
            $cantpar,
            $fechacot,
            $horainicot,
            $horafincot
        );
    
        $cantpar = $datos["cantpar"];
        $fechacot = $datos["fechacot"];
        $horainicot = $datos["horainicot"];
        $horafincot = $datos["horafincot"];
        $duracion = $datos["duracion"];
    
        try {
    
            if (!$conexion->begin_transaction()) {
                throw new \RuntimeException(
                    "No se pudo iniciar la transacción."
                );
            }
    
            if (!$this->bloquearDetalleDisponible(
                $iddetallecot
            )) {
                throw new \RuntimeException(
                    "Detalle de cotización no disponible."
                );
            }
    
            if (!$this->bloquearCotizacionDisponible(
                $idcotizacion
            )) {
                throw new \RuntimeException(
                    "Cotización de destino no disponible."
                );
            }
    
            $sql = "UPDATE cot_detalle_cotizaciones
                    SET IDCOTIZACION = ?,
                        CANTIDADCOT = ?,
                        FECHACOT = ?,
                        HORAINICOT = ?,
                        HORAFINCOT = ?,
                        DURACIONCOT = ?,
                        FECHAMODCOT = NOW(),
                        USUMODCOT = ?
                    WHERE IDDETALLECOT = ?";
    
            $stmt = $conexion->prepare($sql);
    
            if (!$stmt) {
                throw new \RuntimeException(
                    "No se pudo preparar la actualización."
                );
            }
    
            $stmt->bind_param(
                "iisssssi",
                $idcotizacion,
                $cantpar,
                $fechacot,
                $horainicot,
                $horafincot,
                $duracion,
                $usuario,
                $iddetallecot
            );
    
            $resultado = $stmt->execute();
    
            $stmt->close();
    
            if (!$resultado) {
                throw new \RuntimeException(
                    "No se pudo actualizar el detalle."
                );
            }
    
            if (!$conexion->commit()) {
                throw new \RuntimeException(
                    "No se pudo confirmar la actualización."
                );
            }
    
            return true;
    
        } catch (\Throwable $e) {
    
            $conexion->rollback();
    
            error_log(
                "[COTIZADOR_DETALLE_EDITAR] " .
                $e->getMessage()
            );
    
            return false;
        }
    }

    

    //Se agregó query para eliminar

    /*public function eliminar($iddetallecot){

        $sql="DELETE FROM cot_detalle_cotizaciones WHERE IDDETALLECOT='$iddetallecot'";

        return ejecutarConsulta($sql);

    }*/



    //Implementamos un método para activar y desactivar registros

    public function activar($iddetallecot)
    {
        return $this->cambiarEstadoDetalle(
            $iddetallecot,
            1
        );
    }
    
    public function desactivar($iddetallecot)
    {
        return $this->cambiarEstadoDetalle(
            $iddetallecot,
            0
        );
    }
    
    private function cambiarEstadoDetalle(
        $iddetallecot,
        $estado
    ) {
        global $conexion;
    
        $iddetallecot = (int) $iddetallecot;
        $estado = (int) $estado;
    
        if (
            $iddetallecot <= 0 ||
            !in_array($estado, [0, 1], true)
        ) {
            return false;
        }
    
        try {
    
            $conexion->begin_transaction();
    
            if (!$this->bloquearDetalleDisponible($iddetallecot)) {
                throw new \RuntimeException(
                    "Detalle de cotización no disponible."
                );
            }
    
            $stmt = $conexion->prepare(
                "UPDATE cot_detalle_cotizaciones
                 SET ESTADOCOT = ?
                 WHERE IDDETALLECOT = ?"
            );
    
            if (!$stmt) {
                throw new \RuntimeException(
                    "No se pudo preparar la actualización."
                );
            }
    
            $stmt->bind_param(
                "ii",
                $estado,
                $iddetallecot
            );
    
            $resultado = $stmt->execute();
    
            $stmt->close();
    
            if (!$resultado) {
                throw new \RuntimeException(
                    "No se pudo actualizar el estado."
                );
            }
    
            $conexion->commit();
    
            return true;
    
        } catch (\Throwable $e) {
    
            $conexion->rollback();
    
            error_log(
                "[COTIZADOR_DETALLE_ESTADO] " .
                $e->getMessage()
            );
    
            return false;
        }
    }



    //Implementar un método para mostrar los datos de un registro a modificar

    public function mostrar($iddetallecot)
    {
        $iddetallecot = (int) $iddetallecot;
    
        $sqlDetallecotizacion = "SELECT
                        det.IDDETALLECOT,
                        det.IDCOTIZACION,
                        o.CODREFERENCIA,
                        det.CANTIDADCOT,
                        det.FECHACOT,
                        det.HORAINICOT,
                        det.HORAFINCOT,
                        det.DURACIONCOT,
                        det.ESTADOCOT
                    FROM cot_detalle_cotizaciones AS det
                    INNER JOIN cot_cotizaciones AS o
                        ON o.IDCOTIZACION = det.IDCOTIZACION
                    WHERE det.IDDETALLECOT = $iddetallecot
                      AND o.deleted_at IS NULL
                    LIMIT 1";
    
        return ejecutarConsultaSimpleFila($sqlDetallecotizacion);
    }



    //Implementar un método para mostrar todos los registros

    public function listar(
        $fecha = "",
        $cotizacion = "",
        $parametros = []
    ) {
        global $conexion;
    
        $usuario = (string) ($_SESSION["login"] ?? "");
        $permisorol = (string) ($_SESSION["permiso"] ?? "");
        $orgeje = (int) ($_SESSION["idorgeje"] ?? 0);
    
        $from = "
            FROM cot_detalle_cotizaciones AS det
            INNER JOIN cot_cotizaciones AS o
                ON o.IDCOTIZACION = det.IDCOTIZACION
        ";
    
        $condiciones = [
            "o.deleted_at IS NULL"
        ];
    
        $tipos = "";
        $valores = [];
    
        // Mantener el alcance de los permisos actuales.
        if ($permisorol === "1") {
    
            // Acceso total.
    
        } elseif ($permisorol === "2") {
    
            $condiciones[] = "det.IDORGEJE = ?";
            $tipos .= "i";
            $valores[] = $orgeje;
    
        } else {
    
            $condiciones[] = "det.USUREGCOT = ?";
            $tipos .= "s";
            $valores[] = $usuario;
        }
    
        // Total de registros disponibles para el usuario.
        $whereBase = " WHERE " . implode(" AND ", $condiciones);
    
        $total = $this->contarDetalles(
            $from . $whereBase,
            $tipos,
            $valores
        );
    
        // Filtro por fecha.
        if ($fecha !== "") {
    
            $fechaValida = \DateTime::createFromFormat(
                "!Y-m-d",
                $fecha
            );
    
            if (
                !$fechaValida ||
                $fechaValida->format("Y-m-d") !== $fecha
            ) {
                throw new \InvalidArgumentException(
                    "La fecha proporcionada no es válida."
                );
            }
    
            $condiciones[] = "det.FECHACOT = ?";
            $tipos .= "s";
            $valores[] = $fecha;
        }
    
        // Filtro por cotización.
        if ($cotizacion !== "") {
    
            $idcotizacion = filter_var(
                $cotizacion,
                FILTER_VALIDATE_INT,
                ["options" => ["min_range" => 1]]
            );
    
            if ($idcotizacion === false) {
                throw new \InvalidArgumentException(
                    "La cotización seleccionada no es válida."
                );
            }
    
            $condiciones[] = "det.IDCOTIZACION = ?";
            $tipos .= "i";
            $valores[] = $idcotizacion;
        }
    
        // Búsqueda global de DataTables.
        $busqueda = trim(
            (string) (
                $parametros["search"]["value"] ??
                $parametros["sSearch"] ??
                ""
            )
        );
    
        if ($busqueda !== "") {
    
            $busqueda = substr($busqueda, 0, 150);
            $termino = "%" . $busqueda . "%";
    
            $condiciones[] = "(
                o.CODREFERENCIA LIKE ?
                OR o.EMPRESA LIKE ?
                OR CAST(det.IDDETALLECOT AS CHAR) LIKE ?
                OR DATE_FORMAT(det.FECHACOT, '%d/%m/%Y') LIKE ?
                OR CAST(det.CANTIDADCOT AS CHAR) LIKE ?
                OR CAST(det.HORAINICOT AS CHAR) LIKE ?
                OR CAST(det.HORAFINCOT AS CHAR) LIKE ?
            )";
    
            $tipos .= "sssssss";
    
            for ($i = 0; $i < 7; $i++) {
                $valores[] = $termino;
            }
        }
    
        $where = " WHERE " . implode(" AND ", $condiciones);
    
        // Total después de aplicar los filtros.
        $totalFiltrado = $this->contarDetalles(
            $from . $where,
            $tipos,
            $valores
        );
    
        // Columnas permitidas para ordenar.
        $columnas = [
            0 => "det.IDDETALLECOT",
            1 => "o.CODREFERENCIA",
            2 => "det.FECHACOT",
            3 => "det.HORAINICOT",
            4 => "det.HORAFINCOT",
            5 => "det.CANTIDADCOT",
            6 => "det.ESTADOCOT"
        ];
    
        $indice = (int) (
            $parametros["order"][0]["column"] ??
            $parametros["iSortCol_0"] ??
            0
        );
    
        $columna = $columnas[$indice]
            ?? "det.IDDETALLECOT";
    
        $direccion = strtolower(
            (string) (
                $parametros["order"][0]["dir"] ??
                $parametros["sSortDir_0"] ??
                "desc"
            )
        );
    
        $direccion = $direccion === "asc"
            ? "ASC"
            : "DESC";
    
        // Paginación compatible con DataTables.
        $inicio = max(
            0,
            (int) (
                $parametros["start"] ??
                $parametros["iDisplayStart"] ??
                0
            )
        );
    
        $limite = (int) (
            $parametros["length"] ??
            $parametros["iDisplayLength"] ??
            10
        );
    
        $sql = "
            SELECT
                det.IDDETALLECOT,
                det.IDCOTIZACION,
                o.CODREFERENCIA,
                det.CANTIDADCOT,
                DATE_FORMAT(
                    det.FECHACOT,
                    '%d/%m/%Y'
                ) AS FECHACOT,
                det.HORAINICOT,
                det.HORAFINCOT,
                det.DURACIONCOT,
                det.ESTADOCOT
            $from
            $where
            ORDER BY
                $columna $direccion,
                det.IDDETALLECOT DESC
        ";
    
        // -1 corresponde a la opción "Todos".
        if ($limite !== -1) {
    
            $limite = max(1, min($limite, 100));
    
            $sql .= " LIMIT ? OFFSET ?";
    
            $tipos .= "ii";
            $valores[] = $limite;
            $valores[] = $inicio;
        }
    
        $stmt = $conexion->prepare($sql);
    
        if (!$stmt) {
            throw new \RuntimeException(
                "No se pudo preparar el listado."
            );
        }
    
        if ($tipos !== "") {
            $stmt->bind_param($tipos, ...$valores);
        }
    
        if (!$stmt->execute()) {
    
            $stmt->close();
    
            throw new \RuntimeException(
                "No se pudo consultar el listado."
            );
        }
    
        $resultado = $stmt->get_result();
    
        $stmt->close();
    
        return [
            "total" => $total,
            "filtrado" => $totalFiltrado,
            "registros" => $resultado
        ];
    }
    
    
    /**
     * Contabiliza los detalles según las condiciones
     * y los permisos aplicados.
     */
    private function contarDetalles(
        $consulta,
        $tipos,
        $valores
    ) {
        global $conexion;
    
        $sql = "SELECT COUNT(*) AS TOTAL " . $consulta;
    
        $stmt = $conexion->prepare($sql);
    
        if (!$stmt) {
            throw new \RuntimeException(
                "No se pudo preparar el conteo."
            );
        }
    
        if ($tipos !== "") {
            $stmt->bind_param($tipos, ...$valores);
        }
    
        if (!$stmt->execute()) {
    
            $stmt->close();
    
            throw new \RuntimeException(
                "No se pudo contabilizar los detalles."
            );
        }
    
        $resultado = $stmt->get_result()->fetch_assoc();
    
        $stmt->close();
    
        return (int) ($resultado["TOTAL"] ?? 0);
    }



    //Implementar un método para listar los registros y mostrar en el select

    public function selectcotizacion(){

        $usuario        = $_SESSION["login"];

        $permisorol     = $_SESSION["permiso"];

        $orgeje         = $_SESSION["idorgeje"];

        $areares        = $_SESSION['areares'];



        //Agregamos condicionante de área responsable

        if ($areares == "0") {

            $where3 = "WHERE o.deleted_at IS NULL";
        
            $where3b = "WHERE o.deleted_at IS NULL AND";
        
        } else {
        
            $areares = (int) $areares;
        
            $where3 = "WHERE o.deleted_at IS NULL
                       AND o.IDAREARESPONSABLE = $areares";
        
            $where3b = "WHERE o.deleted_at IS NULL
                        AND o.IDAREARESPONSABLE = $areares
                        AND";
        
        }



        if($permisorol=="1") {

            //Permiso rol == 1 es Permiso total o Acceso Total

            $sql = "SELECT 

                        o.IDCOTIZACION, 

                        o.CODREFERENCIA, 

                        o.NRC,

                        o.EMPRESA,

                        o.NOMBRECONTACTO,

                        o.TELCONTACTO,

                        o.CORREOCONTACTO,

                        o.IDENTIDAD, 

                        te.NOMBRETIPOEVENTO, 

                        ta.NOMBRETIPOALQUILER, 

                        o.ESTADOCOT 

                    FROM cot_cotizaciones as o

                    LEFT OUTER JOIN cot_tipo_evento as te 

                    ON te.IDTIPOEVENTO = o.IDTIPOEVENTO

                    LEFT OUTER JOIN cot_tipo_alquiler as ta 

                    ON ta.IDTIPOALQUILER = o.IDTIPOALQUILER

                    $where3"; 

        } else if($permisorol=="2") {

            //Permiso rol == 2 es Permiso Total a tu Organización Ejecutora

            $sql = "SELECT 

                        o.IDCOTIZACION, 

                        o.CODREFERENCIA, 

                        o.NRC,

                        o.EMPRESA,

                        o.NOMBRECONTACTO,

                        o.TELCONTACTO,

                        o.CORREOCONTACTO,

                        o.IDENTIDAD, 

                        te.NOMBRETIPOEVENTO, 

                        ta.NOMBRETIPOALQUILER, 

                        o.ESTADOCOT 

                    FROM cot_cotizaciones as o

                    LEFT OUTER JOIN cot_tipo_evento as te 

                    ON te.IDTIPOEVENTO = o.IDTIPOEVENTO

                    LEFT OUTER JOIN cot_tipo_alquiler as ta 

                    ON ta.IDTIPOALQUILER = o.IDTIPOALQUILER

                    LEFT OUTER join usuarios u ON u.IDUSUARIOSUSU = o.USURECOT

                    $where3b o.IDORGEJE = '$orgeje'";

        } else {

            //Permiso rol == 0 es Permiso unicamente a los registros del usuario

            $sql = "SELECT 

                        o.IDCOTIZACION, 

                        o.CODREFERENCIA, 

                        o.NRC,

                        o.EMPRESA,

                        o.NOMBRECONTACTO,

                        o.TELCONTACTO,

                        o.CORREOCONTACTO,

                        o.IDENTIDAD, 

                        te.NOMBRETIPOEVENTO, 

                        ta.NOMBRETIPOALQUILER, 

                        o.ESTADOCOT 

                    FROM cot_cotizaciones as o

                    LEFT OUTER JOIN cot_tipo_evento as te 

                    ON te.IDTIPOEVENTO = o.IDTIPOEVENTO

                    LEFT OUTER JOIN cot_tipo_alquiler as ta 

                    ON ta.IDTIPOALQUILER = o.IDTIPOALQUILER

                    $where3b o.USURECOT='$usuario'";

        }

        return ejecutarConsulta($sql);

   }



   // Listar tipos de insumos

    public function listarTiposInsumos() {

        $sql = "SELECT IDTIPOINSUMO, NOMBRETIPOINSUMO 

                FROM cot_tipo_insumo 

                WHERE ESTADOTIPOINSUMO = 1";

        return ejecutarConsulta($sql);

    }



    // Listar insumos por tipo

    public function listarInsumosPorTipo($idtipoinsumo) {

        $sql = "SELECT IDINSUMO as 'ID', NOMBREINSUMO as 'Nombre insumo', PRECIO8H as 'Precio 8 horas', PRECIO4H as 'Precio 4 horas', PRECIOSALAREMODELADA as 'Precio Sala Remodelada', PRECIOUNITARIO as 'Precio unitario', PRECIOVENTA as 'Precio venta'

                FROM cot_insumos 

                WHERE IDTIPOINSUMO = '$idtipoinsumo'";

        return ejecutarConsulta($sql);

    }
    
    /**
     * Obtiene el catálogo completo de insumos junto con
     * las cantidades y precios registrados en el detalle.
     */
    public function listarCatalogoInsumosDetalle($iddetallecot)
    {
        global $conexion;
    
        $iddetallecot = filter_var(
            $iddetallecot,
            FILTER_VALIDATE_INT,
            ["options" => ["min_range" => 1]]
        );
    
        if ($iddetallecot === false) {
            throw new \InvalidArgumentException(
                "El detalle seleccionado no es válido."
            );
        }
    
        if (!$this->detalleDisponible($iddetallecot)) {
            throw new \RuntimeException(
                "Detalle de cotización no disponible."
            );
        }
    
        $sql = "SELECT
                    i.IDINSUMO,
                    i.IDTIPOINSUMO,
                    t.NOMBRETIPOINSUMO,
                    i.NOMBREINSUMO,
                    i.ESTADOINS,
    
                    i.PRECIO8H,
                    i.PRECIO4H,
                    i.PRECIOSALAREMODELADA,
                    i.PRECIOUNITARIO,
                    i.PRECIOVENTA,
    
                    di.IDDETALLEINSUMO,
    
                    COALESCE(di.CANTIDAD, 0) AS CANTIDAD,
    
                    di.PRECIO AS PRECIO_REGISTRADO,
    
                    COALESCE(di.TOTAL, 0) AS TOTAL_REGISTRADO,
    
                    dc.CANTIDADCOT AS PARTICIPANTES
    
                FROM cot_detalle_cotizaciones dc
    
                INNER JOIN cot_cotizaciones c
                    ON c.IDCOTIZACION = dc.IDCOTIZACION
    
                CROSS JOIN cot_insumos i
    
                INNER JOIN cot_tipo_insumo t
                    ON t.IDTIPOINSUMO = i.IDTIPOINSUMO
    
                LEFT JOIN cot_detalle_insumos di
                    ON di.IDINSUMO = i.IDINSUMO
                    AND di.IDDETALLECOT = dc.IDDETALLECOT
    
                WHERE dc.IDDETALLECOT = ?
    
                  AND c.deleted_at IS NULL
    
                  AND (
                        i.ESTADOINS = 1
                        OR di.IDDETALLEINSUMO IS NOT NULL
                  )
    
                ORDER BY
                    t.IDTIPOINSUMO ASC,
                    i.NOMBREINSUMO ASC,
                    i.IDINSUMO ASC";
    
        $stmt = $conexion->prepare($sql);
    
        if (!$stmt) {
            throw new \RuntimeException(
                "No se pudo preparar la consulta del catálogo."
            );
        }
    
        try {
    
            $stmt->bind_param("i", $iddetallecot);
    
            if (!$stmt->execute()) {
                throw new \RuntimeException(
                    "No se pudo consultar el catálogo."
                );
            }
    
            $resultado = $stmt->get_result();
    
            if (!$resultado) {
                throw new \RuntimeException(
                    "No se pudo recuperar el catálogo."
                );
            }
    
            $categorias = [];
            $insumos = [];
            $participantes = 0;
            $totalGeneral = 0;
    
            while ($fila = $resultado->fetch_assoc()) {
    
                $id = (int) $fila["IDINSUMO"];
    
                $idTipo = (int) $fila["IDTIPOINSUMO"];
    
                $cantidad = (int) $fila["CANTIDAD"];
    
                $registrado =
                    $fila["IDDETALLEINSUMO"] !== null;
    
                $participantes =
                    (int) $fila["PARTICIPANTES"];
    
                // Detectar asociaciones duplicadas sin
                // ocultar inconsistencias de la base de datos.
                if (isset($insumos[$id])) {
                    throw new \RuntimeException(
                        "Se encontraron insumos duplicados."
                    );
                }
    
                $tarifas = [];
    
                $camposTarifa = [
                    "PRECIO4H" => "4 horas",
                    "PRECIO8H" => "8 horas",
                    "PRECIOSALAREMODELADA" => "Sala remodelada",
                    "PRECIOUNITARIO" => "Precio unitario",
                    "PRECIOVENTA" => "Precio de venta"
                ];
    
                foreach ($camposTarifa as $campo => $nombre) {
    
                    // Un precio cero es válido.
                    if (
                        $fila[$campo] !== null &&
                        $fila[$campo] !== ""
                    ) {
    
                        $tarifas[] = [
                            "codigo" => $campo,
                            "nombre" => $nombre,
                            "precio" => number_format(
                                (float) $fila[$campo],
                                2,
                                ".",
                                ""
                            )
                        ];
                    }
                }
    
                if (!isset($categorias[$idTipo])) {
    
                    $categorias[$idTipo] = [
                        "id" => $idTipo,
                        "nombre" => $fila["NOMBRETIPOINSUMO"],
                        "total" => 0,
                        "seleccionados" => 0,
                        "subtotal" => 0
                    ];
                }
    
                $categorias[$idTipo]["total"]++;
    
                $totalRegistrado =
                    (float) $fila["TOTAL_REGISTRADO"];
    
                if ($registrado) {
    
                    $categorias[$idTipo]["seleccionados"]++;
    
                    $categorias[$idTipo]["subtotal"] +=
                        $totalRegistrado;
    
                    $totalGeneral += $totalRegistrado;
                }
    
                $insumos[$id] = [
    
                    "id" => $id,
    
                    "idtipo" => $idTipo,
    
                    "categoria" =>
                        $fila["NOMBRETIPOINSUMO"],
    
                    "nombre" =>
                        $fila["NOMBREINSUMO"],
    
                    "activo" =>
                        (int) $fila["ESTADOINS"] === 1,
    
                    "registrado" => $registrado,
    
                    "cantidad" => $cantidad,
    
                    "cantidad_sugerida" =>
                        $idTipo === 2
                            ? $participantes
                            : 1,
    
                    "precio_manual" =>
                        count($tarifas) === 0,
    
                    "tarifas" => $tarifas,
    
                    "precio_registrado" =>
                        $fila["PRECIO_REGISTRADO"] !== null
                            ? number_format(
                                (float) $fila["PRECIO_REGISTRADO"],
                                2,
                                ".",
                                ""
                            )
                            : null,
    
                    "total_registrado" =>
                        number_format(
                            $totalRegistrado,
                            2,
                            ".",
                            ""
                        )
                ];
            }
    
            foreach ($categorias as &$categoria) {
    
                $categoria["subtotal"] = number_format(
                    $categoria["subtotal"],
                    2,
                    ".",
                    ""
                );
            }
    
            unset($categoria);
    
            return [
                "iddetallecot" => $iddetallecot,
    
                "participantes" => $participantes,
    
                "categorias" => array_values($categorias),
    
                "insumos" => array_values($insumos),
    
                "resumen" => [
                    "total_categorias" => count($categorias),
                    "total_insumos" => count($insumos),
                    "seleccionados" => count(
                        array_filter(
                            $insumos,
                            function ($insumo) {
                                return $insumo["registrado"];
                            }
                        )
                    ),
                    "total_general" => number_format(
                        $totalGeneral,
                        2,
                        ".",
                        ""
                    )
                ]
            ];
    
        } finally {
    
            $stmt->close();
        }
    }



    public function listarInsumosPorTipoConDetalle(
        $idtipoinsumo,
        $iddetallecot
    ) {
        $idtipoinsumo = (int) $idtipoinsumo;
        $iddetallecot = (int) $iddetallecot;
    
        $sql = "SELECT
                    i.IDINSUMO AS 'ID',
                    i.NOMBREINSUMO AS 'Nombre insumo',
                    i.PRECIO8H AS 'Precio 8 horas',
                    i.PRECIO4H AS 'Precio 4 horas',
                    i.PRECIOSALAREMODELADA AS 'Precio Sala Remodelada',
                    i.PRECIOUNITARIO AS 'Precio unitario',
                    i.PRECIOVENTA AS 'Precio venta',
                    IFNULL(d.CANTIDAD, 0) AS CANTIDAD,
                    d.PRECIO AS PRECIO_REGISTRADO,
                    IFNULL(d.TOTAL, 0) AS TOTAL
    
                FROM cot_insumos AS i
    
                LEFT JOIN cot_detalle_insumos AS d
                    ON i.IDINSUMO = d.IDINSUMO
                    AND d.IDDETALLECOT = $iddetallecot
    
                WHERE i.IDTIPOINSUMO = $idtipoinsumo
    
                  AND EXISTS (
                      SELECT 1
                      FROM cot_detalle_cotizaciones AS dc
                      INNER JOIN cot_cotizaciones AS c
                          ON c.IDCOTIZACION = dc.IDCOTIZACION
                      WHERE dc.IDDETALLECOT = $iddetallecot
                        AND c.deleted_at IS NULL
                  )";
    
        return ejecutarConsulta($sql);
    }

  
    /**
     * Verifica si una cotización se encuentra disponible.
     */
    public function cotizacionDisponible($idcotizacion)
    {
        $idcotizacion = (int) $idcotizacion;
    
        if ($idcotizacion <= 0) {
            return false;
        }
    
        $sql = "SELECT IDCOTIZACION
                FROM cot_cotizaciones
                WHERE IDCOTIZACION = $idcotizacion
                  AND deleted_at IS NULL
                LIMIT 1";
    
        $registro = ejecutarConsultaSimpleFila($sql);
    
        return !empty($registro);
    }
    
    /**
     * Verifica si un detalle pertenece a una
     * cotización disponible.
     */
    public function detalleDisponible($iddetallecot)
    {
        $iddetallecot = (int) $iddetallecot;
    
        if ($iddetallecot <= 0) {
            return false;
        }
    
        $sql = "SELECT d.IDDETALLECOT
                FROM cot_detalle_cotizaciones AS d
                INNER JOIN cot_cotizaciones AS c
                    ON c.IDCOTIZACION = d.IDCOTIZACION
                WHERE d.IDDETALLECOT = $iddetallecot
                  AND c.deleted_at IS NULL
                LIMIT 1";
    
        $registro = ejecutarConsultaSimpleFila($sql);
    
        return !empty($registro);
    }
    
    /**
     * Bloquea una cotización disponible durante una transacción.
     */
    private function bloquearCotizacionDisponible($idcotizacion)
    {
        global $conexion;
    
        $idcotizacion = (int) $idcotizacion;
    
        if ($idcotizacion <= 0) {
            return false;
        }
    
        $stmt = $conexion->prepare(
            "SELECT IDCOTIZACION
             FROM cot_cotizaciones
             WHERE IDCOTIZACION = ?
               AND deleted_at IS NULL
             FOR UPDATE"
        );
    
        if (!$stmt) {
            return false;
        }
    
        $stmt->bind_param("i", $idcotizacion);
    
        if (!$stmt->execute()) {
            $stmt->close();
            return false;
        }
    
        $stmt->store_result();
    
        $disponible = $stmt->num_rows === 1;
    
        $stmt->close();
    
        return $disponible;
    }
    
    /**
     * Bloquea la cotización principal y verifica que el
     * detalle continúe perteneciendo a dicha cotización.
     */
    private function bloquearDetalleDisponible($iddetallecot)
    {
        global $conexion;
    
        $iddetallecot = (int) $iddetallecot;
    
        if ($iddetallecot <= 0) {
            return false;
        }
    
        $resultado = ejecutarConsultaSimpleFila(
            "SELECT IDCOTIZACION
             FROM cot_detalle_cotizaciones
             WHERE IDDETALLECOT = $iddetallecot"
        );
    
        if (empty($resultado['IDCOTIZACION'])) {
            return false;
        }
    
        $idcotizacion = (int) $resultado['IDCOTIZACION'];
    
        if (!$this->bloquearCotizacionDisponible($idcotizacion)) {
            return false;
        }
    
        $stmt = $conexion->prepare(
            "SELECT IDDETALLECOT
             FROM cot_detalle_cotizaciones
             WHERE IDDETALLECOT = ?
               AND IDCOTIZACION = ?
             FOR UPDATE"
        );
    
        if (!$stmt) {
            return false;
        }
    
        $stmt->bind_param(
            "ii",
            $iddetallecot,
            $idcotizacion
        );
    
        if (!$stmt->execute()) {
            $stmt->close();
            return false;
        }
    
        $stmt->store_result();
    
        $disponible = $stmt->num_rows === 1;
    
        $stmt->close();
    
        return $disponible;
    }
    
    public function guardarInsumo(
        $iddetallecot,
        $idinsumo,
        $cantidad,
        $precio,
        $total
    ) {
        global $conexion;
    
        $iddetallecot = filter_var(
            $iddetallecot,
            FILTER_VALIDATE_INT,
            ["options" => ["min_range" => 1]]
        );
    
        $idinsumo = filter_var(
            $idinsumo,
            FILTER_VALIDATE_INT,
            ["options" => ["min_range" => 1]]
        );
    
        $cantidad = filter_var(
            $cantidad,
            FILTER_VALIDATE_INT,
            [
                "options" => [
                    "min_range" => 1,
                    "max_range" => 2147483647
                ]
            ]
        );
    
        if (
            !$iddetallecot ||
            !$idinsumo ||
            $cantidad === false ||
            !is_numeric($precio)
        ) {
            return false;
        }
    
        $precio = (float) $precio;
    
        if (!is_finite($precio)) {
            return false;
        }
    
        $precio = round($precio, 2);
    
        // El total siempre se calcula desde PHP.
        // No se confía en el total enviado por JavaScript.
        $total = round($cantidad * $precio, 2);
    
        $limiteImporte = 99999999.99;
    
        if (
            !is_finite($total) ||
            abs($precio) > $limiteImporte ||
            abs($total) > $limiteImporte
        ) {
            return false;
        }
    
        $transaccionIniciada = false;
    
        try {
    
            if (!$conexion->begin_transaction()) {
    
                throw new \RuntimeException(
                    "No se pudo iniciar la transacción."
                );
            }
    
            $transaccionIniciada = true;
    
            /*
             * 1. Verificar y bloquear el detalle.
             * Impide modificar cotizaciones eliminadas.
             */
    
            if (!$this->bloquearDetalleDisponible($iddetallecot)) {
    
                throw new \RuntimeException(
                    "Detalle de cotización no disponible."
                );
            }
    
            /*
             * 2. Consultar las tarifas reales del insumo.
             */
    
            $stmt = $conexion->prepare(
                "SELECT
                    IDINSUMO,
                    ESTADOINS,
                    PRECIO4H,
                    PRECIO8H,
                    PRECIOSALAREMODELADA,
                    PRECIOUNITARIO,
                    PRECIOVENTA
                 FROM cot_insumos
                 WHERE IDINSUMO = ?
                 FOR UPDATE"
            );
    
            if (!$stmt) {
    
                throw new \RuntimeException(
                    "No se pudo consultar el catálogo."
                );
            }
    
            $stmt->bind_param("i", $idinsumo);
    
            if (!$stmt->execute()) {
    
                $stmt->close();
    
                throw new \RuntimeException(
                    "No se pudo verificar el catálogo."
                );
            }
    
            $resultado = $stmt->get_result();
    
            $insumo = $resultado
                ? $resultado->fetch_assoc()
                : null;
    
            $stmt->close();
    
            if (!$insumo) {
    
                throw new \RuntimeException(
                    "El insumo seleccionado no existe."
                );
            }
    
            /*
             * 3. Recuperar el precio registrado anteriormente.
             */
    
            $stmt = $conexion->prepare(
                "SELECT
                    IDDETALLEINSUMO,
                    PRECIO
                 FROM cot_detalle_insumos
                 WHERE IDDETALLECOT = ?
                   AND IDINSUMO = ?
                 FOR UPDATE"
            );
    
            if (!$stmt) {
    
                throw new \RuntimeException(
                    "No se pudo verificar el insumo registrado."
                );
            }
    
            $stmt->bind_param(
                "ii",
                $iddetallecot,
                $idinsumo
            );
    
            if (!$stmt->execute()) {
    
                $stmt->close();
    
                throw new \RuntimeException(
                    "No se pudo consultar el insumo registrado."
                );
            }
    
            $resultado = $stmt->get_result();
    
            if (!$resultado) {
    
                $stmt->close();
    
                throw new \RuntimeException(
                    "No se pudo recuperar el registro."
                );
            }
    
            if ($resultado->num_rows > 1) {
    
                $stmt->close();
    
                throw new \RuntimeException(
                    "Se encontraron insumos duplicados."
                );
            }
    
            $registro = $resultado->fetch_assoc();
    
            $stmt->close();
    
            $existe = !empty($registro);
    
            /*
             * No permitir agregar nuevos insumos inactivos.
             */
    
            if (
                !$existe &&
                (int) $insumo["ESTADOINS"] !== 1
            ) {
    
                throw new \RuntimeException(
                    "El insumo no está disponible."
                );
            }
    
            /*
             * 4. Identificar las tarifas disponibles.
             * NULL significa ausencia de tarifa.
             * Cero es una tarifa válida.
             */
    
            $camposTarifa = [
                "PRECIO4H",
                "PRECIO8H",
                "PRECIOSALAREMODELADA",
                "PRECIOUNITARIO",
                "PRECIOVENTA"
            ];
    
            $tarifas = [];
    
            foreach ($camposTarifa as $campo) {
    
                if (
                    $insumo[$campo] !== null &&
                    $insumo[$campo] !== ""
                ) {
    
                    $tarifas[] = (int) round(
                        (float) $insumo[$campo] * 100
                    );
                }
            }
    
            $precioCentavos = (int) round(
                $precio * 100
            );
    
            $admitePrecioManual = count($tarifas) === 0;
    
            /*
             * 5. Validar las reglas comerciales.
             */
    
            if (!$admitePrecioManual) {
    
                $tarifaValida = in_array(
                    $precioCentavos,
                    $tarifas,
                    true
                );
    
                $conservaPrecioRegistrado =
                    $existe &&
                    $registro["PRECIO"] !== null &&
                    $precioCentavos === (int) round(
                        (float) $registro["PRECIO"] * 100
                    );
    
                if (
                    !$tarifaValida &&
                    !$conservaPrecioRegistrado
                ) {
    
                    throw new \RuntimeException(
                        "El precio no corresponde a una tarifa disponible."
                    );
                }
    
                /*
                 * No crear nuevos descuentos en insumos
                 * que tienen tarifas definidas.
                 *
                 * Se permite conservar un precio histórico.
                 */
    
                if (
                    $precio < 0 &&
                    !$conservaPrecioRegistrado
                ) {
    
                    throw new \RuntimeException(
                        "El insumo no admite descuentos manuales."
                    );
                }
            }
    
            /*
             * Los insumos sin tarifa admiten precios
             * positivos, cero y negativos.
             */
    
            /*
             * 6. Actualizar o insertar.
             */
    
            if ($existe) {
    
                $stmt = $conexion->prepare(
                    "UPDATE cot_detalle_insumos
                     SET CANTIDAD = ?,
                         PRECIO = ?,
                         TOTAL = ?
                     WHERE IDDETALLECOT = ?
                       AND IDINSUMO = ?"
                );
    
                if (!$stmt) {
    
                    throw new \RuntimeException(
                        "No se pudo preparar la actualización."
                    );
                }
    
                $stmt->bind_param(
                    "iddii",
                    $cantidad,
                    $precio,
                    $total,
                    $iddetallecot,
                    $idinsumo
                );
    
            } else {
    
                $stmt = $conexion->prepare(
                    "INSERT INTO cot_detalle_insumos (
                        IDDETALLECOT,
                        IDINSUMO,
                        CANTIDAD,
                        PRECIO,
                        TOTAL
                    ) VALUES (?, ?, ?, ?, ?)"
                );
    
                if (!$stmt) {
    
                    throw new \RuntimeException(
                        "No se pudo preparar el registro."
                    );
                }
    
                $stmt->bind_param(
                    "iiidd",
                    $iddetallecot,
                    $idinsumo,
                    $cantidad,
                    $precio,
                    $total
                );
            }
    
            $guardado = $stmt->execute();
    
            $stmt->close();
    
            if (!$guardado) {
    
                throw new \RuntimeException(
                    "No se pudo guardar el insumo."
                );
            }
    
            if (!$conexion->commit()) {
    
                throw new \RuntimeException(
                    "No se pudo confirmar el registro."
                );
            }
    
            $transaccionIniciada = false;
    
            return true;
    
        } catch (\Throwable $e) {
    
            if ($transaccionIniciada) {
    
                $conexion->rollback();
            }
    
            error_log(
                "[COTIZADOR_GUARDAR_INSUMO] " .
                $e->getMessage()
            );
    
            return false;
        }
    }
    
    public function eliminarInsumo(
        $iddetallecot,
        $idinsumo
    ) {
        global $conexion;
    
        $iddetallecot = (int) $iddetallecot;
        $idinsumo = (int) $idinsumo;
    
        if ($iddetallecot <= 0 || $idinsumo <= 0) {
            return false;
        }
    
        try {
    
            $conexion->begin_transaction();
    
            if (!$this->bloquearDetalleDisponible($iddetallecot)) {
                throw new \RuntimeException(
                    "Detalle de cotización no disponible."
                );
            }
    
            $stmt = $conexion->prepare(
                "DELETE FROM cot_detalle_insumos
                 WHERE IDDETALLECOT = ?
                   AND IDINSUMO = ?"
            );
    
            if (!$stmt) {
                throw new \RuntimeException(
                    "No se pudo preparar la operación."
                );
            }
    
            $stmt->bind_param(
                "ii",
                $iddetallecot,
                $idinsumo
            );
    
            $resultado = $stmt->execute();
    
            $stmt->close();
    
            if (!$resultado) {
                throw new \RuntimeException(
                    "No se pudo retirar el insumo."
                );
            }
    
            $conexion->commit();
    
            return true;
    
        } catch (\Throwable $e) {
    
            $conexion->rollback();
    
            error_log(
                "[COTIZADOR_ELIMINAR_INSUMO] " .
                $e->getMessage()
            );
    
            return false;
        }
    }

}

?>