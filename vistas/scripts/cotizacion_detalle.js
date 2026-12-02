var tabla;
var guardandoEncabezado = false;

//Función que se ejecuta al inicio

function init(){

    mostrarform(false);

    listar();

    $("#formulario").on("submit",function(e)
    {
	 guardaryeditar(e);
    });

    //$("#btnVistaPrevia").hide();

    //Cargamos los items para las cotizaciones

    $.post("../ajax/cotizacion_detalle.php?op=selectCotizacion", function(r) {

        $("#idcotizacion").html(r);

        $("#idcotizacion").selectpicker('refresh');

        $("#bsc_cotizacion").html(r);

        $("#bsc_cotizacion").selectpicker('refresh');

        

        // 👇 MOVER ESTA LÓGICA AQUÍ (después de cargar las opciones)

        var idcotizacionUrl = getParameterByName("idcotizacionnew");

        if (idcotizacionUrl) {

            mostrarform(true);

            console.log("ID desde URL:", idcotizacionUrl);

            

            // Usar .val() en lugar de .html()

            $("#idcotizacion").val(idcotizacionUrl);

            $("#idcotizacion").selectpicker('refresh');

            

            // Verificar si se estableció correctamente

            console.log("Valor seleccionado:", $("#idcotizacion").val());

        }

    });

    CatalogoInsumos.iniciar();

    $('#horainicot').timepicker({

        timeFormat: 'H:i:s',

        minTime: '05:00', // 11:45:00 AM,

        maxHour: 20,

        maxMinutes: 30,

        interval: 30 // 15 minutes

    });

    $('#horafincot').timepicker({

       timeFormat: 'H:i:s',

        minTime: '05:00:00', // 11:45:00 AM,

        maxHour: 20,

        maxMinutes: 30,

        interval: 30 // 15 minutes

    });



    //Mostrar el total de horas

    $("#horainicot, #horafincot")
    .off(".duracionDetalle")
    .on(
        "change.duracionDetalle input.duracionDetalle",
        function () {
            actualizarDuracionDetalle();
        }
    );

}

/**
 * Recalcula las dimensiones del listado de detalles
 * después de mostrar nuevamente su contenedor.
 */
function ajustarTablaDetalles() {

    setTimeout(function () {

        if (!$("#listadoregistros").is(":visible")) {
            return;
        }

        if (!$.fn.dataTable.isDataTable("#tbllistado")) {
            return;
        }

        $("#tbllistado").css("width", "100%");

        var dataTable = $("#tbllistado").DataTable();

        dataTable.columns.adjust();

        if (
            dataTable.responsive &&
            typeof dataTable.responsive.recalc === "function"
        ) {

            dataTable.responsive.recalc();
        }

    }, 150);
}

function horaDetalleEnSegundos(hora) {

    var partes = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/
        .exec(String(hora || ""));

    if (!partes) {
        return null;
    }

    return (
        Number(partes[1]) * 3600 +
        Number(partes[2]) * 60 +
        Number(partes[3] || 0)
    );
}


function formatearDuracionDetalle(segundos) {

    var horas = Math.floor(segundos / 3600);

    var minutos = Math.floor(
        (segundos % 3600) / 60
    );

    var segundosRestantes = segundos % 60;

    function completar(valor) {
        return ("0" + valor).slice(-2);
    }

    return completar(horas) + ":" +
           completar(minutos) + ":" +
           completar(segundosRestantes);
}


function actualizarDuracionDetalle() {

    var inicio = horaDetalleEnSegundos(
        $("#horainicot").val()
    );

    var fin = horaDetalleEnSegundos(
        $("#horafincot").val()
    );

    $("#horafincot").css("border-color", "");

    if (
        inicio === null ||
        fin === null ||
        fin <= inicio
    ) {

        $("#duracion").val("");

        return null;
    }

    var diferencia = fin - inicio;

    $("#duracion").val(
        formatearDuracionDetalle(diferencia)
    );

    return diferencia;
}

//Función limpiar

function limpiarFiltrosDetalle() {

    // Restablecer filtros externos.

    $("#bsc_fecha").val("");

    $("#bsc_cotizacion")
        .val("")
        .selectpicker("refresh");

    // Restablecer búsqueda y paginación
    // sin reconstruir la tabla.

    if ($.fn.dataTable.isDataTable("#tbllistado")) {

        tabla = $("#tbllistado").DataTable();

        tabla.search("");

        tabla.columns().search("");

        tabla.ajax.reload(null, true);

    } else {

        listar();
    }
}


//Función mostrar formulario

function mostrarform(flag) {

    limpiar();

    if (flag) {

        $("#listadoregistros").hide();

        $("#formularioregistros").show();

        $("#btnGuardar").prop("disabled",false);

        $("#btnagregar").hide()



        var iddetallecot = $("#iddetallecot").val();

        if (iddetallecot && iddetallecot != "") {

            $("#seccion_insumos").show();

        } else {

            $("#seccion_insumos").hide();

        }

    }else{

        $("#listadoregistros").show();
        
        ajustarTablaDetalles();

        $("#formularioregistros").hide(); 

        $("#btnagregar").show() 

    }

}



//Función cancelarform

function cancelarform() {

    if (guardandoEncabezado) {
        return;
    }

    CatalogoInsumos.confirmarSalida(function () {

        mostrarform(false);
    });
}


//Función listar


// =============================================
// EXPORTACIONES COMPLETAS DE DETALLES
// =============================================

var exportandoDetalles = false;

function botonesExportacionDetalles() {

    var opciones = {
        columns: [0, 1, 2, 3, 4, 5, 6]
    };

    return [

        {
            extend: "copyHtml5",
            text: "Copiar",
            title: "Detalles de cotizaciones",
            footer: false,
            exportOptions: opciones,
            action: function (e, dt, button, config) {

                exportarDetallesCompletos(
                    "copyHtml5", e, dt, button, config, this
                );
            }
        },

        {
            extend: "excelHtml5",
            text: "Excel",
            title: "Detalles de cotizaciones",
            filename: "Detalles_de_cotizaciones",
            footer: false,
            exportOptions: opciones,
            action: function (e, dt, button, config) {

                exportarDetallesCompletos(
                    "excelHtml5", e, dt, button, config, this
                );
            }
        },

        {
            extend: "pdfHtml5",
            text: "PDF",
            title: "Detalles de cotizaciones",
            filename: "Detalles_de_cotizaciones",
            orientation: "landscape",
            pageSize: "A4",
            footer: false,
            exportOptions: opciones,
            action: function (e, dt, button, config) {

                exportarDetallesCompletos(
                    "pdfHtml5", e, dt, button, config, this
                );
            }
        },

        {
            extend: "print",
            text: "Imprimir",
            title: "Detalles de cotizaciones",
            footer: false,
            exportOptions: opciones,
            action: function (e, dt, button, config) {

                exportarDetallesCompletos(
                    "print", e, dt, button, config, this
                );
            }
        }
    ];
}


// Convertir los valores HTML del listado
// en texto para las exportaciones.

function textoExportacionDetalle(valor) {

    if (valor === null || valor === undefined) {
        return "";
    }

    var documento = new DOMParser().parseFromString(
        String(valor),
        "text/html"
    );

    return (documento.body.textContent || "").trim();
}


// Generar los encabezados y filas.
// La columna Opciones queda excluida.

function prepararDatosExportacionDetalles(dt, registros) {

    var encabezados = [];

    for (var i = 0; i < 7; i++) {

        encabezados.push(
            $(dt.column(i).header()).text().trim()
        );
    }

    var filas = registros.map(function (registro) {

        var fila = [];

        for (var columna = 0; columna < 7; columna++) {

            fila.push(
                textoExportacionDetalle(registro[columna])
            );
        }

        return fila;
    });

    return {
        header: encabezados,
        body: filas,
        footer: null
    };
}


// Mostrar indicador de exportacion.

function mostrarEstadoExportacionDetalles(mostrar) {

    var aviso = $("#aviso-exportacion-detalles");

    if (mostrar) {

        if (!aviso.length) {

            aviso = $("<div>", {
                id: "aviso-exportacion-detalles",
                class: "alert alert-info",
                role: "status"
            });

            aviso.css({
                marginTop: "10px",
                marginBottom: "10px"
            });

            $("#tbllistado_wrapper").prepend(aviso);
        }

        aviso.empty().append(
            $("<i>", {
                class: "fa fa-spinner fa-spin"
            })
        ).append(
            document.createTextNode(
                " Preparando exportacion completa. Espere un momento..."
            )
        );

    } else {

        aviso.remove();
    }
}


// Impresion independiente.
// La ventana se abre desde el clic original
// para evitar bloqueadores de ventanas emergentes.

function imprimirDetallesCompletos(ventana, datos) {

    if (!ventana || ventana.closed) {
        throw new Error("La ventana de impresion no esta disponible.");
    }

    var doc = ventana.document;

    doc.open();

    doc.write(
        '<!DOCTYPE html>' +
        '<html lang="es">' +
        '<head>' +
        '<meta charset="UTF-8">' +
        '<title>Detalles de cotizaciones</title>' +
        '<style>' +
        'body{font-family:Arial,sans-serif;padding:20px;color:#222}' +
        'h1{font-size:22px;margin-bottom:8px}' +
        'p{font-size:12px;margin-bottom:18px}' +
        'table{width:100%;border-collapse:collapse;font-size:11px}' +
        'th,td{border:1px solid #ccc;padding:7px;text-align:left}' +
        'th{background:#eaeaea}' +
        'thead{display:table-header-group}' +
        'tr{page-break-inside:avoid}' +
        '@page{size:A4 landscape;margin:12mm}' +
        '@media print{body{padding:0}}' +
        '</style>' +
        '</head><body></body></html>'
    );

    doc.close();

    var titulo = doc.createElement("h1");

    titulo.textContent = "Detalles de cotizaciones";

    doc.body.appendChild(titulo);

    var resumen = doc.createElement("p");

    resumen.textContent =
        "Total de registros: " + datos.body.length;

    doc.body.appendChild(resumen);

    var tablaImpresion = doc.createElement("table");
    var thead = doc.createElement("thead");
    var tr = doc.createElement("tr");

    datos.header.forEach(function (valor) {

        var th = doc.createElement("th");

        th.textContent = valor;

        tr.appendChild(th);
    });

    thead.appendChild(tr);
    tablaImpresion.appendChild(thead);

    var tbody = doc.createElement("tbody");

    datos.body.forEach(function (fila) {

        var registro = doc.createElement("tr");

        fila.forEach(function (valor) {

            var td = doc.createElement("td");

            td.textContent = valor;

            registro.appendChild(td);
        });

        tbody.appendChild(registro);
    });

    tablaImpresion.appendChild(tbody);

    doc.body.appendChild(tablaImpresion);

    ventana.focus();

    ventana.setTimeout(function () {

        if (!ventana.closed) {
            ventana.print();
        }

    }, 300);
}


// Copiar todos los resultados.
// Si el navegador no permite acceso automatico
// al portapapeles, ofrecer copia manual.

function copiarDetallesCompletos(datos) {

    function limpiarCelda(valor) {

        return String(valor).replace(/[\t\r\n]+/g, " ");
    }

    var texto = [datos.header].concat(datos.body)
        .map(function (fila) {

            return fila.map(limpiarCelda).join("\t");

        }).join("\n");

    function copiaManual() {

        var contenido = $("<div>");

        contenido.append(
            $("<p>").text(
                "Presione Ctrl+C para copiar los " +
                datos.body.length + " registros."
            )
        );

        var campo = $("<textarea>", {
            readonly: true,
            class: "form-control",
            rows: 10
        }).val(texto);

        contenido.append(campo);

        var dialogo = bootbox.dialog({
            title: "Copiar detalles de cotizaciones",
            message: contenido,
            buttons: {
                cerrar: {
                    label: "Cerrar",
                    className: "btn-default"
                }
            }
        });

        dialogo.on("shown.bs.modal", function () {

            campo.focus();
            campo[0].select();
        });
    }

    if (navigator.clipboard &&
        navigator.clipboard.writeText) {

        navigator.clipboard.writeText(texto).then(
            function () {

                bootbox.alert(
                    "Se copiaron correctamente " +
                    datos.body.length + " registros."
                );
            },
            copiaManual
        );

    } else {

        copiaManual();
    }
}


// Consultar todos los registros utilizando
// los mismos parametros del listado visible.


// ==========================================================
// REPORTE PDF INSTITUCIONAL DE DETALLES
// ==========================================================

function generarPDFDetalles(datos, parametros) {

    if (typeof pdfMake === "undefined") {

        throw new Error(
            "La libreria PDF no esta disponible."
        );
    }

    if (!datos || !Array.isArray(datos.body)) {

        throw new Error(
            "No se recibieron los datos del reporte."
        );
    }

    parametros = parametros || {};

    var ahora = new Date();

    var fechaGeneracion =
        ahora.toLocaleDateString("es-SV") +
        " " +
        ahora.toLocaleTimeString("es-SV", {
            hour: "2-digit",
            minute: "2-digit"
        });

    var encabezados = [
        "N°",
        "Referencia",
        "Fecha",
        "Hora inicio",
        "Hora fin",
        "Cantidad participantes",
        "Estado"
    ];

    var cuerpo = [
        encabezados.map(function (nombre) {

            return {
                text: nombre,
                style: "encabezadoTabla"
            };
        })
    ];

    datos.body.forEach(function (fila) {

        if (fila.length !== 7) {

            throw new Error(
                "El reporte debe contener siete columnas."
            );
        }

        cuerpo.push(

            fila.map(function (valor, indice) {

                return {
                    text: String(
                        valor == null ? "" : valor
                    ),

                    style: "celdaTabla",

                    bold: indice === 1,

                    alignment: indice === 1
                        ? "left"
                        : "center"
                };
            })
        );
    });

    var filtros = [];

    if (parametros.fecha) {

        filtros.push(
            "Fecha: " + parametros.fecha
        );
    }

    if (parametros.cotizacion) {

        filtros.push(
            "ID cotización: " + parametros.cotizacion
        );
    }

    if (parametros.search &&
        parametros.search.value) {

        filtros.push(
            "Búsqueda: " + parametros.search.value
        );
    }

    var documento = {

        pageSize: "A4",

        pageOrientation: "landscape",

        pageMargins: [28, 58, 28, 42],

        info: {
            title: "Reporte de detalles de cotizaciones",
            author: "FEPADE",
            subject: "Detalles de cotizaciones"
        },

        defaultStyle: {
            fontSize: 9,
            color: "#263238"
        },

        header: function () {

            return {

                margin: [28, 17, 28, 0],

                stack: [

                    {
                        columns: [

                            {
                                text: "FEPADE",
                                fontSize: 21,
                                bold: true,
                                color: "#009f53"
                            },

                            {
                                text: "SISTEMA DE COTIZACIONES",
                                fontSize: 9,
                                color: "#64748b",
                                alignment: "right",
                                margin: [0, 7, 0, 0]
                            }
                        ]
                    },

                    {
                        canvas: [
                            {
                                type: "line",
                                x1: 0,
                                y1: 5,
                                x2: 785,
                                y2: 5,
                                lineWidth: 2,
                                lineColor: "#009f53"
                            }
                        ]
                    }
                ]
            };
        },

        footer: function (pagina, paginas) {

            return {

                margin: [28, 10, 28, 0],

                columns: [

                    {
                        text: "FEPADE | Sistema de Cotizaciones",
                        fontSize: 8,
                        color: "#64748b"
                    },

                    {
                        text: "Generado: " + fechaGeneracion,
                        fontSize: 8,
                        alignment: "center",
                        color: "#64748b"
                    },

                    {
                        text: "Página " + pagina + " de " + paginas,
                        fontSize: 8,
                        alignment: "right",
                        color: "#64748b"
                    }
                ]
            };
        },

        content: [

            {
                text: "Reporte de detalles de cotizaciones",
                fontSize: 19,
                bold: true,
                margin: [0, 0, 0, 8]
            },

            {
                columns: [

                    {
                        text: [
                            {
                                text: "Registros: ",
                                bold: true
                            },
                            datos.body.length.toLocaleString(
                                "en-US"
                            )
                        ]
                    },

                    {
                        text: [
                            {
                                text: "Fecha de generación: ",
                                bold: true
                            },
                            fechaGeneracion
                        ],

                        alignment: "right"
                    }
                ],

                margin: [0, 0, 0, 8]
            },

            {
                text: filtros.length
                    ? filtros.join(" | ")
                    : "Listado general de detalles disponibles.",

                color: "#64748b",

                margin: [0, 0, 0, 12]
            },

            {
                table: {

                    headerRows: 1,

                    dontBreakRows: true,

                    widths: [
                        35,
                        "*",
                        85,
                        75,
                        75,
                        105,
                        85
                    ],

                    body: cuerpo
                },

                layout: {

                    fillColor: function (fila) {

                        if (fila === 0) {

                            return "#008c49";
                        }

                        return fila % 2 === 0
                            ? "#f2f5f4"
                            : "#ffffff";
                    },

                    hLineWidth: function (i) {

                        return i === 0 ? 0 : 0.35;
                    },

                    vLineWidth: function () {

                        return 0;
                    },

                    hLineColor: function () {

                        return "#dce3df";
                    },

                    paddingLeft: function () {

                        return 5;
                    },

                    paddingRight: function () {

                        return 5;
                    },

                    paddingTop: function () {

                        return 6;
                    },

                    paddingBottom: function () {

                        return 6;
                    }
                }
            }
        ],

        styles: {

            encabezadoTabla: {
                fontSize: 9,
                bold: true,
                color: "#ffffff"
            },

            celdaTabla: {
                fontSize: 9,
                lineHeight: 1.15
            }
        }
    };

    pdfMake.createPdf(documento).download(
        "Detalles_de_Cotizaciones_FEPADE.pdf"
    );
}


function exportarDetallesCompletos(
    tipo, e, dt, button, config, contexto
) {

    if (exportandoDetalles) {
        return;
    }

    if (dt.settings()[0].jqXHR &&
        dt.settings()[0].jqXHR.readyState !== 4) {

        bootbox.alert(
            "Espere a que finalice la carga del listado."
        );

        return;
    }

    var parametrosActuales = dt.ajax.params();

    if (!parametrosActuales) {

        bootbox.alert(
            "El listado todavia no esta disponible."
        );

        return;
    }

    var parametros = $.extend(
        true, {}, parametrosActuales
    );

    parametros.start = 0;
    parametros.length = -1;

    // Compatibilidad con parametros antiguos.
    parametros.iDisplayStart = 0;
    parametros.iDisplayLength = -1;

    var ventana = null;

    if (tipo === "print") {

        ventana = window.open("", "_blank");

        if (!ventana) {

            bootbox.alert(
                "Permita las ventanas emergentes " +
                "para poder imprimir."
            );

            return;
        }

        ventana.document.title = "Preparando impresion";

        ventana.document.body.textContent =
            "Preparando los registros. Espere un momento...";
    }

    exportandoDetalles = true;

    dt.buttons().disable();

    mostrarEstadoExportacionDetalles(true);

    $.ajax({

        url: "../ajax/cotizacion_detalle.php?op=listar",

        type: "GET",

        dataType: "json",

        data: parametros,

        cache: false,

        timeout: 120000

    }).done(function (respuesta) {

        try {

            if (!respuesta || respuesta.error) {

                throw new Error(
                    respuesta && respuesta.error
                        ? respuesta.error
                        : "Respuesta no disponible."
                );
            }

            var registros = respuesta.data;

            if (!Array.isArray(registros)) {

                throw new Error(
                    "La respuesta del listado no es valida."
                );
            }

            var totalFiltrado = Number(
                respuesta.recordsFiltered
            );

            if (!isFinite(totalFiltrado) ||
                registros.length !== totalFiltrado) {

                throw new Error(
                    "No se recibieron todos los registros. " +
                    "Intente nuevamente."
                );
            }

            if (!registros.length) {

                if (ventana && !ventana.closed) {
                    ventana.close();
                }

                bootbox.alert(
                    "No hay registros para exportar " +
                    "con los filtros seleccionados."
                );

                return;
            }

            var datos = prepararDatosExportacionDetalles(
                dt, registros
            );

            
            if (tipo === "pdfHtml5") {

                generarPDFDetalles(
                    datos,
                    dt.ajax.params()
                );

                return;
            }

            if (tipo === "print") {

                imprimirDetallesCompletos(ventana, datos);

                return;
            }

            if (tipo === "copyHtml5") {

                copiarDetallesCompletos(datos);

                return;
            }

            // Reutilizar las acciones originales de
            // DataTables Buttons para Excel y PDF.

            var accionOriginal =
                $.fn.dataTable.ext.buttons[tipo].action;

            var exportDataOriginal =
                dt.buttons.exportData;

            try {

                // Sustituir temporalmente los datos
                // de exportacion, no la tabla visible.

                dt.buttons.exportData = function () {

                    return datos;
                };

                accionOriginal.call(
                    contexto, e, dt, button, config
                );

            } finally {

                dt.buttons.exportData =
                    exportDataOriginal;
            }

        } catch (error) {

            if (ventana && !ventana.closed) {
                ventana.close();
            }

            console.error(
                "Error de exportacion:", error
            );

            bootbox.alert(
                $("<div>").text(
                    error.message ||
                    "No se pudo completar la exportacion."
                ).html()
            );
        }

    }).fail(function (xhr, estado) {

        if (ventana && !ventana.closed) {
            ventana.close();
        }

        bootbox.alert(
            estado === "timeout"
                ? "La exportacion excedio el tiempo de espera."
                : "No se pudo obtener la informacion. " +
                  "Verifique su conexion e intente nuevamente."
        );

    }).always(function () {

        exportandoDetalles = false;

        mostrarEstadoExportacionDetalles(false);

        dt.buttons().enable();
    });
}



// ==========================================================
// PRESENTACION DEL LISTADO DE DETALLES
// ==========================================================

function actualizarResumenDetalles(api) {

    var respuesta = api.ajax.json();

    if (!respuesta || respuesta.error) {

        $("#cot-detalle-total").text("—");
        $("#cot-detalle-filtrados").hide();

        return;
    }

    var total = Number(respuesta.recordsTotal);
    var filtrados = Number(respuesta.recordsFiltered);

    if (!isFinite(total) || !isFinite(filtrados)) {

        return;
    }

    $("#cot-detalle-total").text(
        total.toLocaleString("en-US")
    );

    $("#cot-detalle-total-filtrado").text(
        filtrados.toLocaleString("en-US")
    );

    $("#cot-detalle-filtrados").toggle(
        total !== filtrados
    );
}

function presentarEstadosDetalles(api) {

    api.rows({page: "current"}).every(function () {

        var fila = this.node();

        var celda = $("td", fila).eq(6);

        if (!celda.length) {

            return;
        }

        var estado = $.trim(celda.text());

        var normalizado = estado.toLowerCase();

        var clase = "cot-estado-neutro";

        if (normalizado === "activada") {

            clase = "cot-estado-verde";

        } else if (normalizado === "desactivada") {

            clase = "cot-estado-rojo";
        }

        celda.empty().append(
            $("<span>", {
                "class": "cot-estado " + clase
            }).text(estado)
        );
    });
}


function listar() {

    // Si la tabla ya existe, actualizar únicamente
    // los registros sin reconstruir DataTables.

    if ($.fn.dataTable.isDataTable("#tbllistado")) {

        tabla = $("#tbllistado").DataTable();

        tabla.ajax.reload(null, true);

        return;
    }

    var fecha = $("#bsc_fecha").val();
    var cotizacion = $("#bsc_cotizacion").val();

    tabla = $("#tbllistado").dataTable({

        responsive: true,

        processing: true,

        serverSide: true,

        searching: true,

        ordering: true,

        paging: true,

        lengthChange: true,

        pageLength: 10,

        lengthMenu: [
            [5, 10, 25, 50, 100],
            [5, 10, 25, 50, 100]
        ],

        searchDelay: 400,

        dom: 'Blfrtip',

        
        buttons: botonesExportacionDetalles(),

        drawCallback: function () {

            var api = this.api();

            actualizarResumenDetalles(api);

            presentarEstadosDetalles(api);
        },


        ajax: {

            url: '../ajax/cotizacion_detalle.php?op=listar',

            type: 'GET',

            dataType: 'json',

            data: function (d) {

                d.fecha = $("#bsc_fecha").val() || "";

                d.cotizacion =
                    $("#bsc_cotizacion").val() || "";

            },

            error: function (xhr) {

                console.error(
                    "Error cargando detalles:",
                    xhr.responseText
                );

                bootbox.alert(
                    "No se pudo cargar el listado de detalles. " +
                    "Por favor, intente nuevamente."
                );

            }

        },

        columnDefs: [

            {
                width: '5%',
                targets: 0
            },

            {
                width: '25%',
                targets: 1
            },

            {
                width: '12%',
                targets: 2
            },

            {
                width: '10%',
                targets: 3
            },

            {
                width: '10%',
                targets: 4
            },

            {
                width: '15%',
                targets: 5
            },

            {
                width: '10%',
                targets: 6
            },

            {
                width: '13%',
                targets: 7,
                orderable: false,
                searchable: false
            }

        ],

        destroy: false,

        order: [
            [0, "desc"]
        ],

        language: {

            processing:
                "Cargando detalles de cotizaciones...",

            lengthMenu:
                "Mostrar _MENU_ registros",

            zeroRecords:
                "No se encontraron resultados",

            emptyTable:
                "No hay detalles de cotizaciones disponibles",

            info:
                "Mostrando registros del _START_ al _END_ " +
                "de un total de _TOTAL_ registros",

            infoEmpty:
                "Mostrando 0 registros",

            infoFiltered:
                "(filtrado de un total de _MAX_ registros)",

            infoThousands: ",",

            search: "Buscar:",

            loadingRecords: "Cargando...",

            paginate: {

                first: "Primero",

                last: "Último",

                next: "Siguiente",

                previous: "Anterior"

            },

            aria: {

                sortAscending:
                    ": Activar para ordenar ascendentemente",

                sortDescending:
                    ": Activar para ordenar descendentemente"

            }

        }

    }).DataTable();

}



//Función para guardar o editar

function guardaryeditar(e) {

    e.preventDefault();
    
    if (!CatalogoInsumos.puedeSalir()) {
        return;
    }

    if (guardandoEncabezado) {
        return;
    }

    var idcotizacion = $("#idcotizacion").val();

    var participantes = Number(
        $("#cantpar").val()
    );

    var fecha = $("#fechacot").val();

    if (!idcotizacion) {

        bootbox.alert(
            "Seleccione una cotización."
        );

        return;
    }

    if (
        !Number.isInteger(participantes) ||
        participantes <= 0 ||
        participantes > 2147483647
    ) {

        bootbox.alert(
            "Ingrese una cantidad válida de participantes."
        );

        $("#cantpar").focus();

        return;
    }

    if (!fecha) {

        bootbox.alert(
            "Seleccione la fecha del evento."
        );

        $("#fechacot").focus();

        return;
    }

    var duracion = actualizarDuracionDetalle();

    if (duracion === null) {

        bootbox.alert(
            "La hora de finalización debe ser posterior " +
            "a la hora de inicio."
        );

        $("#horafincot").css(
            "border-color",
            "#dd4b39"
        );

        return;
    }

    if (duracion < 3600) {

        bootbox.alert(
            "La jornada no puede durar menos de una hora."
        );

        $("#horafincot").css(
            "border-color",
            "#dd4b39"
        );

        return;
    }

    var formData = new FormData(
        $("#formulario")[0]
    );

    var boton = $("#btnGuardar");

    var textoOriginal = boton.html();

    guardandoEncabezado = true;

    boton.prop("disabled", true);

    boton.html(
        '<i class="fa fa-spinner fa-spin"></i> Guardando...'
    );

    $("#btnCancelar").prop("disabled", true);

    $.ajax({

        url: "../ajax/cotizacion_detalle.php?op=guardaryeditar",

        type: "POST",

        data: formData,

        dataType: "json",

        contentType: false,

        processData: false

    })

    .done(function (respuesta) {

        if (
            !respuesta ||
            respuesta.ok !== true ||
            Number(respuesta.iddetallecot) <= 0
        ) {

            bootbox.alert(
                respuesta && respuesta.mensaje
                    ? respuesta.mensaje
                    : "No se pudo guardar el detalle."
            );

            return;
        }

        // Conservamos el ID inmediatamente para impedir
        // que otro guardado genere un registro duplicado.
        $("#iddetallecot").val(
            respuesta.iddetallecot
        );

        $("#duracion").val(
            respuesta.duracion
        );

        if (tabla) {
            tabla.ajax.reload(null, false);
        }

        if (respuesta.nuevo) {

            if (respuesta.puedeAgregarInsumos) {

                preguntarAgregarInsumos(
                    respuesta.iddetallecot
                );

            } else {

                bootbox.alert(
                    respuesta.mensaje,
                    function () {
                        mostrarform(false);
                    }
                );
            }

        } else {

            bootbox.alert(
                respuesta.mensaje,
                function () {
                    mostrarform(false);
                }
            );
        }

    })

    .fail(function (xhr) {

        var mensaje =
            "No se pudo confirmar el guardado. " +
            "Verifique el listado antes de volver a registrar.";

        if (
            xhr.responseJSON &&
            xhr.responseJSON.mensaje
        ) {

            mensaje = xhr.responseJSON.mensaje;

        } else if (xhr.status === 401) {

            mensaje =
                "Su sesión ha expirado. " +
                "Vuelva a iniciar sesión.";

        } else if (xhr.status === 403) {

            mensaje =
                "No tiene permisos para realizar esta operación.";

        } else if (xhr.status === 404) {

            mensaje =
                "La cotización o el detalle ya no está disponible.";
        }

        console.error(
            "Error guardando detalle:",
            xhr.status
        );

        bootbox.alert(mensaje);

    })

    .always(function () {

        guardandoEncabezado = false;

        boton.prop("disabled", false);

        boton.html(textoOriginal);

        $("#btnCancelar").prop("disabled", false);

    });
}

function preguntarAgregarInsumos(iddetallecot) {

    bootbox.dialog({

        title:
            '<i class="fa fa-check-circle text-green"></i> ' +
            'Detalle registrado correctamente',

        message:

            '<div style="padding: 10px 5px;">' +

                '<p style="font-size:15px;">' +
                    'La información del evento se ha ' +
                    'guardado exitosamente.' +
                '</p>' +

                '<div class="callout callout-success" ' +
                     'style="margin-top:20px;">' +

                    '<h4>' +
                        '<i class="fa fa-cubes"></i> ' +
                        'Insumos del evento' +
                    '</h4>' +

                    '<p>' +
                        '¿Desea agregar ahora los insumos ' +
                        'y servicios correspondientes a este detalle?' +
                    '</p>' +

                '</div>' +

                '<p class="text-muted">' +
                    'También puede agregarlos posteriormente ' +
                    'desde la opción de edición.' +
                '</p>' +

            '</div>',

        closeButton: false,

        onEscape: false,

        buttons: {

            despues: {

                label:
                    '<i class="fa fa-clock-o"></i> Más tarde',

                className: "btn-default",

                callback: function () {

                    mostrarform(false);

                    if (tabla) {
                        tabla.ajax.reload(null, false);
                    }
                }
            },

            ahora: {

                label:
                    '<i class="fa fa-plus-circle"></i> ' +
                    'Agregar insumos ahora',

                className: "btn-success",

                callback: function () {

                    continuarConInsumos(iddetallecot);
                }
            }
        }
    });
}


function continuarConInsumos(iddetallecot) {

    $("#iddetallecot").val(iddetallecot);

    $("#listadoregistros").hide();

    $("#formularioregistros").show();

    $("#btnagregar").hide();

    $("#seccion_insumos").show();

    $("#seccion_preview").show();

    $("#btnVistaPrevia").show();

    CatalogoInsumos.cargar(iddetallecot);

    var seccion = $("#seccion_insumos");

    if (seccion.length) {

        $("html, body").animate({

            scrollTop: seccion.offset().top - 70

        }, 450);
    }
}

function mostrar(iddetallecot){

    $.post("../ajax/cotizacion_detalle.php?op=mostrar",{iddetallecot:iddetallecot},function(data,status)
    {
        data = JSON.parse(data);
        mostrarform(true);

        $("#iddetallecot").val(data.IDDETALLECOT);
		$("#idcotizacion").val(data.IDCOTIZACION);
        $("#idcotizacion").selectpicker('refresh');
		$("#cantpar").val(data.CANTIDADCOT);
        $("#fechacot").val(data.FECHACOT);
        $("#horainicot").val(data.HORAINICOT);          
        $("#horafincot").val(data.HORAFINCOT);
        $("#duracion").val(data.DURACIONCOT);

        // Mostrar la sección de insumos solo si hay detalle cot
        mostrarSeccionInsumos();
    });
}

function mostrarSeccionInsumos() {

    var iddetallecot = $("#iddetallecot").val();

    if (iddetallecot) {

        $("#seccion_insumos").show();

        $("#seccion_preview").show();

        $("#btnVistaPrevia").show();

        CatalogoInsumos.cargar(iddetallecot);

    } else {

        $("#seccion_insumos").hide();

        $("#seccion_preview").hide();

        CatalogoInsumos.reiniciar();
    }
}

//Agregamos validación para eliminar

/*function eliminar(iddetallecot){

    bootbox.confirm("¿Está Seguro de eliminar el siguiente detalle?",function (result) {

        if(result){

            $.post("../ajax/cotizacion_detalle.php?op=eliminar",{iddetallecot:iddetallecot},function(e){

                bootbox.alert(e);

                tabla.ajax.reload();

            });

        }

    });

}*/



function desactivar(iddetallecot) {

    bootbox.confirm("Está Seguro de desactivar el siguiente detalle", function(result) {

        if (result) {

            $.post("../ajax/cotizacion_detalle.php?op=desactivar", { iddetallecot: iddetallecot }, function(e) {

                bootbox.alert(e);

                tabla.ajax.reload();

            });

        }

    });

}



//Función para activar registros

function activar(iddetallecot) {

    bootbox.confirm("Está Seguro de activar el siguiente detalle", function(result) {

        if (result) {

            $.post("../ajax/cotizacion_detalle.php?op=activar", { iddetallecot: iddetallecot }, function(e) {

                bootbox.alert(e);

                tabla.ajax.reload();

            });

        }

    });

}



// Variable global para almacenar el tipo actual

let tipoInsumoActual = '';



// Cargar tipos de insumos

function cargarTiposInsumos() {

    $.post("../ajax/cotizacion_detalle.php?op=listarTiposInsumos", function(data) {

        data = JSON.parse(data);

        var html = "";

        data.forEach(function(item) {

            html += `<tr onclick="cargarInsumos(${item.id}, '${item.nombre}')">

                        <td>${item.nombre}</td>

                     </tr>`;

        });

        $("#tablaTiposInsumos tbody").html(html);

    });

}

// Cargar insumos por tipo - FUNCIÓN ACTUALIZADA Y CORREGIDA
function cargarInsumos(idtipo, nombreTipo = '') {
    let iddetallecot = $("#iddetallecot").val(); // viene del form al editar
    tipoInsumoActual = nombreTipo;

    $.post("../ajax/cotizacion_detalle.php?op=listarInsumosPorTipo",
        { idtipoinsumo: idtipo, iddetallecot: iddetallecot },
        function(res) {
            res = JSON.parse(res);

            // Construir encabezados dinámicos
            let thead = "<tr>";
            res.columns.forEach(c => { thead += `<th>${c}</th>`; });
            thead += "<th>Cantidad</th><th>Subtotal</th></tr>";
            $("#tablaInsumos thead").html(thead);

            // Construir filas
            let tbody = "";
            res.data.forEach((row, index) => {
                tbody += "<tr>";

                // Detectar columnas de precio dinámicamente
                let columnasPrecio = res.columns.filter(col => col.toLowerCase().includes("precio"));
                let preciosVacios = columnasPrecio.filter(col => !row[col] || row[col] === "" || row[col] === null);

                // Detectar precios de 8h / 4h
                let tienePrecio8H = row["Precio 8 horas"] !== null && row["Precio 8 horas"] !== "";
                let tienePrecio4H = row["Precio 4 horas"] !== null && row["Precio 4 horas"] !== "";
                let tienePrecioSala = row["Precio Sala Remodelada"] !== null && row["Precio Sala Remodelada"] !== "";

                // Ahora radios solo si los 3 existen
                let mostrarRadios = (tienePrecio8H && tienePrecio4H && tienePrecioSala);

                res.columns.forEach(c => {
                    //CASO 1: Algún precio es null → mostrar solo 1 input manual
                    if (preciosVacios.length > 0 && c === columnasPrecio[0]) {
                        tbody += `
                            <td colspan="${columnasPrecio.length}">
                                <input type="number" class="form-control precio-manual"
                                    data-fila="${index}"
                                    data-idinsumo="${row.ID}"
                                    placeholder="Ingrese precio">
                            </td>`;
                        return;
                    }

                    // Saltar otras columnas de precio si ya mostramos input manual
                    if (preciosVacios.length > 0 && columnasPrecio.includes(c)) {
                        return;
                    }

                    //CASO 2: Mostrar radios cuando todos los precios existen
                    if (columnasPrecio.includes(c) && mostrarRadios) {
                        let valor = row[c];
                        tbody += `
                            <td class="precio" data-col="${c}" data-precio="${valor}">
                                <label style="cursor: pointer;">
                                    <input type="radio" name="precio_${row.ID}" value="${valor}"
                                        class="radio-precio"
                                        data-fila="${index}"
                                        data-idinsumo="${row.ID}"
                                        data-tipo="${c}">
                                    $${valor}
                                </label>
                            </td>`;
                        return;
                    }

                    //CASO 3: Precios normales con valor (sin radios)
                    if (columnasPrecio.includes(c) && row[c] !== null && row[c] !== "") {
                        tbody += `<td class="precio" data-precio="${row[c]}">$${row[c]}</td>`;
                        return;
                    }

                    //CASO 4: Columnas normales
                    tbody += `<td>${row[c] ?? ""}</td>`;
                });

                // Control de habilitación
                let cantidadValue = parseInt(row.CANTIDAD) || 0;
                let cantidadAtributos = mostrarRadios 
                    ? 'disabled title="Seleccione un precio primero"' 
                    : '';

                tbody += `<td>
                    <input type="number" min="0" value="${cantidadValue}" 
                        class="form-control cantidad"
                        data-idinsumo="${row.ID}" 
                        data-fila="${index}" 
                        ${cantidadAtributos}>
                </td>`;

                tbody += `<td class="total">$${(parseFloat(row.TOTAL) || 0).toFixed(2)}</td>`;
                tbody += "</tr>";
            });

            $("#tablaInsumos tbody").html(tbody);

            //CORRECCIÓN: habilitar insumos sin radios
            $("#tablaInsumos tbody tr").each(function () {
                const fila = $(this);
                const tieneRadios = fila.find('input[type="radio"]').length > 0;
                const inputCantidad = fila.find('.cantidad');

                if (!tieneRadios) {
                    inputCantidad.prop("disabled", false);
                } else {
                    inputCantidad.prop("disabled", true);
                }
            });

            //CORRECCIÓN: evento radio que habilita el input cantidad correcto
            $(".radio-precio").on("change", function() {
                let fila = $(this).closest("tr");
                fila.find(".cantidad").prop("disabled", false)
                                      .attr("title", "Ingrese la cantidad");
            });

            // Agregar eventos después de crear la tabla
            agregarEventosRadioButtons();
            agregarEventosCantidad();
        }
    );
}



// Agregar eventos para radio buttons - NUEVA FUNCIÓN

function agregarEventosRadioButtons() {

    $(document).off('change', '.radio-precio').on('change', '.radio-precio', function() {

        let fila = $(this).data('fila');
        let idinsumo = $(this).data('idinsumo');
        let precio = parseFloat($(this).val());
        let tipo = $(this).data('tipo');

        // Habilitar el input de cantidad para esta fila
        let inputCantidad = $(`.cantidad[data-fila="${fila}"]`);
        inputCantidad.prop('disabled', false);

        // Calcular total si ya hay cantidad
        let cantidad = parseInt(inputCantidad.val()) || 0;
        let total = precio * cantidad;

        // Actualizar el total en la interfaz
        $(inputCantidad).closest('tr').find('.total').text('$' + total.toFixed(2));

        // Guardar automáticamente si hay cantidad > 0
        if (cantidad > 0) {
            guardarInsumo(idinsumo, cantidad, precio, total);
        }

        console.log(`Precio seleccionado: ${tipo} = $${precio} para insumo ${idinsumo}`);
    });
}



// Agregar eventos para cantidad - FUNCIÓN ACTUALIZADA
function agregarEventosCantidad() {

    // Evento para cantidad (tu código original)
    $(document).off('input', '.cantidad').on('input', '.cantidad', function() {

        let cantidad = parseInt($(this).val()) || 0;
        let idinsumo = $(this).data('idinsumo');
        let fila = $(this).data('fila');
        let precio = 0;

        // Buscar si hay un radio button seleccionado para esta fila
        let radioSeleccionado = $(`input[name="precio_${idinsumo}"]:checked`);

        if (radioSeleccionado.length > 0) {
            // Es un insumo de Uso de Salas con radio button seleccionado
            precio = parseFloat(radioSeleccionado.val());
        } else {
            // Caso: precio manual
            let precioManual = $(`.precio-manual[data-fila="${fila}"]`);
            if (precioManual.length > 0) {
                precio = parseFloat(precioManual.val()) || 0;
            } else {
                // Caso: precio normal leído desde data-precio
                let filaElement = $(this).closest('tr');
                let precioCell = filaElement.find('.precio[data-precio]').first();

                if (precioCell.length > 0) {
                    precio = parseFloat(precioCell.data('precio')) || 0;
                } else {
                    // Como fallback, buscar precio en texto
                    let celdas = filaElement.find('td');
                    celdas.each(function() {
                        let texto = $(this).text();
                        if (texto.match(/\$?\d+(\.\d+)?/) && 
                            !$(this).hasClass('total') && 
                            !$(this).find('input').length) {

                            let valorNumerico = parseFloat(texto.replace('$', '').replace(',', ''));
                            if (!isNaN(valorNumerico) && valorNumerico > 0) {
                                precio = valorNumerico;
                                return false; // salir del each
                            }
                        }
                    });
                }
            }
        }

        let total = precio * cantidad;

        // Actualizar el total en la interfaz
        $(this).closest('tr').find('.total').text('$' + total.toFixed(2));

        // Guardar o eliminar según la cantidad
        if (cantidad > 0) {
            guardarInsumo(idinsumo, cantidad, precio, total);
        } else {
            eliminarInsumo(idinsumo);
        }
    });


    // 🔹 NUEVO: evento para inputs de precio manual
    $(document).off('input', '.precio-manual').on('input', '.precio-manual', function () {

        let precio = parseFloat($(this).val()) || 0;
        let fila = $(this).data('fila');
        let idinsumo = $(this).data('idinsumo');

        // Buscar cantidad actual en la fila
        let cantidad = parseInt($(`.cantidad[data-fila="${fila}"]`).val()) || 0;
        let total = precio * cantidad;

        // Actualizar subtotal
        $(this).closest('tr').find('.total').text('$' + total.toFixed(2));

        // Guardar si hay cantidad
        if (cantidad > 0) {
            guardarInsumo(idinsumo, cantidad, precio, total);
        }
    });

}



// Función para guardar insumo - NUEVA FUNCIÓN

let guardadosPendientes = 0;

function guardarInsumo(idinsumo, cantidad, precio, total) {

    let iddetallecot = $("#iddetallecot").val();

    guardadosPendientes++;

    $("#btn_preview, #btnVistaPrevia")
        .prop("disabled", true)
        .attr("title", "Guardando cambios...");

    return $.ajax({
        url: "../ajax/cotizacion_detalle.php?op=guardarInsumo",
        type: "POST",
        data: {
            iddetallecot: iddetallecot,
            idinsumo: idinsumo,
            cantidad: cantidad,
            precio: precio,
            total: total
        },
        cache: false
    })
    .done(function(response) {

        response = String(response).trim();

        if (response !== "Guardado") {
            console.error("Error al guardar insumo:", response);
        }
    })
    .fail(function(xhr, status, error) {

        console.error("Error AJAX al guardar insumo:", {
            status: status,
            error: error,
            respuesta: xhr.responseText
        });
    })
    .always(function() {

        guardadosPendientes--;

        if (guardadosPendientes <= 0) {

            guardadosPendientes = 0;

            $("#btn_preview, #btnVistaPrevia")
                .prop("disabled", false)
                .attr("title", "Ver detalle");
        }
    });
}



// Función para eliminar insumo - NUEVA FUNCIÓN

function eliminarInsumo(idinsumo) {

    let iddetallecot = $("#iddetallecot").val();

    $.post("../ajax/cotizacion_detalle.php?op=eliminarInsumo", {
        iddetallecot: iddetallecot,
        idinsumo: idinsumo
    }, function(response) {
        if (response !== "Eliminado") {
            console.error("Error al eliminar insumo:", response);
        }
    });
}



function getParameterByName(name) {

    name = name.replace(/[\[]/, "\\[").replace(/[\]]/, "\\]");
    var regex = new RegExp("[\\?&]" + name + "=([^&#]*)"),
        results = regex.exec(location.search);
    return results === null ? "" : decodeURIComponent(results[1].replace(/\+/g, " "));

}



function vistaPrevia() {

    if (CatalogoInsumos.tienePendientes()) {

        bootbox.alert(
            "Tiene insumos con cambios sin guardar. " +
            "Presione Agregar o Actualizar antes de " +
            "consultar la vista previa."
        );

        return;
    }

    
    if (!CatalogoInsumos.puedePrevisualizar()) {
    
        bootbox.alert(
    
            "Espere a que finalice la carga o el guardado " +
            "de los insumos antes de consultar la vista previa."
        );
    
        return;
    }

    var iddetallecot = $("#iddetallecot").val();

    if (!iddetallecot) {
        bootbox.alert("No se encontró el detalle de la cotización.");
        return;
    }

    if (guardadosPendientes > 0) {
        bootbox.alert("Todavía se están guardando los cambios. Intente nuevamente.");
        return;
    }

    var url = "../vistas/reportes/cotizacion_detalle_preview.php"
            + "?iddetallecot=" + encodeURIComponent(iddetallecot)
            + "&_=" + new Date().getTime();

    window.open(url, "_blank");
}



function verdetalle(iddetallecot) {

    if (guardadosPendientes > 0) {
        bootbox.alert("Todavía se están guardando los cambios. Intente nuevamente.");
        return;
    }

    var url = "../vistas/reportes/cotizacion_detalle_preview.php"
            + "?iddetallecot=" + encodeURIComponent(iddetallecot)
            + "&_=" + new Date().getTime();

    window.open(url, "_blank");
}

init();