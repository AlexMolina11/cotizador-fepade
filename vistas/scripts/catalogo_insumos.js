/* =====================================================
   COTIZADOR FEPADE
   Catálogo unificado de insumos
   ===================================================== */

var CatalogoInsumos = (function ($) {

    "use strict";

    var estado = {
        detalle: null,
        participantes: 0,
        categorias: [],
        insumos: [],
        categoria: null,
        busqueda: "",
        soloSeleccionados: false,
        ocupado: false,
        cargando: false,
        error: false,
        version: 0
    };

    var endpoint = "../ajax/cotizacion_detalle.php";

    function moneda(valor) {

        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD"
        }).format(Number(valor) || 0);
    }

    function normalizar(texto) {

        return String(texto || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();
    }

    function boton(texto, clase) {

        return $("<button>", {
            type: "button",
            class: clase
        }).text(texto);
    }

    function mensaje(texto, error) {

        $("#ci-estado")
            .text(texto)
            .toggleClass("error", !!error)
            .toggleClass("guardado", !error);
    }

    function bloquear(valor) {

        estado.ocupado = valor;

        $("#catalogo-insumos")
            .find("button, input, select")
            .prop("disabled", valor);

        $("#btnGuardar, #btnCancelar, #btnVistaPrevia")
            .prop("disabled", valor);
    }


    function valoresEdicion(insumo) {

        function normalizarValor(valor) {

            if (valor === "" || valor === null ||
                valor === undefined) {
                return "";
            }

            return String(Number(valor));
        }

        return JSON.stringify([
            normalizarValor(insumo.cantidadEdicion),
            normalizarValor(insumo.precioEdicion),
            String(insumo.tarifaElegida || "")
        ]);
    }

    function tieneCambios(insumo) {

        return insumo.valoresOriginales !== undefined &&
            valoresEdicion(insumo) !==
            insumo.valoresOriginales;
    }

    function obtenerPendientes() {

        return estado.insumos.filter(tieneCambios);
    }

    function actualizarPendientes() {

        var pendientes = obtenerPendientes();

        var aviso = $("#ci-aviso-pendientes");

        if (!aviso.length) {

            aviso = $("<div>", {
                id: "ci-aviso-pendientes",
                class: "alert alert-warning",
                role: "status"
            }).css({
                margin: "10px 15px",
                padding: "10px 14px"
            });

            $("#catalogo-insumos").prepend(aviso);
        }

        aviso.toggle(pendientes.length > 0);

        aviso.text(
            "Tiene " + pendientes.length +
            (pendientes.length === 1
                ? " insumo con cambios sin guardar. "
                : " insumos con cambios sin guardar. ") +
            "Presione Agregar o Actualizar para registrarlos."
        );

        $("#ci-listado .ci-fila-insumo").each(function () {

            var fila = $(this);

            var insumo = estado.insumos.find(function (item) {
                return String(item.id) ===
                    String(fila.attr("data-idinsumo"));
            });

            if (!insumo) {
                return;
            }

            var pendiente = tieneCambios(insumo);

            fila.css(
                "box-shadow",
                pendiente
                    ? "inset 3px 0 #f39c12"
                    : ""
            );

            var etiqueta = fila.find(".ci-pendiente");

            if (pendiente && !etiqueta.length) {

                fila.find(".ci-col-nombre").append(
                    $("<div>", {
                        class: "ci-pendiente"
                    }).css({
                        color: "#a66a00",
                        fontSize: "11px",
                        fontWeight: "600"
                    }).text("Cambios pendientes")
                );

            } else if (!pendiente) {

                etiqueta.remove();
            }
        });
    }

    function puedeSalir() {

        if (estado.ocupado || estado.cargando) {

            bootbox.alert(
                "Espere a que finalice la operación."
            );

            return false;
        }

        if (obtenerPendientes().length > 0) {

            bootbox.alert(
                "Tiene insumos con cambios sin guardar. " +
                "Presione Agregar o Actualizar antes de continuar."
            );

            return false;
        }

        return true;
    }

    function confirmarSalida(callback) {

        if (estado.ocupado || estado.cargando) {

            bootbox.alert(
                "Espere a que finalice la operación."
            );

            return;
        }

        var pendientes = obtenerPendientes();

        if (!pendientes.length) {

            callback();
            return;
        }

        bootbox.confirm({

            title: "Cambios sin guardar",

            message:
                "Tiene " + pendientes.length +
                " insumo(s) con cambios pendientes. " +
                "Si continúa, perderá esas modificaciones. " +
                "Los insumos registrados no se eliminarán.",

            buttons: {

                cancel: {
                    label: "Seguir editando",
                    className: "btn-default"
                },

                confirm: {
                    label: "Descartar cambios",
                    className: "btn-danger"
                }
            },

            callback: function (confirmado) {

                if (confirmado &&
                    !estado.ocupado &&
                    !estado.cargando) {

                    callback();
                }
            }
        });
    }

    function reiniciar() {

        $("#ci-aviso-pendientes").remove();

        estado.version++;

        estado.detalle = null;
        estado.participantes = 0;
        estado.categorias = [];
        estado.insumos = [];
        estado.categoria = null;
        estado.busqueda = "";
        estado.soloSeleccionados = false;
        estado.cargando = false;
        estado.error = false;

        $("#ci-busqueda").val("");
        $("#ci-seleccionados").prop("checked", false);

        $("#ci-categorias, #ci-listado, #ci-resumen")
            .empty();

        $("#ci-total").text("$0.00");

        mensaje("", false);
    }

    function cargar(idDetalle, conservarFiltros, conservarPendientes) {

        if (!idDetalle || estado.ocupado) {
            return;
        }

        idDetalle = String(idDetalle);

        var borradores = Object.create(null);

        if (conservarPendientes &&
            estado.detalle === idDetalle) {

            obtenerPendientes().forEach(function (insumo) {

                borradores[String(insumo.id)] = {
                    cantidadEdicion: insumo.cantidadEdicion,
                    precioEdicion: insumo.precioEdicion,
                    tarifaElegida: insumo.tarifaElegida
                };
            });
        }

        if (
            !conservarFiltros ||
            estado.detalle !== idDetalle
        ) {
            reiniciar();
        }

        estado.detalle = idDetalle;
        estado.cargando = true;
        estado.error = false;

        var version = ++estado.version;

        $("#ci-listado").empty().append(
            $("<div>", {
                class: "ci-vacio"
            }).text("Cargando catálogo de insumos...")
        );

        mensaje("Consultando catálogo...", false);

        $.ajax({

            url: endpoint + "?op=listarCatalogoInsumos",

            type: "POST",

            dataType: "json",

            cache: false,

            data: {
                iddetallecot: idDetalle
            }

        }).done(function (respuesta) {

            if (version !== estado.version) {
                return;
            }

            if (!respuesta.ok || !respuesta.data) {

                mostrarErrorCarga();

                return;
            }

            var datos = respuesta.data;

            estado.participantes =
                Number(datos.participantes);

            estado.categorias =
                datos.categorias || [];

            estado.insumos =
                datos.insumos || [];

            estado.insumos.forEach(function (insumo) {

                insumo.cantidadEdicion = insumo.registrado
                    ? Number(insumo.cantidad)
                    : Number(insumo.cantidad_sugerida) || 1;

                insumo.precioEdicion = "";

                insumo.tarifaElegida = "";

                if (insumo.registrado) {

                    insumo.precioEdicion =
                        insumo.precio_registrado === null
                            ? ""
                            : String(insumo.precio_registrado);

                    var coincidencia =
                        insumo.tarifas.find(function (tarifa) {

                            return Number(tarifa.precio) ===
                                Number(insumo.precio_registrado);
                        });

                    if (
                        coincidencia &&
                        insumo.precio_registrado !== null
                    ) {

                        insumo.tarifaElegida =
                            coincidencia.codigo;

                    } else {

                        insumo.tarifaElegida =
                            "REGISTRADO";
                    }

                } else if (insumo.tarifas.length === 1) {

                    insumo.tarifaElegida =
                        insumo.tarifas[0].codigo;

                    insumo.precioEdicion =
                        insumo.tarifas[0].precio;
                }
            });

            estado.insumos.forEach(function (insumo) {

                insumo.valoresOriginales =
                    valoresEdicion(insumo);

                var borrador =
                    borradores[String(insumo.id)];

                if (borrador) {

                    insumo.cantidadEdicion =
                        borrador.cantidadEdicion;

                    insumo.precioEdicion =
                        borrador.precioEdicion;

                    insumo.tarifaElegida =
                        borrador.tarifaElegida;
                }
            });

            if (estado.categoria === null) {

                estado.categoria =
                    estado.categorias.length
                        ? Number(estado.categorias[0].id)
                        : null;
            }

            $("#ci-informacion").text(
                estado.insumos.length + " insumos · " +
                estado.categorias.length + " categorías · " +
                estado.participantes + " participantes"
            );

            renderizar();

            mensaje("Catálogo actualizado", false);

        }).fail(function () {

            if (version === estado.version) {

                mostrarErrorCarga();
            }

        }).always(function () {

            if (version === estado.version) {

                estado.cargando = false;
            }
        });
    }

    function mostrarErrorCarga() {

        estado.error = true;

        $("#ci-listado").empty().append(

            $("<div>", {
                class: "ci-vacio"
            }).append(

                $("<p>").text(
                    "No se pudo cargar el catálogo."
                ),

                boton(
                    "Volver a intentar",
                    "btn btn-default"
                ).on("click", function () {

                    cargar(estado.detalle, true, true);
                })
            )
        );

        mensaje("Error al consultar el catálogo", true);
    }

    function renderizar() {

        renderizarCategorias();

        renderizarInsumos();

        renderizarResumen();
    }

    function renderizarCategorias() {

        var contenedor = $("#ci-categorias").empty();

        contenedor.append(

            $("<div>", {
                class: "ci-categorias-titulo"
            }).text("CATEGORÍAS")
        );

        estado.categorias.forEach(function (categoria) {

            var id = Number(categoria.id);

            var seleccionados =
                estado.insumos.filter(function (insumo) {

                    return Number(insumo.idtipo) === id &&
                        insumo.registrado;

                }).length;

            var textoContador = seleccionados > 0
                ? seleccionados + "/" + categoria.total
                : categoria.total;

            var elemento = $("<button>", {

                type: "button",

                class: "ci-categoria"

            }).toggleClass(
                "activa",
                estado.categoria === id &&
                estado.busqueda === "" &&
                !estado.soloSeleccionados
            );

            elemento.append(

                $("<span>").text(categoria.nombre),

                $("<span>", {
                    class: "ci-contador"
                }).text(textoContador)
            );

            elemento.on("click", function () {

                estado.categoria = id;

                estado.busqueda = "";

                estado.soloSeleccionados = false;

                $("#ci-busqueda").val("");

                $("#ci-seleccionados")
                    .prop("checked", false);

                renderizarCategorias();

                renderizarInsumos();
            });

            contenedor.append(elemento);
        });
    }

    function obtenerResultados() {

        var termino = normalizar(estado.busqueda);

        return estado.insumos.filter(function (insumo) {

            if (
                estado.soloSeleccionados &&
                !insumo.registrado
            ) {

                return false;
            }

            if (termino !== "") {

                var texto = normalizar(

                    insumo.nombre + " " +
                    insumo.id + " " +
                    insumo.categoria
                );

                return texto.indexOf(termino) !== -1;
            }

            if (estado.soloSeleccionados) {

                return true;
            }

            return Number(insumo.idtipo) ===
                estado.categoria;
        });
    }

    function renderizarInsumos() {

        var resultados = obtenerResultados();

        var contenedor = $("#ci-listado").empty();

        var categoria =
            estado.categorias.find(function (item) {

                return Number(item.id) ===
                    estado.categoria;
            });

        var titulo = categoria
            ? categoria.nombre
            : "Insumos";

        if (estado.busqueda !== "") {

            titulo = "Resultados de búsqueda";

        } else if (estado.soloSeleccionados) {

            titulo = "Insumos seleccionados";
        }

        $("#ci-titulo-resultados").text(titulo);

        $("#ci-resultados-info").text(

            resultados.length +
            (resultados.length === 1
                ? " insumo encontrado"
                : " insumos encontrados")
        );

        if (!resultados.length) {

            contenedor.append(

                $("<div>", {
                    class: "ci-vacio"
                }).text("No se encontraron insumos.")
            );

            return;
        }

        /* Encabezado del listado */

        var listado = $("<div>", {
            class: "ci-lista-tabular"
        });
        
        var encabezado = $("<div>", {
            class: "ci-lista-encabezado"
        });
        
        encabezado.append(
        
            $("<div>").text("Descripción del insumo"),
        
            $("<div>").text("Tarifa / Precio unitario"),
        
            $("<div>").text("Cantidad"),
        
            $("<div>").text("Subtotal"),
        
            $("<div>").text("Acciones")
        );
        
        listado.append(encabezado);
        
        /* Generar una fila por insumo */
        
        resultados.forEach(function (insumo) {
        
            listado.append(
                crearFilaInsumo(insumo)
            );
        });
        
        contenedor.append(listado);

        actualizarPendientes();
    }

    function crearFilaInsumo(insumo) {

        /* =========================================
           ESTRUCTURA PRINCIPAL DE LA FILA
           ========================================= */
    
        var fila = $("<div>", {
    
            class: "ci-fila-insumo",
    
            "data-idinsumo": insumo.id
    
        }).toggleClass(
            "seleccionado",
            insumo.registrado
        );
    
        var columnaNombre = $("<div>", {
            class: "ci-col-nombre"
        });
    
        var columnaPrecio = $("<div>", {
            class: "ci-col-precio"
        });
    
        var columnaCantidad = $("<div>", {
            class: "ci-col-cantidad"
        });
    
        var columnaSubtotal = $("<div>", {
            class: "ci-col-subtotal"
        });
    
        var columnaAcciones = $("<div>", {
            class: "ci-col-acciones"
        });
    
        /* =========================================
           1. DESCRIPCION DEL INSUMO
           ========================================= */
    
        var nombre = $("<div>", {
            class: "ci-fila-nombre"
        }).text(insumo.nombre);
    
        var referencia = $("<div>", {
            class: "ci-fila-referencia"
        }).text(
            "ID " + insumo.id +
            " · " + insumo.categoria
        );
    
        columnaNombre.append(
            nombre,
            referencia
        );
    
        if (insumo.registrado) {
    
            columnaNombre.append(
    
                $("<div>", {
                    class: "ci-fila-registrado"
                }).append(
    
                    $("<i>", {
                        class: "fa fa-check-circle"
                    }),
    
                    document.createTextNode(" Registrado")
                )
            );
        }
    
        if (!insumo.activo) {
    
            columnaNombre.append(
    
                $("<div>", {
                    class: "ci-fila-inactivo"
                }).text("Insumo inactivo")
            );
        }
    
        /* =========================================
           2. CALCULO DEL SUBTOTAL
           ========================================= */
    
        var subtotal = $("<strong>", {
            class: "ci-fila-importe"
        });
    
        function actualizarSubtotal() {
    
            var precio = Number(
                insumo.precioEdicion
            );
    
            var cantidad = Number(
                insumo.cantidadEdicion
            );
    
            if (
                insumo.precioEdicion === "" ||
                !Number.isFinite(precio) ||
                !Number.isInteger(cantidad) ||
                cantidad < 1
            ) {
    
                subtotal.text("—");
    
                subtotal.removeClass("ci-negativo");
    
                return;
            }
    
            var total = precio * cantidad;
    
            subtotal.text(
                moneda(total)
            ).toggleClass(
                "ci-negativo",
                total < 0
            );
        }
    
        /* =========================================
           3. PRECIO MANUAL
           ========================================= */
    
        if (insumo.precio_manual) {
    
            var precioManual = $("<input>", {
    
                type: "number",
    
                class: "form-control ci-control-precio",
    
                step: "0.01",
    
                placeholder: "Ingrese precio",
    
                "aria-label": "Precio manual"
    
            }).val(
                insumo.precioEdicion
            );
    
            precioManual.on("input", function () {
    
                insumo.precioEdicion = $(this).val();
    
                actualizarSubtotal();
                actualizarPendientes();
            });
    
            columnaPrecio.append(
    
                precioManual,
    
                $("<div>", {
                    class: "ci-fila-ayuda"
                }).text(
                    "Precio manual (+ / −)"
                )
            );
    
        } else {
    
            /* =====================================
               4. TARIFAS DISPONIBLES
               ===================================== */
    
            var selector = $("<select>", {
    
                class: "form-control ci-control-precio",
    
                "aria-label": "Tarifa"
    
            });
    
            selector.append(
    
                $("<option>", {
                    value: ""
                }).text("Seleccione una tarifa")
            );
    
            insumo.tarifas.forEach(function (tarifa) {
    
                selector.append(
    
                    $("<option>", {
                        value: tarifa.codigo
                    }).text(
    
                        tarifa.nombre +
                        " — " +
                        moneda(tarifa.precio)
                    )
                );
            });
    
            /* Conservar precios históricos */
    
            if (
                insumo.registrado &&
                insumo.tarifaElegida === "REGISTRADO"
            ) {
    
                selector.append(
    
                    $("<option>", {
                        value: "REGISTRADO"
                    }).text(
    
                        "Precio registrado — " +
                        moneda(insumo.precio_registrado)
                    )
                );
            }
    
            selector.val(
                insumo.tarifaElegida
            );
    
            selector.on("change", function () {
    
                insumo.tarifaElegida = $(this).val();
    
                var tarifa =
                    insumo.tarifas.find(function (item) {
    
                        return item.codigo ===
                            insumo.tarifaElegida;
                    });
    
                if (tarifa) {
    
                    insumo.precioEdicion =
                        tarifa.precio;
    
                } else if (
                    insumo.tarifaElegida === "REGISTRADO"
                ) {
    
                    insumo.precioEdicion =
                        insumo.precio_registrado === null
                            ? ""
                            : insumo.precio_registrado;
    
                } else {
    
                    insumo.precioEdicion = "";
                }
    
                actualizarSubtotal();
                actualizarPendientes();
            });
    
            columnaPrecio.append(selector);
        }
    
        /* =========================================
           5. CONTROL DE CANTIDADES
           ========================================= */
    
        var cantidad = $("<input>", {
    
            type: "number",
    
            class: "form-control ci-control-cantidad",
    
            min: "1",
    
            max: "2147483647",
    
            step: "1",
    
            "aria-label": "Cantidad"
    
        }).val(
            insumo.cantidadEdicion
        );
    
        cantidad.on("input", function () {
    
            insumo.cantidadEdicion = $(this).val();
    
            actualizarSubtotal();
            actualizarPendientes();
        });
    
        function cambiarCantidad(valor) {
    
            valor = Math.max(1, valor);
    
            valor = Math.min(2147483647, valor);
    
            insumo.cantidadEdicion = valor;
    
            cantidad.val(valor);
    
            actualizarSubtotal();
            actualizarPendientes();
        }
    
        var menos = boton(
            "−",
            "ci-cantidad-btn"
        ).attr(
            "aria-label",
            "Disminuir cantidad"
        ).on("click", function () {
    
            cambiarCantidad(
                (Number(cantidad.val()) || 1) - 1
            );
        });
    
        var mas = boton(
            "+",
            "ci-cantidad-btn"
        ).attr(
            "aria-label",
            "Aumentar cantidad"
        ).on("click", function () {
    
            cambiarCantidad(
                (Number(cantidad.val()) || 1) + 1
            );
        });
    
        columnaCantidad.append(
    
            $("<div>", {
                class: "ci-fila-cantidad"
            }).append(
                menos,
                cantidad,
                mas
            )
        );
    
        /* Cantidad sugerida para alimentación */
    
        if (Number(insumo.idtipo) === 2) {
    
            columnaCantidad.append(
    
                boton(
    
                    "Usar " +
                    estado.participantes +
                    " participantes",
    
                    "ci-fila-participantes"
    
                ).on("click", function () {
    
                    cambiarCantidad(
                        estado.participantes || 1
                    );
                })
            );
        }
    
        /* =========================================
           6. SUBTOTAL
           ========================================= */
    
        columnaSubtotal.append(subtotal);
    
        actualizarSubtotal();
    
        /* =========================================
           7. BOTON AGREGAR / ACTUALIZAR
           ========================================= */
    
        var botonGuardar = $("<button>", {
    
            type: "button",
    
            class: insumo.registrado
                ? "ci-fila-btn ci-fila-btn-actualizar"
                : "ci-fila-btn ci-fila-btn-agregar"
    
        });
    
        botonGuardar.append(
    
            $("<i>", {
    
                class: insumo.registrado
                    ? "fa fa-save"
                    : "fa fa-plus"
            }),
    
            document.createTextNode(
    
                insumo.registrado
                    ? " Actualizar"
                    : " Agregar"
            )
        );
    
        botonGuardar.on("click", function () {
    
            guardar(insumo);
        });
    
        columnaAcciones.append(
            botonGuardar
        );
    
        /* =========================================
           8. BOTON QUITAR
           ========================================= */
    
        if (insumo.registrado) {
    
            var botonQuitar = $("<button>", {
    
                type: "button",
    
                class: "ci-fila-btn ci-fila-btn-quitar",
    
                title: "Quitar insumo",
    
                "aria-label": "Quitar insumo"
    
            }).append(
    
                $("<i>", {
                    class: "fa fa-trash-o"
                }),
    
                document.createTextNode(" Quitar")
            );
    
            botonQuitar.on("click", function () {
    
                quitar(insumo);
            });
    
            columnaAcciones.append(
                botonQuitar
            );
        }
    
        /* =========================================
           9. CONSTRUIR FILA
           ========================================= */
    
        fila.append(
    
            columnaNombre,
    
            columnaPrecio,
    
            columnaCantidad,
    
            columnaSubtotal,
    
            columnaAcciones
        );
    
        return fila;
    }

    function guardar(insumo) {

        if (estado.ocupado || estado.cargando || estado.error) {
            return;
        }

        var cantidad = Number(insumo.cantidadEdicion);

        var precio = Number(insumo.precioEdicion);

        if (
            !Number.isInteger(cantidad) ||
            cantidad < 1 ||
            cantidad > 2147483647
        ) {

            bootbox.alert("Ingrese una cantidad válida.");

            return;
        }

        if (
            insumo.precioEdicion === "" ||
            !Number.isFinite(precio)
        ) {

            bootbox.alert(
                "Seleccione una tarifa o ingrese un precio."
            );

            return;
        }

        /*
         * Validar descuentos según el tipo de precio.
         */
        
        var conservaPrecioRegistrado =
        
            insumo.registrado &&
        
            insumo.precio_registrado !== null &&
        
            Math.round(precio * 100) ===
        
            Math.round(
                Number(insumo.precio_registrado) * 100
            );
        
        if (
            precio < 0 &&
            !insumo.precio_manual &&
            !conservaPrecioRegistrado
        ) {
        
            bootbox.alert(
        
                "Este insumo no admite descuentos manuales."
            );
        
            return;
        }
        
        /*
         * Verificar que el precio corresponda
         * a una tarifa disponible.
         */
        
        if (!insumo.precio_manual) {
        
            var tarifaValida = insumo.tarifas.some(
        
                function (tarifa) {
        
                    return Math.round(
                        Number(tarifa.precio) * 100
                    ) === Math.round(precio * 100);
                }
            );
        
            if (
                !tarifaValida &&
                !conservaPrecioRegistrado
            ) {
        
                bootbox.alert(
        
                    "Seleccione una tarifa disponible."
                );
        
                return;
            }
        }

        var total = precio * cantidad;

        if (
            Math.abs(precio) > 99999999.99 ||
            Math.abs(total) > 99999999.99
        ) {

            bootbox.alert(
                "El importe supera el máximo permitido."
            );

            return;
        }

        ejecutarOperacion(

            "guardarInsumo",

            {

                iddetallecot: estado.detalle,

                idinsumo: insumo.id,

                cantidad: cantidad,

                precio: precio.toFixed(2),

                total: total.toFixed(2)
            },

            "Guardado",

            "Insumo guardado correctamente"
        );
    }

    function quitar(insumo) {

        if (estado.ocupado || estado.cargando || estado.error) {
            return;
        }

        bootbox.confirm(

            "¿Desea quitar este insumo del detalle?",

            function (confirmado) {

                if (!confirmado || estado.ocupado) {
                    return;
                }

                ejecutarOperacion(

                    "eliminarInsumo",

                    {

                        iddetallecot: estado.detalle,

                        idinsumo: insumo.id
                    },

                    "Eliminado",

                    "Insumo retirado correctamente"
                );
            }
        );
    }

    function ejecutarOperacion(
        operacion,
        datos,
        respuestaEsperada,
        textoExito
    ) {

        var exito = false;

        bloquear(true);

        mensaje("Guardando cambios...", false);

        $.ajax({

            url: endpoint + "?op=" + operacion,

            type: "POST",

            dataType: "text",

            data: datos,

            cache: false

        }).done(function (respuesta) {

            exito =
                String(respuesta).trim() ===
                respuestaEsperada;

            if (!exito) {

                mensaje(
                    "No se pudo completar la operación",
                    true
                );

                bootbox.alert(
                    "No se pudo guardar el cambio."
                );
            }

        }).fail(function () {

            mensaje("Error de comunicación", true);

            bootbox.alert(

                "No se pudo confirmar la operación. " +
                "Recargue el catálogo antes de continuar."
            );

            estado.error = true;

        }).always(function () {

            bloquear(false);

            if (exito) {

                var insumoProcesado =
                    estado.insumos.find(function (item) {

                        return String(item.id) ===
                            String(datos.idinsumo);
                    });

                if (insumoProcesado) {

                    insumoProcesado.valoresOriginales =
                        valoresEdicion(insumoProcesado);
                }

                mensaje(textoExito, false);

                cargar(estado.detalle, true, true);

            } else if (estado.error) {

                mostrarErrorCarga();
            }
        });
    }

    function renderizarResumen() {

        var contenedor = $("#ci-resumen").empty();

        var totalCentavos = 0;

        var seleccionados = 0;

        estado.categorias.forEach(function (categoria) {

            var registrados =
                estado.insumos.filter(function (insumo) {

                    return insumo.registrado &&
                        Number(insumo.idtipo) ===
                        Number(categoria.id);
                });

            if (!registrados.length) {
                return;
            }

            var subtotalCentavos = 0;

            registrados.forEach(function (insumo) {

                subtotalCentavos += Math.round(

                    Number(insumo.total_registrado) * 100
                );
            });

            totalCentavos += subtotalCentavos;

            seleccionados += registrados.length;

            contenedor.append(

                $("<div>", {
                    class: "ci-resumen-fila"
                }).append(

                    $("<span>").text(

                        categoria.nombre +
                        " (" + registrados.length + ")"
                    ),

                    $("<strong>").text(

                        moneda(subtotalCentavos / 100)
                    ).toggleClass(

                        "ci-negativo",

                        subtotalCentavos < 0
                    )
                )
            );
        });

        if (!seleccionados) {

            contenedor.append(

                $("<p>", {
                    class: "ci-estado"
                }).text("Todavía no hay insumos registrados.")
            );
        }

        $("#ci-total").text(

            moneda(totalCentavos / 100)

        ).toggleClass(

            "ci-negativo",

            totalCentavos < 0
        );

        $("#ci-total-seleccionados").text(

            seleccionados +
            (seleccionados === 1
                ? " insumo registrado"
                : " insumos registrados")
        );
    }

    function iniciar() {

        $("#ci-busqueda")

            .off(".catalogo")

            .on("input.catalogo", function () {

                if (estado.cargando || estado.error) {
                    return;
                }

                estado.busqueda = $(this).val();

                renderizarCategorias();

                renderizarInsumos();
            });

        $("#ci-seleccionados")

            .off(".catalogo")

            .on("change.catalogo", function () {

                if (estado.cargando || estado.error) {
                    return;
                }

                estado.soloSeleccionados =
                    $(this).is(":checked");

                renderizarCategorias();

                renderizarInsumos();
            });

        $("#ci-recargar")

            .off(".catalogo")

            .on("click.catalogo", function () {

                confirmarSalida(function () {

                    cargar(estado.detalle, true, false);
                });
            });

        $("#catalogo-insumos")

            .off("keydown.catalogo")

            .on("keydown.catalogo", "input", function (e) {

                if (e.key === "Enter") {

                    e.preventDefault();
                }
            });

        $(window)
            .off("beforeunload.catalogo")
            .on("beforeunload.catalogo", function (e) {

            if (estado.ocupado ||
                obtenerPendientes().length > 0) {

                e.preventDefault();

                e.originalEvent.returnValue = "";

                return "";
            }
        });
    }

    return {

        iniciar: iniciar,

        cargar: cargar,

        reiniciar: reiniciar,

        puedeSalir: puedeSalir,

        confirmarSalida: confirmarSalida,

        tienePendientes: function () {

            return obtenerPendientes().length > 0;
        },

        ocupado: function () {

            return estado.ocupado;
        },

        puedePrevisualizar: function () {

            return !estado.ocupado &&
                !estado.cargando &&
                !estado.error &&
                obtenerPendientes().length === 0;
        }
    };

})(jQuery);
