var tabla;

//Función que se ejecuta al inicio

function init() {



    mostrarform(false);

    listar();



    $("#formulario").on("submit", function(e) {

        guardaryeditar(e);

    });

	      

    //Cargamos los items al select tipo evento

    $.post("../ajax/cotizacion.php?op=selectTipoEvento", function(r) {

        $("#tipoevento").html(r);

        $("#tipoevento").selectpicker('refresh');

    });



    // Cargar items tipo de alquiler

    $.post("../ajax/cotizacion.php?op=selTipoAlquiler", function(r) {             

        $("#tipoalquiler").html(r);

        $("#tipoalquiler").selectpicker('refresh');



        // Si ya hay un idcotizacion cargado (en editar), asignar su valor

        let idAlquiler = $("#tipoalquiler").data("selected");

        if (idAlquiler) {

            $("#tipoalquiler").val(idAlquiler).selectpicker('refresh');

        }

    });

}



//Función limpiar

function limpiar() {

    $("#idcotizacion").val("");

	$("#codreferencia").val("");

    $("input[name='exentacot'][value='0']").prop("checked", true);

    $("#cli_nrc").val("");

	$("#cli_empresa").val("");

	$("#cli_contacto").val("");

	$("#cli_telefono").val("");

	$("#cli_email").val("");

    $("#descripcion_cot").val("");

    //Select tipo evento

	$("#tipoevento").val("0");

	$("#tipoevento").selectpicker('refresh');

    //Se agregó tipo alquiler

	$("#tipoalquiler").val("0");

	$("#tipoalquiler").selectpicker('refresh');

}



//Función mostrar formulario

function mostrarform(flag) {

    if (flag) {

        $("#listadoregistros").hide();

        $("#formularioregistros").show();

        $("#btnGuardar").prop("disabled", false);

        $("#btnagregar").hide();



        // Si no hay idcotizacion → NUEVO

        if ($("#idcotizacion").val() === "") {

            console.log($("#idcotizacion").val());

            limpiar(); // limpiar solo en nuevo



            // Generar código

            $.post("../ajax/cotizacion.php?op=generarCodigoReferencia", function(codigo){

                $("#codreferencia").val(codigo);

            });

        }



        // Enganchar cambio de tipo de alquiler

        $("#tipoalquiler").off("change").on("change", function(){

            let tipo = $(this).find("option:selected").text().trim();

            let sufijo = tipo.substring(0, 2).toUpperCase();



            let partes = $("#codreferencia").val().split("-");

            let base = partes[0] + "-" + partes[1] + "-" + partes[2] + "-AL";



            $("#codreferencia").val(base + "-" + sufijo);

        });



    } else {

        $("#listadoregistros").show();

        $("#formularioregistros").hide();

        $("#btnagregar").show();

    }

}



//Función cancelarform

function cancelarform() {

    limpiar();

    mostrarform(false);

    //location.reload();

}



// Exportar siempre todos los registros que cumplen los filtros actuales,
// no solamente los diez registros visibles en la página.
function parametrosExportacion(dt) {
    const orden = dt.order()[0] || [0, 'desc'];
    return {
        buscar: dt.search(),
        columna: orden[0],
        direccion: orden[1]
    };
}

function descargarExportacionCSV(dt) {
    const params = $.param(parametrosExportacion(dt));
    window.location.href = '../ajax/cotizacion.php?op=exportar_listado&formato=csv&' + params;
}

function obtenerExportacionCompleta(dt, callback) {
    $.ajax({
        url: '../ajax/cotizacion.php?op=exportar_listado',
        type: 'GET',
        dataType: 'json',
        data: parametrosExportacion(dt)
    }).done(function (respuesta) {
        if (!respuesta || !Array.isArray(respuesta.filas)) {
            bootbox.alert('No fue posible preparar la exportación.');
            return;
        }
        callback(respuesta.encabezados, respuesta.filas);
    }).fail(function () {
        bootbox.alert('Error al obtener todas las cotizaciones filtradas.');
    });
}

function copiarListadoCompleto(dt) {
    obtenerExportacionCompleta(dt, function (encabezados, filas) {
        const texto = [encabezados].concat(filas).map(function (fila) {
            return fila.map(function (valor) { return String(valor == null ? '' : valor); }).join('\t');
        }).join('\n');
        const area = document.createElement('textarea');
        area.value = texto;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        const copiado = document.execCommand('copy');
        document.body.removeChild(area);
        bootbox.alert(copiado ? 'Se copiaron ' + filas.length + ' cotizaciones.' : 'No fue posible copiar los registros.');
    });
}

function imprimirListadoCompleto(dt) {
    // La ventana se abre en el clic para evitar bloqueadores de ventanas emergentes.
    const ventana = window.open('', '_blank');
    if (!ventana) {
        bootbox.alert('Permití las ventanas emergentes para imprimir o guardar en PDF.');
        return;
    }
    ventana.document.write('<p>Preparando cotizaciones...</p>');
    obtenerExportacionCompleta(dt, function (encabezados, filas) {
        const escapar = function (v) {
            return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
                return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
            });
        };
        const th = encabezados.map(function (h) { return '<th>' + escapar(h) + '</th>'; }).join('');
        const trs = filas.map(function (fila) {
            return '<tr>' + fila.map(function (v) { return '<td>' + escapar(v) + '</td>'; }).join('') + '</tr>';
        }).join('');
        const html = '<!doctype html><html><head><meta charset="utf-8"><title>Cotizaciones FEPADE</title>' +
            '<style>body{font-family:Arial,sans-serif;font-size:10px}table{border-collapse:collapse;width:100%}' +
            'th,td{border:1px solid #bbb;padding:4px;overflow-wrap:anywhere}th{background:#eee}' +
            '@page{size:landscape;margin:10mm}thead{display:table-header-group}</style></head><body>' +
            '<h2>Cotizaciones FEPADE</h2><p>Registros: ' + filas.length + '</p>' +
            '<table><thead><tr>' + th + '</tr></thead><tbody>' + trs + '</tbody></table></body></html>';
        ventana.document.open();
        ventana.document.write(html);
        ventana.document.close();
        ventana.focus();
        ventana.setTimeout(function () { ventana.print(); }, 500);
    });
}

// Paginación, ordenamiento y búsqueda reales en el servidor.


// EXPORTACIONES COMPLETAS DE COTIZACIONES

// =============================================

var exportandoCotizaciones = false;

function botonesExportacionCotizaciones() {

    var opciones = {
        columns: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    };

    return [

        {
            extend: "copyHtml5",
            text: "Copiar",
            title: "Cotizaciones FEPADE",
            footer: false,
            exportOptions: opciones,
            action: function (e, dt, button, config) {

                exportarCotizacionesCompletas(
                    "copyHtml5", e, dt, button, config, this
                );
            }
        },

        {
            extend: "excelHtml5",
            text: "Excel",
            title: "Cotizaciones FEPADE",
            filename: "Cotizaciones_FEPADE",
            footer: false,
            exportOptions: opciones,
            action: function (e, dt, button, config) {

                exportarCotizacionesCompletas(
                    "excelHtml5", e, dt, button, config, this
                );
            }
        },

        
        {
            text: "CSV",
            className: "buttons-csv",
            action: function (e, dt, button, config) {

                exportarCotizacionesCompletas(
                    "csv", e, dt, button, config, this
                );
            }
        },

        {
            extend: "pdfHtml5",
            text: "PDF",
            title: "Cotizaciones FEPADE",
            filename: "Cotizaciones_FEPADE",
            orientation: "landscape",
            pageSize: "A4",
            footer: false,
            exportOptions: opciones,
            action: function (e, dt, button, config) {

                exportarCotizacionesCompletas(
                    "pdfHtml5", e, dt, button, config, this
                );
            }
        },

        {
            extend: "print",
            text: "Imprimir",
            title: "Cotizaciones FEPADE",
            footer: false,
            exportOptions: opciones,
            action: function (e, dt, button, config) {

                exportarCotizacionesCompletas(
                    "print", e, dt, button, config, this
                );
            }
        }
    ];
}


// Convertir los valores HTML del listado
// en texto para las exportaciones.

function textoExportacionCotizacion(valor) {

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


function prepararDatosExportacionCotizaciones(
    dt, registros, encabezados
) {

    if (!Array.isArray(encabezados) ||
        encabezados.length !== 11) {

        throw new Error(
            "Los encabezados de exportacion no son validos."
        );
    }

    var filas = registros.map(function (registro) {

        if (!Array.isArray(registro) ||
            registro.length !== encabezados.length) {

            throw new Error(
                "Se recibio un registro incompleto."
            );
        }

        return registro.map(function (valor) {

            return valor === null || valor === undefined
                ? ""
                : String(valor);
        });
    });

    return {
        header: encabezados.map(String),
        body: filas,
        footer: null
    };
}


// Mostrar indicador de exportacion.

function mostrarEstadoExportacionCotizaciones(mostrar) {

    var aviso = $("#aviso-exportacion-cotizaciones");

    if (mostrar) {

        if (!aviso.length) {

            aviso = $("<div>", {
                id: "aviso-exportacion-cotizaciones",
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

function imprimirCotizacionesCompletas(ventana, datos) {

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
        '<title>Cotizaciones FEPADE</title>' +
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

    titulo.textContent = "Cotizaciones FEPADE";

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

function copiarCotizacionesCompletas(datos) {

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
            title: "Copiar cotizaciones",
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


function generarCSVCotizaciones(datos) {

    function escapar(valor) {

        valor = String(valor);

        if (/^[\x00-\x20]*[=+@\-]/.test(valor)) {
            valor = "'" + valor;
        }

        return '"' + valor.replace(/"/g, '""') + '"';
    }

    var contenido = [datos.header].concat(datos.body)
        .map(function (fila) {

            return fila.map(escapar).join(";");

        }).join("\r\n");

    var archivo = new Blob(
        ["\uFEFF", contenido],
        {type: "text/csv;charset=utf-8;"}
    );

    var url = URL.createObjectURL(archivo);
    var enlace = document.createElement("a");

    enlace.href = url;
    enlace.download = "cotizaciones_fepade.csv";

    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);

    setTimeout(function () {

        URL.revokeObjectURL(url);

    }, 1000);
}



// ============================================================
// REPORTE PDF INSTITUCIONAL
// ============================================================

function generarPDFCotizaciones(datos, parametros) {

    if (typeof pdfMake === "undefined") {

        throw new Error(
            "La libreria de generacion PDF no esta disponible."
        );
    }

    var fecha = new Date();

    var fechaGeneracion = fecha.toLocaleDateString("es-SV") +
        " " + fecha.toLocaleTimeString("es-SV", {
            hour: "2-digit",
            minute: "2-digit"
        });

    var estado = $("#cot-filtros-estados .cot-filtro")
        .filter(function () {

            return String($(this).attr("data-estado")) ===
                String(parametros.estado_filtro || "");

        })
        .find(".cot-filtro-nombre")
        .text() || "Todas";

    var busqueda = parametros.search
        ? String(parametros.search.value || "")
        : "";

    var encabezados = [
        "N°",
        "Referencia",
        "Empresa",
        "Contacto",
        "Teléfono",
        "Correo",
        "Tipo evento",
        "Tipo alquiler",
        "Usuario",
        "Fecha registro",
        "Estado"
    ];

    var cuerpo = [];

    cuerpo.push(
        encabezados.map(function (nombre) {

            return {
                text: nombre,
                style: "encabezadoTabla"
            };
        })
    );

    datos.body.forEach(function (fila) {

        cuerpo.push(
            fila.map(function (valor, indice) {

                var celda = {
                    text: String(valor == null ? "" : valor),
                    style: "celdaTabla"
                };

                if (indice === 0 || indice === 9) {

                    celda.alignment = "center";
                }

                if (indice === 1) {

                    celda.bold = true;
                }

                return celda;
            })
        );
    });

    var documento = {

        pageSize: "A3",

        pageOrientation: "landscape",

        pageMargins: [28, 58, 28, 42],

        info: {
            title: "Reporte de cotizaciones FEPADE",
            author: "FEPADE",
            subject: "Listado de cotizaciones"
        },

        defaultStyle: {
            fontSize: 8,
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
                                x2: 1134,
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
                text: "Reporte de cotizaciones",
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
                            formatoCantidadCotizaciones(
                                datos.body.length
                            )
                        ]
                    },

                    {
                        text: [
                            {
                                text: "Estado: ",
                                bold: true
                            },
                            estado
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
                text: busqueda
                    ? "Búsqueda aplicada: " + busqueda
                    : "Listado de cotizaciones según los filtros seleccionados.",

                color: "#64748b",

                margin: [0, 0, 0, 12]
            },

            {
                table: {

                    headerRows: 1,

                    dontBreakRows: true,

                    widths: [
                        27,
                        118,
                        "*",
                        105,
                        77,
                        155,
                        85,
                        65,
                        68,
                        65,
                        65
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

                fontSize: 8.5,

                bold: true,

                color: "#ffffff"
            },

            celdaTabla: {

                fontSize: 8,

                lineHeight: 1.15
            }
        }
    };

    pdfMake.createPdf(documento).download(
        "Cotizaciones_FEPADE.pdf"
    );
}


function exportarCotizacionesCompletas(
    tipo, e, dt, button, config, contexto
) {

    if (exportandoCotizaciones) {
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

    exportandoCotizaciones = true;

    dt.buttons().disable();

    mostrarEstadoExportacionCotizaciones(true);

    $.ajax({

        url: "../ajax/cotizacion.php?op=exportar_listado&formato=json",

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

            
            var registros = respuesta.filas;

            if (
                !Array.isArray(registros) ||
                respuesta.total === undefined ||
                Number(respuesta.total) !== registros.length
            ) {

                throw new Error(
                    "La exportacion no contiene todos los registros esperados."
                );
            }


            if (!Array.isArray(registros)) {

                throw new Error(
                    "La respuesta del listado no es valida."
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

            var datos = prepararDatosExportacionCotizaciones(
                dt, registros, respuesta.encabezados
            );

            if (tipo === "pdfHtml5") {

                generarPDFCotizaciones(datos, parametros);

                return;
            }

            if (tipo === "print") {

                imprimirCotizacionesCompletas(ventana, datos);

                return;
            }

            if (tipo === "csv") {

                generarCSVCotizaciones(datos);

                return;
            }

            if (tipo === "copyHtml5") {

                copiarCotizacionesCompletas(datos);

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

        exportandoCotizaciones = false;

        mostrarEstadoExportacionCotizaciones(false);

        dt.buttons().enable();
    });
}




// ============================================================
// FILTROS COMPACTOS DE COTIZACIONES
// ============================================================

var estadoFiltroCotizaciones = "";

var coloresEstadoCotizacion = {
    "1": "#64748b",
    "2": "#0891b2",
    "3": "#2563eb",
    "4": "#15803d",
    "5": "#dc2626",
    "6": "#d97706",
    "7": "#b45309",
    "8": "#0284c7"
};

function formatoCantidadCotizaciones(cantidad) {

    return Number(cantidad || 0).toLocaleString("en-US");
}

function actualizarSeleccionEstadoCotizaciones() {

    $("#cot-filtros-estados .cot-filtro").each(function () {

        var seleccionado =
            String($(this).attr("data-estado")) ===
            estadoFiltroCotizaciones;

        $(this)
            .toggleClass("cot-filtro-activo", seleccionado)
            .attr("aria-pressed", seleccionado ? "true" : "false");
    });
}

function crearFiltroEstadoCotizaciones(
    id,
    nombre,
    cantidad,
    color
) {

    var boton = $("<button>", {
        type: "button",
        "class": "cot-filtro",
        "data-estado": String(id),
        "aria-pressed": "false"
    });

    $("<span>", {
        "class": "cot-filtro-punto"
    })
        .css("background-color", color)
        .appendTo(boton);

    $("<span>", {
        "class": "cot-filtro-nombre"
    })
        .text(nombre)
        .appendTo(boton);

    $("<strong>", {
        "class": "cot-filtro-cantidad"
    })
        .text(formatoCantidadCotizaciones(cantidad))
        .appendTo(boton);

    return boton;
}

function actualizarContadoresCotizaciones(respuesta) {

    if (!respuesta ||
        respuesta.error ||
        !Array.isArray(respuesta.contadores)) {

        return;
    }

    var total = Number(respuesta.recordsTotal || 0);

    $("#cot-total-disponibles")
        .text(formatoCantidadCotizaciones(total));

    var contenedor = $("#cot-filtros-estados");

    contenedor.empty();

    contenedor.append(
        crearFiltroEstadoCotizaciones(
            "",
            "Todas",
            total,
            "#009f53"
        )
    );

    // Orden del flujo de trabajo.
    // Los nombres se obtienen de la base de datos.

    var orden = [
        "1", "2", "3", "8",
        "4", "5", "6", "7"
    ];

    var estados = respuesta.contadores.slice();

    estados.sort(function (a, b) {

        var indiceA = orden.indexOf(String(a.id));
        var indiceB = orden.indexOf(String(b.id));

        return (indiceA < 0 ? 999 : indiceA) -
               (indiceB < 0 ? 999 : indiceB);
    });

    estados.forEach(function (estado) {

        contenedor.append(
            crearFiltroEstadoCotizaciones(
                estado.id,
                estado.nombre,
                estado.cantidad,
                coloresEstadoCotizacion[String(estado.id)]
                    || "#64748b"
            )
        );
    });

    actualizarSeleccionEstadoCotizaciones();
}

$(document)
    .off("click.cotFiltroEstado", "#cot-filtros-estados .cot-filtro")
    .on(
        "click.cotFiltroEstado",
        "#cot-filtros-estados .cot-filtro",
        function () {

            if (exportandoCotizaciones) {

                return;
            }

            var nuevoEstado = String(
                $(this).attr("data-estado")
            );

            if (nuevoEstado === estadoFiltroCotizaciones) {

                return;
            }

            estadoFiltroCotizaciones = nuevoEstado;

            actualizarSeleccionEstadoCotizaciones();

            if ($.fn.dataTable.isDataTable("#tbllistado")) {

                $("#tbllistado")
                    .DataTable()
                    .ajax.reload(null, true);
            }
        }
    );


function listar() {

    if ($.fn.dataTable.isDataTable("#tbllistado")) {

        tabla = $("#tbllistado").DataTable();

        tabla.ajax.reload(null, true);

        return;
    }

    tabla = $("#tbllistado").DataTable({

        responsive: true,
        processing: true,
        serverSide: true,
        destroy: false,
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
        columnDefs: [
            {
                targets: 10,

                render: function (data, type) {

                    if (type !== "display") {

                        return data;
                    }

                    var nombre = String(data || "");

                    var normalizado = nombre
                        .toLowerCase()
                        .normalize("NFD")
                        .replace(/[\u0300-\u036f]/g, "");

                    var clase = "cot-estado-neutro";

                    if (/autorizad/.test(normalizado)) {

                        clase = "cot-estado-azul";

                    } else if (/aceptad|aprobad/.test(normalizado)) {

                        clase = "cot-estado-verde";

                    } else if (/enviad|finalizad/.test(normalizado)) {

                        clase = "cot-estado-celeste";

                    } else if (/denegad|rechazad|cancelad/.test(normalizado)) {

                        clase = "cot-estado-rojo";

                    } else if (/suspendid|pendiente/.test(normalizado)) {

                        clase = "cot-estado-naranja";
                    }

                    return $("<span>", {
                        "class": "cot-estado " + clase
                    }).text(nombre).prop("outerHTML");
                }
            },
            {
                targets: 11,
                orderable: false,
                searchable: false
            }
        ],
        order: [[0, 'desc']],
        dom: 'Blfrtip',
        
        buttons: botonesExportacionCotizaciones(),

        drawCallback: function () {

            var api = this.api();

            actualizarContadoresCotizaciones(
                api.ajax.json()
            );
        },

        ajax: {
            url: '../ajax/cotizacion.php?op=listar',
            type: 'GET',
            dataType: 'json',

            data: function (d) {

                d.estado_filtro = estadoFiltroCotizaciones;
            },
            error: function (xhr) {
                console.error('Error al cargar cotizaciones:', xhr.responseText);
            }
        },
        language: {
            processing: 'Procesando...',
            lengthMenu: 'Mostrar _MENU_ registros',
            zeroRecords: 'No se encontraron resultados',
            emptyTable: 'Ningún dato disponible en esta tabla',
            info: 'Mostrando registros del _START_ al _END_ de un total de _TOTAL_ registros',
            infoEmpty: 'Mostrando registros del 0 al 0 de un total de 0 registros',
            infoFiltered: '(filtrado de un total de _MAX_ registros)',
            search: 'Buscar:',
            loadingRecords: 'Cargando...',
            paginate: { first: 'Primero', last: 'Último', next: 'Siguiente', previous: 'Anterior' }
        }
    });
}

$(document).ready(function () {
    const buscar = getParametro('buscar');
    if (buscar && tabla) tabla.search(buscar).draw();
});

//Función para guardar o editar

function guardaryeditar(e) {

    e.preventDefault();

    if (!validarTelefono()) return; // <-- valida teléfono

    if (!validarEmail()) return;    // valida email



    $("#btnGuardar").prop("disabled", true);

    var formData = new FormData($("#formulario")[0]);



    $.ajax({

        url: "../ajax/cotizacion.php?op=guardaryeditar",

        type: "POST",

        data: formData,

        contentType: false,

        processData: false,

        success: function(datos) {

            bootbox.alert({

                message: datos,

                callback: function(){ 

                    location.reload();

                }

            });

            limpiar();

        }

    });

}



function mostrar(idcotizacion) {

    $.post(

        "../ajax/cotizacion.php?op=mostrar", { idcotizacion: idcotizacion },

        function(data, status) {

            data = JSON.parse(data);



            // Primero asignar datos al formulario

            $("#idcotizacion").val(data.IDCOTIZACION);

            $("#codreferencia").val(data.CODREFERENCIA);

            $("input[name='exentacot'][value='" + data.EXENTACOT + "']").prop("checked", true);

            $("#cli_nrc").val(data.NRC);

            $("#cli_empresa").val(data.EMPRESA);

            $("#cli_contacto").val(data.NOMBRECONTACTO);

            $("#cli_telefono").val(data.TELCONTACTO);

            $("#cli_email").val(data.CORREOCONTACTO);

            $("#descripcion_cot").val(data.DESCRIPCIONCOT);



            // Selects

            $("#tipoevento").val(data.IDTIPOEVENTO).selectpicker('refresh');

            $("#tipoalquiler").val(data.IDTIPOALQUILER).selectpicker('refresh');



            $("#tipoalquiler").data("selected", data.IDTIPOALQUILER);



            // Ahora sí mostrar el formulario

            mostrarform(true);

        }

    );

}



//Se agregó validación para elimnar

function eliminar(idcotizacion){

    bootbox.confirm("¿Está Seguro de eliminar esta cotizacion?",function (result) {

        if(result){

            $.post("../ajax/cotizacion.php?op=eliminar",{idcotizacion:idcotizacion},function(e){

                bootbox.alert(e);

                tabla.ajax.reload();

            });

        }

    });

}

// Función para Cambiar estados dinámicamente
function cambiarestado(idcotizacion, estadoActual) {
    $.getJSON("../ajax/cotizacion.php?op=listar_estados", function(estados){
        if(!estados || estados.length === 0){
            alert("No hay estados configurados.");
            return;
        }

        // Construir HTML del modal
        let html = `
            <div class="modal fade" id="modalCambiarEstado" tabindex="-1" role="dialog">
                <div class="modal-dialog modal-lg" role="document">
                    <div class="modal-content">
                        <div class="modal-header text-white">
                            <h5 class="modal-title">
                                <i class="fa fa-exchange-alt"></i> Cambiar Estado de Cotización
                            </h5>
                            <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                                <span aria-hidden="true">&times;</span>
                            </button>
                        </div>
                        <div class="modal-body p-4">
                            <div class="row">
                                ${estados
                                .filter(item => {

                                        const idEstado = parseInt(item.id);

                                        // Regla especial: Autorizada (3)
                                        if (idEstado === 3) {
                                            return estadoActual == 2 && (IDROL_USUARIO == 3 || IDROL_USUARIO == 1);
                                        }

                                        // Resto de estados normales
                                        return estadosPermitidos(estadoActual).includes(idEstado);
                                    })
                                .map(item => `
                                    <div class="col-md-6 mb-3">
                                        <button class="btn btn-lg btn-block py-3 estado-btn ${getButtonClass(item.id)}" 
                                                data-estado="${item.id}" 
                                                data-nombre="${item.nombre}"
                                                ${estadoActual == item.id ? 'disabled style="opacity:0.6; cursor:not-allowed;"' : ''}
                                                style="font-size: 1.1rem; font-weight: 600; position: relative; width: 100%; margin-bottom: 10px;">
                                            ${getIcono(item.id)} ${item.nombre}
                                            ${estadoActual == item.id ? '<span class="badge badge-warning position-absolute" style="background-color: #3e403fff; font-size: 0.7rem;">Actual</span>' : ''}
                                        </button>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                        <div class="modal-footer">
                            ${window.PERMISO_SOLICITAR_ELIMINACION === true ? `<button type="button" class="btn btn-danger btn-lg" id="btnSolicitarEliminacionEstado"><i class="fa fa-trash-o"></i> Solicitar eliminación</button>` : ''}
                            <button type="button" class="btn btn-secondary btn-lg" data-dismiss="modal">
                                <i class="fa fa-times"></i> Cancelar
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            <style>
                .estado-btn {
                    transition: all 0.3s ease;
                    border-width: 2px;
                }
                .estado-btn:hover {
                    transform: translateY(-3px);
                    box-shadow: 0 5px 15px rgba(0,0,0,0.3);
                }
            </style>
        `;

        // Remover modal anterior si existe
        $('#modalCambiarEstado').remove();
        
        // Agregar modal al body
        $('body').append(html);
        
        // Mostrar modal (Bootstrap 4)
        $('#modalCambiarEstado').modal('show');
        
        $('#btnSolicitarEliminacionEstado').on('click', function () {
            $('#modalCambiarEstado').modal('hide');
            solicitarEliminacionCotizacion(idcotizacion);
        });

        // Event listener para los botones de estado
        $('.estado-btn').on('click', function(){
            let nuevoEstado = $(this).data('estado');
            let nombreEstado = $(this).data('nombre');
            $('#modalCambiarEstado').modal('hide');
            confirmarCambioEstado(idcotizacion, nuevoEstado, nombreEstado);
        });
        
        // Limpiar modal al cerrarse
        $('#modalCambiarEstado').on('hidden.bs.modal', function () {
            $(this).remove();
        });
    });
}

// Función de confirmación
function confirmarCambioEstado(idcotizacion, nuevoEstado, nombreEstado){

    // Si es estado 2, agregamos advertencia dentro del modal
    let mensajeExtra = "";
    if (nuevoEstado == 2) {
        mensajeExtra = `
            <div class="alert alert-info mt-3" style="font-size: 16px;">
                <i class="fa fa-info-circle"></i> No olvide registrar el NRC del cliente
            </div>
        `;
    }

    let htmlConfirm = `
        <div class="modal fade" id="modalConfirmar" tabindex="-1" role="dialog">
            <div class="modal-dialog" role="document">
                <div class="modal-content">
                    <div class="modal-header bg-warning">
                        <h5 class="modal-title">
                            <i class="fa fa-exclamation-triangle"></i> Confirmar Cambio
                        </h5>
                        <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                            <span aria-hidden="true">&times;</span>
                        </button>
                    </div>

                    <div class="modal-body text-center p-4">
                        <h5>¿Confirmar cambio a estado:</h5>
                        <h4 class="text-primary mt-3"><strong>${nombreEstado}</strong>?</h4>

                        ${mensajeExtra}
                    </div>

                    <div class="modal-footer justify-content-center">
                        <button type="button" class="btn btn-secondary btn-lg px-5" data-dismiss="modal">
                            <i class="fa fa-times"></i> Cancelar
                        </button>

                        <button type="button" class="btn btn-success btn-lg px-5" id="btnConfirmarEstado">
                            <i class="fa fa-check"></i> Confirmar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;

    $('#modalConfirmar').remove();
    $('body').append(htmlConfirm);

    $('#modalConfirmar').modal('show');

    // Solo un evento, sin duplicaciones
    $('#btnConfirmarEstado').one('click', function(){
        
        // Al cerrarse ejecuta el cambio de estado
        $('#modalConfirmar').one('hidden.bs.modal', function () {

            // Estados que requieren observación: 5, 6, 7
            if ([5,6,7].includes(parseInt(nuevoEstado))) {
                pedirObservacionYActualizar(idcotizacion, nuevoEstado, nombreEstado);
            } else {
                actualizarEstado(idcotizacion, nuevoEstado, null, null);
            }

            $(this).remove();
        });
        $('#modalConfirmar').modal('hide');
    });
}

// Función para mostrar alertas
function mostrarAlerta(mensaje, tipo = "success"){
    let htmlAlerta = `
        <div class="modal fade" id="modalAlerta" tabindex="-1" role="dialog">
            <div class="modal-dialog" role="document">
                <div class="modal-content">
                    <div class="modal-header bg-${tipo} text-white">
                        <h5 class="modal-title">
                            <i class="fa fa-info-circle"></i> Información
                        </h5>
                        <button type="button" class="close text-white" data-dismiss="modal" aria-label="Close">
                            <span aria-hidden="true">&times;</span>
                        </button>
                    </div>
                    <div class="modal-body text-center p-4">
                        <h5>${mensaje}</h5>
                    </div>
                    <div class="modal-footer justify-content-center">
                        <button type="button" class="btn btn-${tipo} btn-lg px-5" data-dismiss="modal">
                            Entendido
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    $('#modalAlerta').remove();
    $('body').append(htmlAlerta);
    
    $('#modalAlerta').modal('show');
    
    $('#modalAlerta').on('hidden.bs.modal', function () {
        $(this).remove();
    });
}

// Función AJAX centralizada
function actualizarEstado(idcotizacion, nuevoEstado, idobservacion, observacion_texto){
    $.post("../ajax/cotizacion.php?op=cambiarestado", 
        { 
          idcotizacion: idcotizacion, 
          estado: nuevoEstado,
          idobservacion: idobservacion,
          observacion_texto: observacion_texto
        }, 
        function(e) {
            console.log("Respuesta servidor:", e);
            mostrarAlerta(e, "success");
            tabla.ajax.reload();
        }
    ).fail(function(xhr){
        console.error("ERROR AJAX:", xhr.responseText);
        mostrarAlerta("Error al actualizar estado.", "danger");
    });
}

function pedirObservacionYActualizar(idcotizacion, nuevoEstado, nombreEstado){

    let htmlObs = `
      <div class="modal fade" id="modalObservacion" tabindex="-1" role="dialog">
        <div class="modal-dialog" role="document">
          <div class="modal-content">

            <div class="modal-header bg-danger text-white">
              <h5 class="modal-title">
                <i class="fa fa-comment"></i> Observación requerida
              </h5>
              <button type="button" class="close text-white" data-dismiss="modal" aria-label="Close">
                <span aria-hidden="true">&times;</span>
              </button>
            </div>

            <div class="modal-body p-4">
              <p>Para cambiar el estado a <strong>${nombreEstado}</strong>, indique la razón:</p>

              <label class="font-weight-bold mb-1">Motivo</label>
              <select id="selObservacion" class="form-control">
                <option value="">Cargando opciones...</option>
              </select>

              <div id="wrapOtros" style="display:none; margin-top:12px;">
                <label class="font-weight-bold mb-1">Detalle (Otros)</label>
                <textarea id="txtObsOtros" class="form-control" rows="3" placeholder="Escriba la razón..."></textarea>
                <small class="text-muted">Obligatorio si selecciona “Otros”.</small>
              </div>

              <small class="text-muted d-block mt-2">Debe seleccionar un motivo.</small>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-dismiss="modal">
                <i class="fa fa-times"></i> Cancelar
              </button>

              <button type="button" class="btn btn-danger" id="btnGuardarObs">
                <i class="fa fa-save"></i> Guardar y cambiar estado
              </button>
            </div>

          </div>
        </div>
      </div>
    `;

    $('#modalObservacion').remove();
    $('body').append(htmlObs);
    $('#modalObservacion').modal('show');

    // 1) Cargar catálogo
    $.getJSON("../ajax/cotizacion.php?op=listar_observaciones", function(lista){

        if(!Array.isArray(lista) || lista.length === 0){
            $("#selObservacion").html('<option value="">No hay observaciones configuradas</option>');
            return;
        }

        let opts = `<option value="">-- Seleccione un motivo --</option>`;
        lista.forEach(o => {
            // guardamos flag otros en data-otros
            opts += `<option value="${o.id}" data-otros="${o.otros}">${o.nombre}</option>`;
        });

        $("#selObservacion").html(opts);
    }).fail(function(xhr){
        console.error("ERROR cargar observaciones:", xhr.responseText);
        $("#selObservacion").html('<option value="">Error cargando observaciones</option>');
    });

    // 2) Mostrar/ocultar "Otros"
    $(document).off('change', '#selObservacion').on('change', '#selObservacion', function(){
        const sel = $(this).find('option:selected');
        const esOtros = parseInt(sel.data('otros') || 0) === 1;

        if(esOtros){
            $("#wrapOtros").slideDown(120);
            $("#txtObsOtros").focus();
        } else {
            $("#wrapOtros").slideUp(120);
            $("#txtObsOtros").val('');
        }
    });

    // 3) Guardar
    $('#btnGuardarObs').off('click').one('click', function(){

        const sel = $("#selObservacion").find('option:selected');
        const idobs = parseInt($("#selObservacion").val() || 0);
        const esOtros = parseInt(sel.data('otros') || 0) === 1;

        if(!idobs){
            alert("Debe seleccionar un motivo.");
            return;
        }

        let textoOtros = null;
        if(esOtros){
            textoOtros = ($("#txtObsOtros").val() || "").trim();
            if(textoOtros.length === 0){
                alert("Debe escribir el detalle cuando selecciona 'Otros'.");
                return;
            }
        }

        // cerrar y luego actualizar
        $('#modalObservacion').one('hidden.bs.modal', function(){
            actualizarEstado(idcotizacion, nuevoEstado, idobs, textoOtros);
            $(this).remove();
        });

        $('#modalObservacion').modal('hide');
    });

    $('#modalObservacion').on('hidden.bs.modal', function(){
        $(this).remove();
    });
}

// Clases de botones de Bootstrap
function getButtonClass(estadoId){
    estadoId = parseInt(estadoId);
    switch(estadoId){
        case 1: return 'btn-info';
        case 2: return 'btn-success';
        case 3: return 'btn-primary';
        case 8: return 'btn-warning';   // <-- Enviada
        case 4: return 'btn-success';
        case 5: return 'btn-danger';
        case 6: return 'btn-warning';
        case 7: return 'btn-dark';
        default: return 'btn-secondary';
    }
}

// Iconos para cada estado
function getIcono(estadoId){
    estadoId = parseInt(estadoId);
    switch(estadoId){
        case 1: return '<i class="fa fa-history"></i>';
        case 2: return '<i class="fa fa-check-circle"></i>';
        case 3: return '<i class="fa fa-thumbs-up"></i>';
        case 8: return '<i class="fa fa-paper-plane"></i>'; // <-- Enviada
        case 4: return '<i class="fa fa-check"></i>';
        case 5: return '<i class="fa fa-times-circle"></i>';
        case 6: return '<i class="fa fa-exclamation-triangle"></i>';
        case 7: return '<i class="fa fa-ban"></i>';
        default: return '<i class="fa fa-question-circle"></i>';
    }
}

function estadosPermitidos(estadoActual) {
    estadoActual = parseInt(estadoActual);

    switch(estadoActual){
        case 1:
        return [1, 2];            // En proceso -> Finalizada

        case 2:
        return [1, 3];            // Finalizada -> Autorizada (según tu regla especial de rol)

        case 3:
        return [1, 8];            // Autorizada -> Enviada SOLAMENTE (y reset a 1)

        case 8:
        return [1, 4, 5, 6, 7];   // Enviada -> opciones del cliente / suspendida (como estaba)

        case 4:
        case 5:
        case 6:
        case 7:
        return [1];               // Solo reiniciar flujo

        default:
        return [1];
    }
}


function agregardetalle(idcotizacion) {

    // Redirige a la vista detalle enviando el id como query string

    window.location.href = "cotizacion_detalle.php?idcotizacionnew=" + idcotizacion;

}



function validarTelefono() {
    const telefono = $("#cli_telefono").val().trim();
    const limpio = telefono.replace(/[\s\-\(\)\.]/g, '');
    const regex = /^\+[1-9]\d{6,14}$/;

    if (!regex.test(limpio)) {
        alert("El teléfono debe incluir código de país.\nEjemplo: +50371234567");
        return false;
    }

    return true;
}

$("#cli_telefono").on("input", function() {
    const telefono = $(this).val().trim();
    const limpio = telefono.replace(/[\s\-\(\)\.]/g, '');
    const regex = /^\+[1-9]\d{6,14}$/;

    if (telefono === "") {
        $("#telefonoHelp").hide();
        return;
    }

    if (!regex.test(limpio)) {
        $("#telefonoHelp").show();
    } else {
        $("#telefonoHelp").hide();
    }
});

$("#cli_telefono").on("focus", function() {
    if ($(this).val().trim() === "") {
        $(this).val("+");
    }
});


function validarEmail() {

    const email = $("#cli_email").val().trim();

    const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\.[a-zA-Z]{2,})?$/;



    if (!regex.test(email)) {

        alert("Correo inválido. Ejemplo: usuario@dominio.com o usuario@dominio.edu.sv");

        return false;

    }

    return true;

}



function vercotizacion(idcotizacion) {

    const ventana = window.open("", "_blank");

    $.ajax({
        url: "../ajax/cotizacion.php?op=vercotizacion",
        type: "POST",
        dataType: "json",
        cache: false,

        data: {
            idcotizacion: idcotizacion,
            _: Date.now()
        },

        success: function(result) {

            if (!result.success || !result.url) {

                if (ventana) {
                    ventana.close();
                }

                alert(
                    result.message ||
                    "No se pudo generar la cotización."
                );

                return;
            }

            const separador = result.url.includes("?")
                ? "&"
                : "?";

            const urlActualizada =
                result.url +
                separador +
                "_=" +
                Date.now();

            console.log(
                "Abriendo cotización:",
                urlActualizada
            );

            if (ventana) {
                ventana.location.replace(urlActualizada);
            } else {
                window.location.href = urlActualizada;
            }
        },

        error: function(xhr, status, error) {

            if (ventana) {
                ventana.close();
            }

            console.error(
                "Error al abrir la cotización:",
                {
                    status: status,
                    error: error,
                    respuesta: xhr.responseText
                }
            );

            alert(
                "Ocurrió un error al abrir la cotización."
            );
        }
    });
}

function verTimeline(idcotizacion){

  $.getJSON("../ajax/cotizacion.php?op=timeline&idcotizacion=" + idcotizacion, function(resp){

    if(!resp || !resp.success){
      mostrarAlerta(resp && resp.message ? resp.message : "No se pudo cargar el pipeline.", "danger");
      return;
    }

    let items = resp.data || [];
    if(items.length === 0){
      mostrarAlerta("Esta cotización no tiene historial de estados.", "info");
      return;
    }

    /* ==========================
       METADATA DE ESTADOS
    ========================== */
    const estadoMeta = (id)=>{
      id = parseInt(id);
      switch(id){
        case 1: return {cls:'tl-info', icon:'fa-history'};
        case 2: return {cls:'tl-success', icon:'fa-check-circle'};
        case 3: return {cls:'tl-primary', icon:'fa-thumbs-up'};
        case 8: return {cls:'tl-warning', icon:'fa-paper-plane'};
        case 4: return {cls:'tl-success', icon:'fa-check'};
        case 5: return {cls:'tl-danger', icon:'fa-times-circle'};
        case 6: return {cls:'tl-warning', icon:'fa-exclamation-triangle'};
        case 7: return {cls:'tl-dark', icon:'fa-ban'};
        default:return {cls:'tl-secondary', icon:'fa-question'};
      }
    };

    /* ==========================
       FECHAS / FORMATO
    ========================== */
    const parseDT = (s)=>{
      if(!s) return null;
      if(typeof s === 'string' && s.includes(" ") && !s.includes("T")){
        s = s.replace(" ","T");
      }
      const d = new Date(s);
      return isNaN(d.getTime()) ? null : d;
    };

    const pad=(n)=> n<10 ? "0"+n : ""+n;

    const fmtDate = (s)=>{
      const d = parseDT(s);
      if(!d) return s || "";
      return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    const fmtDelta=(ms)=>{
      if(ms == null || ms < 0) return "";
      const totalMin = Math.round(ms/60000);
      const days = Math.floor(totalMin/(60*24));
      const hrs  = Math.floor((totalMin%(60*24))/60);
      const mins = totalMin%60;

      if(days>0) return `+${days}d ${hrs}h`;
      if(hrs>0)  return `+${hrs}h ${mins}m`;
      return `+${mins}m`;
    };

    /* ==========================
       PREP / ORDEN
    ========================== */
    let parsed = items.map(x=> ({...x, _dt: parseDT(x.FECHAEVENTO)}));

    // total pipeline
    const first = parsed[0]._dt;
    const last  = parsed[parsed.length-1]._dt;
    const total = (first && last) ? fmtDelta(last - first).replace("+","") : "";

    // observación (si existe) - viene repetida, tomamos la primera no vacía
    const obs = (parsed.find(x => x.OBSERVACIONES && (""+x.OBSERVACIONES).trim() !== "") || {}).OBSERVACIONES;
    const estadoFinal = parseInt(parsed[parsed.length-1].ESTADOCOT);
    const requiereObs = [5,6,7].includes(estadoFinal);

    /* ==========================
       BREAKDOWN POR TRANSICIÓN
    ========================== */
    let transRows = [];
    for(let i=1;i<parsed.length;i++){
      const a = parsed[i-1];
      const b = parsed[i];
      if(a._dt && b._dt){
        const delta = fmtDelta(b._dt - a._dt).replace("+","");
        transRows.push(`
          <tr>
            <td>${a.NOMBREESTADOCOT}</td>
            <td style="text-align:center;">→</td>
            <td>${b.NOMBREESTADOCOT}</td>
            <td style="text-align:right;"><strong>${delta}</strong></td>
          </tr>
        `);
      }
    }

    const breakdownHTML = transRows.length ? `
      <div class="tl-break card">
        <div class="tl-break-title">
          <i class="fa fa-stopwatch"></i> Tiempos entre etapas
        </div>
        <div class="table-responsive">
          <table class="table table-sm mb-0">
            <thead>
              <tr>
                <th>Desde</th>
                <th></th>
                <th>Hasta</th>
                <th style="text-align:right;">Tiempo</th>
              </tr>
            </thead>
            <tbody>
              ${transRows.join("")}
            </tbody>
          </table>
        </div>
      </div>
    ` : "";

    /* ==========================
       TIMELINE VISUAL
    ========================== */
    let htmlItems = parsed.map((x,idx)=>{
      const meta = estadoMeta(x.ESTADOCOT);
      const prev = idx>0 ? parsed[idx-1]._dt : null;
      const delta = (prev && x._dt) ? fmtDelta(x._dt - prev) : "";

      // Mostrar observación SOLO en el evento final si es estado negativo
      const mostrarObsAqui = (idx === parsed.length-1 && requiereObs && obs);

      return `
        <div class="tl-item">

          <div class="tl-marker ${meta.cls}">
            <i class="fa ${meta.icon}"></i>
          </div>

          <div class="tl-card">
            <div class="tl-top">
              <div class="tl-title">
                ${x.NOMBREESTADOCOT}
                ${delta ? `<span class="tl-time">${delta}</span>` : ``}
              </div>
            </div>

            <div class="tl-sub">
              <span><i class="fa fa-calendar"></i> ${fmtDate(x.FECHAEVENTO)}</span>
              ${x.USUARIO ? `<span class="tl-user"><i class="fa fa-user"></i> ${x.USUARIO}</span>` : ``}
            </div>

            ${mostrarObsAqui ? `
              <div class="tl-obs">
                <div class="tl-obs-title"><i class="fa fa-comment"></i> Observación</div>
                <div class="tl-obs-body">${escapeHtml(obs)}</div>
              </div>
            ` : ""}

          </div>
        </div>
      `;
    }).join("");

    const lastMeta = estadoMeta(parsed[parsed.length-1].ESTADOCOT);

    const resumen = `
      <div class="tl-summary">
        <div>
          <div class="tl-estado">
            Estado actual:
            <span class="tl-badge ${lastMeta.cls}">
              <i class="fa ${lastMeta.icon}"></i> ${parsed[parsed.length-1].NOMBREESTADOCOT}
            </span>
          </div>
          <div class="tl-count">Eventos registrados: <b>${items.length}</b></div>
        </div>

        <div class="tl-total">
          <div>Duración total</div>
          <strong>${total || "-"}</strong>
        </div>
      </div>
    `;

    let htmlModal = `
      <div class="modal fade" id="modalTimeline">
        <div class="modal-dialog modal-lg">
          <div class="modal-content">

            <div class="modal-header tl-header">
              <div>
                <h5 class="mb-0"><i class="fa fa-stream"></i> Pipeline de estados</h5>
                <small class="text-white-50">Historial de estados de la cotización</small>
              </div>
              <button type="button" class="close text-white" data-dismiss="modal">&times;</button>
            </div>

            <div class="modal-body">
              ${resumen}
              ${breakdownHTML}
              <div class="tl-wrap">${htmlItems}</div>
            </div>

            <div class="modal-footer">
              <button class="btn btn-secondary" data-dismiss="modal">Cerrar</button>
            </div>

          </div>
        </div>
      </div>

      <style>
        #modalTimeline .tl-header{ background:#1f2937; color:#fff; }
        #modalTimeline .tl-summary{
          display:flex; justify-content:space-between; align-items:center;
          margin-bottom:16px; padding:14px; border-radius:12px; background:#f7f7f7;
        }
        #modalTimeline .tl-estado{ font-weight:800; font-size:1rem; }
        #modalTimeline .tl-count{ font-size:13px; color:#666; margin-top:4px; }
        #modalTimeline .tl-total{ text-align:right; }
        #modalTimeline .tl-total strong{ font-size:22px; }

        #modalTimeline .tl-badge{
          display:inline-block; padding:6px 10px; border-radius:999px;
          color:#fff; font-size:.85rem; font-weight:900; margin-left:8px;
        }

        #modalTimeline .tl-break.card{
          border:0; border-radius:12px;
          box-shadow:0 3px 12px rgba(0,0,0,.08);
          margin-bottom:16px;
        }
        #modalTimeline .tl-break-title{
          padding:12px 14px;
          font-weight:900;
          border-bottom:1px solid rgba(0,0,0,.06);
        }
        #modalTimeline .tl-wrap{ position:relative; padding-left:42px; margin-top:10px; }
        #modalTimeline .tl-wrap:before{
          content:''; position:absolute; left:19px; top:4px; bottom:4px;
          width:2px; background:rgba(0,0,0,.12);
        }
        #modalTimeline .tl-item{ position:relative; margin-bottom:18px; }
        #modalTimeline .tl-marker{
          position:absolute; left:-42px; top:0;
          width:34px; height:34px; border-radius:50%;
          display:flex; align-items:center; justify-content:center;
          color:#fff; font-size:13px; box-shadow:0 6px 18px rgba(0,0,0,.16);
        }
        #modalTimeline .tl-card{
          background:#fff; padding:12px 14px; border-radius:12px;
          box-shadow:0 3px 12px rgba(0,0,0,.08);
        }
        #modalTimeline .tl-title{ font-weight:900; font-size:1.02rem; }
        #modalTimeline .tl-time{
          background:#eee; border-radius:999px; padding:2px 8px;
          font-size:11px; margin-left:8px; font-weight:800;
        }
        #modalTimeline .tl-sub{ font-size:12px; color:#777; margin-top:6px; }
        #modalTimeline .tl-user{ margin-left:10px; }

        #modalTimeline .tl-obs{
          margin-top:10px;
          border:1px solid rgba(0,0,0,.08);
          border-radius:10px;
          padding:10px 12px;
          background:#fff7f7;
        }
        #modalTimeline .tl-obs-title{
          font-weight:900;
          margin-bottom:6px;
          color:#a10000;
        }
        #modalTimeline .tl-obs-body{
          font-size:13px;
          color:#333;
          white-space: pre-wrap;
        }

        /* Colores aislados del theme */
        #modalTimeline .tl-info{ background:#17a2b8; }
        #modalTimeline .tl-success{ background:#28a745; }
        #modalTimeline .tl-primary{ background:#007bff; }
        #modalTimeline .tl-warning{ background:#f59e0b; color:#111; }
        #modalTimeline .tl-danger{ background:#dc3545; }
        #modalTimeline .tl-dark{ background:#374151; }
        #modalTimeline .tl-secondary{ background:#6c757d; }
        #modalTimeline .tl-badge.tl-warning{ color:#111; }
      </style>
    `;

    $('#modalTimeline').remove();
    $('body').append(htmlModal);
    $('#modalTimeline').modal('show');
    $('#modalTimeline').on('hidden.bs.modal', function(){ $(this).remove(); });

  });

  // Evitar XSS si una observación tiene caracteres HTML
  function escapeHtml(str){
    if(str == null) return '';
    return String(str)
      .replaceAll('&','&amp;')
      .replaceAll('<','&lt;')
      .replaceAll('>','&gt;')
      .replaceAll('"','&quot;')
      .replaceAll("'","&#039;");
  }
}



init();

// =============================================================
// SOLICITUDES DE ELIMINACION LOGICA - FEPADE
// =============================================================

function mensajeEliminacionError(xhr, mensaje) {
    var respuesta = xhr && xhr.responseJSON;

    if (respuesta && respuesta.mensaje) {
        return respuesta.mensaje;
    }

    return (xhr && xhr.responseText && xhr.responseText.length < 300 ? xhr.responseText : '') || mensaje || 'No se pudo completar la operación.';
}

function solicitarEliminacionCotizacion(idcotizacion) {
    bootbox.prompt(
        'Indique el motivo para solicitar la eliminación de la cotización #' +
        idcotizacion + ' (mínimo 10 caracteres):',
        function (motivo) {
            if (motivo === null) return;

            motivo = $.trim(motivo || '');

            if (motivo.length < 10) {
                bootbox.alert('El motivo debe tener al menos 10 caracteres.');
                return;
            }

            $.ajax({
                url: '../ajax/cotizacion.php?op=solicitar_eliminacion',
                type: 'POST',
                dataType: 'json',
                data: {
                    idcotizacion: idcotizacion,
                    motivo: motivo,
                    csrf_token: CSRF_ELIMINACION
                }
            }).done(function (respuesta) {
                if (respuesta.ok) {
                    bootbox.alert(
                        'La solicitud se registró correctamente y está pendiente de revisión.'
                    );
                } else {
                    bootbox.alert(respuesta.mensaje || 'No se pudo registrar.');
                }
            }).fail(function (xhr) {
                bootbox.alert(
                    mensajeEliminacionError(xhr, 'Error al registrar la solicitud.')
                );
            });
        }
    );
}

function escaparTextoEliminacion(valor) {
    return $('<div>').text(valor == null ? '' : String(valor)).html();
}

function mostrarSolicitudesEliminacion() {
    $.ajax({
        url: '../ajax/cotizacion.php?op=listar_solicitudes_eliminacion',
        type: 'GET',
        dataType: 'json'
    }).done(function (respuesta) {
        if (!respuesta.ok) {
            bootbox.alert(respuesta.mensaje || 'No se pudo consultar.');
            return;
        }

        var solicitudes = respuesta.data || [];
        var contenido = '';

        if (!solicitudes.length) {
            contenido = '<p>No hay solicitudes pendientes.</p>';
        } else {
            contenido =
                '<div class="table-responsive">' +
                '<table class="table table-striped table-bordered">' +
                '<thead><tr>' +
                '<th>Referencia</th><th>Empresa</th>' +
                '<th>Solicitado por</th><th>Motivo</th>' +
                '<th>Fecha</th><th>Acciones</th>' +
                '</tr></thead><tbody>';

            solicitudes.forEach(function (s) {
                var id = parseInt(s.id, 10);

                contenido +=
                    '<tr>' +
                    '<td>' + escaparTextoEliminacion(s.CODREFERENCIA) + '</td>' +
                    '<td>' + escaparTextoEliminacion(s.EMPRESA) + '</td>' +
                    '<td>' + escaparTextoEliminacion(s.solicitado_por) + '</td>' +
                    '<td>' + escaparTextoEliminacion(s.motivo) + '</td>' +
                    '<td>' + escaparTextoEliminacion(s.solicitado_at) + '</td>' +
                    '<td>' +
                    '<button type="button" class="btn btn-info btn-xs localizar-cotizacion" data-referencia="' + escaparTextoEliminacion(s.CODREFERENCIA) + '">Ver cotización</button> ' +
                    '<button type="button" class="btn btn-success btn-xs revisar-eliminacion" ' +
                    'data-id="' + id + '" data-decision="APROBADA">' +
                    'Aprobar</button> ' +
                    '<button type="button" class="btn btn-warning btn-xs revisar-eliminacion" ' +
                    'data-id="' + id + '" data-decision="RECHAZADA">' +
                    'Rechazar</button>' +
                    '</td></tr>';
            });

            contenido += '</tbody></table></div>';
        }

        var dialogo = bootbox.dialog({
            title: 'Solicitudes pendientes de eliminación',
            message: contenido,
            size: 'large',
            buttons: {
                cerrar: {
                    label: 'Cerrar',
                    className: 'btn-default'
                }
            }
        });

        dialogo.on('click', '.localizar-cotizacion', function () {
            var referencia = $(this).attr('data-referencia') || '';
            dialogo.modal('hide');
            if (tabla) tabla.search(referencia).draw();
            $('#listadoregistros').show();
            $('#formularioregistros').hide();
        });

        dialogo.on('click', '.revisar-eliminacion', function () {
            var id = parseInt($(this).attr('data-id'), 10);
            var decision = $(this).attr('data-decision');

            dialogo.modal('hide');

            if (decision === 'APROBADA') {
                bootbox.confirm(
                    '¿Confirma la eliminación de esta cotización? ' +
                    'La cotización, todas sus fechas registradas y los ' +
                    'insumos asociados dejarán de estar disponibles para ' +
                    'consulta, modificación o descarga. ' +
                    'Esta acción no podrá revertirse desde el sistema.',
                    function (confirmado) {
                        if (confirmado) {
                            enviarRevisionEliminacion(id, decision, '');
                        } else {
                            mostrarSolicitudesEliminacion();
                        }
                    }
                );
            } else {
                bootbox.prompt(
                    'Indique el motivo del rechazo:',
                    function (observacion) {
                        if (observacion === null) {
                            mostrarSolicitudesEliminacion();
                            return;
                        }

                        observacion = $.trim(observacion || '');

                        if (!observacion) {
                            bootbox.alert('Debe indicar el motivo del rechazo.');
                            return;
                        }

                        enviarRevisionEliminacion(
                            id,
                            decision,
                            observacion
                        );
                    }
                );
            }
        });

    }).fail(function (xhr) {
        bootbox.alert(
            mensajeEliminacionError(xhr, 'Error consultando solicitudes.')
        );
    });
}

function enviarRevisionEliminacion(idSolicitud, decision, observacion) {
    $.ajax({
        url: '../ajax/cotizacion.php?op=revisar_solicitud_eliminacion',
        type: 'POST',
        dataType: 'json',
        data: {
            id_solicitud: idSolicitud,
            decision: decision,
            observacion: observacion,
            csrf_token: CSRF_ELIMINACION
        }
    }).done(function (respuesta) {
        if (respuesta.ok) {
            bootbox.alert(
                decision === 'APROBADA'
                    ? 'La cotización ha sido eliminada correctamente.'
                    : 'Solicitud rechazada.'
            );

            if (typeof tabla !== 'undefined' && tabla) {
                tabla.ajax.reload(null, false);
            }
        } else {
            bootbox.alert(
                respuesta.mensaje || 'No se pudo revisar la solicitud.'
            );
        }
    }).fail(function (xhr) {
        bootbox.alert(
            mensajeEliminacionError(xhr, 'Error al revisar la solicitud.')
        );
    });
}


// Permisos dinámicos de eliminación lógica. El servidor siempre valida cada operación.
window.PERMISO_SOLICITAR_ELIMINACION = false;
$(function () {
    $.getJSON('../ajax/cotizacion.php?op=permisos_eliminacion')
        .done(function (r) {
            window.PERMISO_SOLICITAR_ELIMINACION = !!(r && r.ok && r.solicitar);
        });
});
