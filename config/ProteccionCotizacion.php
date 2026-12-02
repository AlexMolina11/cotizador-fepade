<?php

/**
 * Proteccion de documentos de cotizaciones.
 * Impide consultar cotizaciones inexistentes o eliminadas logicamente.
 */

function protegerDocumentoCotizacion($conexion, $idcotizacion)
{
    $id = filter_var(
        $idcotizacion,
        FILTER_VALIDATE_INT,
        array('options' => array('min_range' => 1))
    );

    if ($id === false || $id === null) {
        http_response_code(400);
        header('Content-Type: text/plain; charset=utf-8');
        exit('Identificador de cotizacion invalido.');
    }

    $stmt = $conexion->prepare(
        'SELECT IDCOTIZACION
         FROM cot_cotizaciones
         WHERE IDCOTIZACION = ?
           AND deleted_at IS NULL
         LIMIT 1'
    );

    if (!$stmt) {
        error_log('[PROTECCION_COTIZACION] Error preparando consulta');
        http_response_code(500);
        exit('No se pudo verificar la cotizacion.');
    }

    $stmt->bind_param('i', $id);

    if (!$stmt->execute()) {
        $stmt->close();
        error_log('[PROTECCION_COTIZACION] Error ejecutando consulta');
        http_response_code(500);
        exit('No se pudo verificar la cotizacion.');
    }

    $stmt->store_result();
    $existe = $stmt->num_rows > 0;
    $stmt->close();

    if (!$existe) {
        http_response_code(404);
        header('Content-Type: text/plain; charset=utf-8');
        exit('Cotizacion no disponible.');
    }

    return $id;
}

/**
 * Impide consultar documentos de detalles asociados
 * a cotizaciones no disponibles.
 */
function protegerDocumentoDetalleCotizacion(
    $conexion,
    $iddetallecot
) {
    $id = filter_var(
        $iddetallecot,
        FILTER_VALIDATE_INT,
        array(
            'options' => array(
                'min_range' => 1
            )
        )
    );

    if ($id === false || $id === null) {
        http_response_code(400);
        header('Content-Type: text/plain; charset=utf-8');
        exit('Identificador de detalle invalido.');
    }

    $stmt = $conexion->prepare(
        'SELECT d.IDDETALLECOT
         FROM cot_detalle_cotizaciones d
         INNER JOIN cot_cotizaciones c
             ON c.IDCOTIZACION = d.IDCOTIZACION
         WHERE d.IDDETALLECOT = ?
           AND c.deleted_at IS NULL
         LIMIT 1'
    );

    if (!$stmt) {
        error_log(
            '[PROTECCION_DETALLE] Error preparando consulta'
        );

        http_response_code(500);
        exit('No se pudo verificar el detalle.');
    }

    $stmt->bind_param('i', $id);

    if (!$stmt->execute()) {
        $stmt->close();

        error_log(
            '[PROTECCION_DETALLE] Error ejecutando consulta'
        );

        http_response_code(500);
        exit('No se pudo verificar el detalle.');
    }

    $stmt->store_result();

    $existe = $stmt->num_rows > 0;

    $stmt->close();

    if (!$existe) {
        http_response_code(404);

        header(
            'Content-Type: text/plain; charset=utf-8'
        );

        exit('El detalle de cotizacion no esta disponible.');
    }

    return $id;
}
