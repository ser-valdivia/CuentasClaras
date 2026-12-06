const DEFAULT_TITLE = "Nombre del evento";

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function capitalizarPalabras(valor) {
  return valor.replace(/(^|\s)(\S)/g, (_, espacio, letra) => espacio + letra.toUpperCase());
}

function formatearMoneda(valor) {
  return "$" + Number(valor || 0).toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function crearContenidoFilaHTML() {
  return `
    <div class="col-eliminar">
      <button type="button" class="btn btn-danger btn-sm btn-eliminar-fila rounded-circle"
        title="Eliminar fila" aria-label="Eliminar fila">&times;</button>
    </div>
    <div class="col-nombre">
      <input type="text" class="form-control nombreInput" placeholder="Nombre" aria-label="Nombre">
    </div>
    <div class="col-concepto d-none conceptoCol">
      <input type="text" class="form-control conceptoInput" placeholder="Concepto" aria-label="Concepto">
    </div>
    <div class="col-monto d-none montoCol">
      <input type="number" class="form-control montoInput" placeholder="Monto" value="0" min="0" step="any" aria-label="Monto">
    </div>
    <div class="col-participantes d-none nombres-listado"></div>
  `;
}

// --- Título editable ---
const titleEl = document.getElementById("editableTitle");

titleEl.addEventListener("click", function () {
  titleEl.contentEditable = "true";
  titleEl.classList.add("is-editing");
  if (titleEl.textContent.trim() === DEFAULT_TITLE) {
    titleEl.textContent = "";
  }
  titleEl.focus();
});

titleEl.addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    e.preventDefault();
    titleEl.blur();
  }
});

titleEl.addEventListener("input", function () {
  const limpio = titleEl.textContent.replace(/[\r\n]+/g, " ");
  if (limpio !== titleEl.textContent || titleEl.textContent.length > 30) {
    titleEl.textContent = limpio.slice(0, 30);
    const range = document.createRange();
    const sel = window.getSelection();
    range.selectNodeContents(titleEl);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  }
});

titleEl.addEventListener("blur", function () {
  titleEl.contentEditable = "false";
  titleEl.classList.remove("is-editing");
  if (titleEl.textContent.trim() === "") {
    titleEl.textContent = DEFAULT_TITLE;
  }
});

// --- Configuración de filas ---
function configurarFila(fila) {
  const nombreInput = fila.querySelector(".nombreInput");
  const conceptoCol = fila.querySelector(".conceptoCol");
  const conceptoInput = fila.querySelector(".conceptoInput");
  const montoCol = fila.querySelector(".montoCol");
  const montoInput = fila.querySelector(".montoInput");
  const listadoCol = fila.querySelector(".nombres-listado");
  const btnEliminar = fila.querySelector(".btn-eliminar-fila");

  nombreInput.setAttribute("maxlength", 30);
  if (conceptoInput) conceptoInput.setAttribute("maxlength", 30);
  montoInput.setAttribute("min", 0);
  fila.dataset.lastNombre = nombreInput.value.trim().toLowerCase();

  nombreInput.addEventListener("input", function () {
    const valorCapitalizado = capitalizarPalabras(nombreInput.value);
    if (valorCapitalizado !== nombreInput.value) {
      const pos = nombreInput.selectionStart;
      nombreInput.value = valorCapitalizado;
      if (pos !== null) {
        nombreInput.setSelectionRange(pos, pos);
      }
    }

    const filasContainer = document.getElementById("filasContainer");
    if (nombreInput.value.trim() !== "") {
      conceptoCol.classList.remove("d-none");
      montoCol.classList.remove("d-none");
      listadoCol.classList.remove("d-none");
      if (fila === filasContainer.lastElementChild) {
        agregarNuevaFila();
      }
    } else {
      conceptoCol.classList.add("d-none");
      montoCol.classList.add("d-none");
      listadoCol.classList.add("d-none");
      conceptoInput.value = "";
      montoInput.value = "0";
      if (filasContainer.children.length > 1 && fila !== filasContainer.lastElementChild) {
        fila.remove();
      }
    }

    actualizarListadosNombres();
    calcularDeudas();
  });

  montoInput.addEventListener("input", function () {
    if (parseFloat(montoInput.value) < 0) {
      montoInput.value = "0";
    }
    calcularDeudas();
  });

  montoInput.addEventListener("blur", function () {
    if (montoInput.value === "" || isNaN(parseFloat(montoInput.value))) {
      montoInput.value = "0";
      calcularDeudas();
    }
  });

  btnEliminar.addEventListener("click", function () {
    const filasContainer = document.getElementById("filasContainer");
    if (filasContainer.children.length > 1 && fila !== filasContainer.lastElementChild) {
      fila.remove();
      actualizarListadosNombres();
      calcularDeudas();
    }
  });
}

function agregarNuevaFila() {
  const filasContainer = document.getElementById("filasContainer");
  const nuevaFila = document.createElement("div");
  nuevaFila.className = "fila-datos";
  nuevaFila.innerHTML = crearContenidoFilaHTML();
  filasContainer.appendChild(nuevaFila);
  configurarFila(nuevaFila);
  actualizarListadosNombres();
  calcularDeudas();
}

function actualizarListadosNombres() {
  const nombreInputs = Array.from(document.querySelectorAll(".nombreInput"));
  const nombresMapa = new Map();
  nombreInputs.forEach(input => {
    const nombre = input.value.trim();
    if (nombre !== "") {
      const clave = nombre.toLowerCase();
      if (!nombresMapa.has(clave)) {
        nombresMapa.set(clave, nombre);
      }
    }
  });
  const nombresUnicos = Array.from(nombresMapa.values());

  document.querySelectorAll(".fila-datos").forEach(fila => {
    const listadoDiv = fila.querySelector(".nombres-listado");
    const nombrePropio = fila.querySelector(".nombreInput").value.trim();
    const nombrePropioLower = nombrePropio.toLowerCase();
    const prevNombreLower = fila.dataset.lastNombre || "";

    // Conservar los checkboxes actuales de esta misma fila
    const estadosFila = new Map();
    listadoDiv.querySelectorAll('input[type="checkbox"]').forEach(chk => {
      estadosFila.set(chk.value.toLowerCase(), chk.checked);
    });

    if (nombrePropio !== "") {
      listadoDiv.classList.remove("d-none");
    } else {
      listadoDiv.classList.add("d-none");
    }

    if (nombresUnicos.length > 0) {
      listadoDiv.innerHTML = nombresUnicos.map(nombre => {
        const clave = nombre.toLowerCase();
        let checked = false;

        if (estadosFila.has(clave)) {
          checked = estadosFila.get(clave);
        } else if (clave === nombrePropioLower && nombrePropioLower !== "") {
          // Si cambió el nombre de la fila, hereda la selección previa o se marca por defecto
          checked = prevNombreLower && estadosFila.has(prevNombreLower)
            ? estadosFila.get(prevNombreLower)
            : true;
        }

        const safeNombre = escapeHtml(nombre);
        return `
          <label>
            <input type="checkbox" value="${safeNombre}" ${checked ? "checked" : ""}>
            <span>${safeNombre}</span>
          </label>
        `;
      }).join("");
    } else {
      listadoDiv.innerHTML = "";
    }

    fila.dataset.lastNombre = nombrePropioLower;
  });
}

// --- Lógica de cálculo de deudas ---
function calcularDeudas() {
  const filas = Array.from(document.querySelectorAll(".fila-datos"));
  const movimientos = [];
  const integrantesSet = new Set();
  const nombreOriginalMap = {};
  let totalGastado = 0;

  filas.forEach(fila => {
    const nombre = fila.querySelector(".nombreInput").value.trim();
    const concepto = (fila.querySelector(".conceptoInput")?.value || "").trim();
    const monto = parseFloat(fila.querySelector(".montoInput").value);

    if (nombre) {
      nombreOriginalMap[nombre.toLowerCase()] = nombre;
    }

    if (nombre && !isNaN(monto) && monto > 0) {
      const checks = Array.from(fila.querySelectorAll('.nombres-listado input[type="checkbox"]:checked'));
      const integrantes = checks.map(chk => {
        const n = chk.value.trim();
        nombreOriginalMap[n.toLowerCase()] = n;
        return n.toLowerCase();
      }).filter(Boolean);

      integrantes.forEach(n => integrantesSet.add(n));
      integrantesSet.add(nombre.toLowerCase());

      totalGastado += monto;

      if (integrantes.length > 0) {
        movimientos.push({
          pagador: nombre.toLowerCase(),
          concepto: concepto,
          monto: monto,
          integrantes: integrantes
        });
      }
    }
  });

  const integrantes = Array.from(integrantesSet).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" })
  );

  const deudas = {};
  integrantes.forEach(i => {
    deudas[i] = {};
  });

  movimientos.forEach(mov => {
    const { pagador, monto, integrantes: participantes } = mov;
    const parte = monto / participantes.length;
    participantes.forEach(integrante => {
      if (integrante !== pagador) {
        if (!deudas[integrante][pagador]) deudas[integrante][pagador] = 0;
        deudas[integrante][pagador] += parte;
      }
    });
  });

  const deudasNetas = [];
  for (let i = 0; i < integrantes.length; i++) {
    for (let j = i + 1; j < integrantes.length; j++) {
      const a = integrantes[i];
      const b = integrantes[j];
      const deudaA_B = deudas[a][b] || 0;
      const deudaB_A = deudas[b][a] || 0;
      const neto = deudaA_B - deudaB_A;
      if (Math.abs(neto) > 0.009) {
        if (neto > 0) {
          deudasNetas.push({ deudor: a, acreedor: b, monto: neto });
        } else {
          deudasNetas.push({ deudor: b, acreedor: a, monto: -neto });
        }
      }
    }
  }

  const totalBadge = document.getElementById("totalGastoBadge");
  if (totalBadge) {
    totalBadge.textContent = `Total: ${formatearMoneda(totalGastado)}`;
  }

  const resumen = document.getElementById("resumenDeudas");
  resumen.innerHTML = "";
  if (deudasNetas.length === 0) {
    resumen.innerHTML = `<li class="list-group-item text-muted">No hay deudas calculadas aún.</li>`;
  } else {
    deudasNetas.forEach(d => {
      const deudor = escapeHtml(nombreOriginalMap[d.deudor] || d.deudor);
      const acreedor = escapeHtml(nombreOriginalMap[d.acreedor] || d.acreedor);
      resumen.innerHTML += `<li class="list-group-item">${deudor} le debe <strong>${formatearMoneda(d.monto)}</strong> a ${acreedor}</li>`;
    });
  }

  return { movimientos, integrantes, deudasNetas, nombreOriginalMap, totalGastado };
}

// --- Generador de PDF estilizado ---
function construirReportePDFHTML(datos, fechaTexto) {
  const tituloEvento = escapeHtml((titleEl.textContent || "").trim() || DEFAULT_TITLE);
  const { movimientos, integrantes, deudasNetas, nombreOriginalMap, totalGastado } = datos;

  const filasGastosHTML = movimientos.length > 0
    ? movimientos.map(mov => {
      const pagador = escapeHtml(nombreOriginalMap[mov.pagador] || mov.pagador);
      const concepto = mov.concepto
        ? escapeHtml(mov.concepto)
        : `<span style="color:#94a3b8;font-style:italic;">Sin concepto</span>`;
      const participantes = mov.integrantes
        .map(p => escapeHtml(nombreOriginalMap[p] || p))
        .join(", ");

      return `
        <tr style="break-inside:avoid;">
          <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">${pagador}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;color:#334155;">${concepto}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:9.5px;">${participantes}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:600;color:#0f172a;white-space:nowrap;">${formatearMoneda(mov.monto)}</td>
        </tr>
      `;
    }).join("")
    : `
      <tr>
        <td colspan="4" style="padding:10px 8px;text-align:center;color:#64748b;font-style:italic;">
          No hay gastos registrados.
        </td>
      </tr>
    `;

  const deudasHTML = deudasNetas.length > 0
    ? deudasNetas.map(d => {
      const deudor = escapeHtml(nombreOriginalMap[d.deudor] || d.deudor);
      const acreedor = escapeHtml(nombreOriginalMap[d.acreedor] || d.acreedor);
      return `
        <div style="padding:6px 10px;margin-bottom:5px;background:#f8fafc;border:1px solid #e2e8f0;border-left:3px solid #198754;border-radius:4px;font-size:10.5px;break-inside:avoid;">
          <table style="width:100%;border-collapse:collapse;">
            <tr>
              <td style="color:#334155;padding:0;">
                <strong style="color:#0f172a;">${deudor}</strong> debe pagar a <strong style="color:#0f172a;">${acreedor}</strong>
              </td>
              <td style="text-align:right;color:#15803d;font-size:11px;font-weight:700;white-space:nowrap;padding:0 0 0 12px;">
                ${formatearMoneda(d.monto)}
              </td>
            </tr>
          </table>
        </div>
      `;
    }).join("")
    : `
      <div style="padding:9px 10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:4px;color:#64748b;font-size:10.5px;font-style:italic;">
        No hay deudas pendientes entre los participantes.
      </div>
    `;

  return `
    <div style="font-family:'Segoe UI',Roboto,Arial,sans-serif;color:#1e293b;background:#ffffff;width:100%;box-sizing:border-box;font-size:11px;line-height:1.4;">
      <!-- Encabezado -->
      <table style="width:100%;border-collapse:collapse;border-bottom:2px solid #198754;margin-bottom:14px;">
        <tr>
          <td style="padding:0 0 8px 0;vertical-align:bottom;">
            <div style="font-size:9px;text-transform:uppercase;letter-spacing:0.08em;color:#198754;font-weight:700;margin-bottom:2px;">CuentasClaras</div>
            <h1 style="margin:0;font-size:18px;font-weight:700;color:#0f172a;">${tituloEvento}</h1>
          </td>
          <td style="padding:0 0 8px 0;text-align:right;vertical-align:bottom;font-size:9.5px;color:#64748b;white-space:nowrap;">
            <div>Fecha de emisión</div>
            <div style="font-weight:600;color:#334155;">${escapeHtml(fechaTexto)}</div>
          </td>
        </tr>
      </table>

      <!-- Métricas compactas -->
      <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
        <tr>
          <td style="width:32%;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px;padding:7px 10px;vertical-align:top;">
            <div style="font-size:9px;text-transform:uppercase;letter-spacing:0.05em;color:#166534;">Total gastado</div>
            <div style="font-size:13px;font-weight:700;color:#15803d;margin-top:2px;">${formatearMoneda(totalGastado)}</div>
          </td>
          <td style="width:2%;"></td>
          <td style="width:32%;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:7px 10px;vertical-align:top;">
            <div style="font-size:9px;text-transform:uppercase;letter-spacing:0.05em;color:#64748b;">Gastos registrados</div>
            <div style="font-size:13px;font-weight:700;color:#0f172a;margin-top:2px;">${movimientos.length}</div>
          </td>
          <td style="width:2%;"></td>
          <td style="width:32%;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:7px 10px;vertical-align:top;">
            <div style="font-size:9px;text-transform:uppercase;letter-spacing:0.05em;color:#64748b;">Participantes</div>
            <div style="font-size:13px;font-weight:700;color:#0f172a;margin-top:2px;">${integrantes.length}</div>
          </td>
        </tr>
      </table>

      <!-- Detalle de gastos -->
      <div style="margin-bottom:16px;">
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.06em;font-weight:700;color:#198754;margin-bottom:6px;">
          Detalle de gastos
        </div>
        <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;font-size:10.5px;">
          <thead>
            <tr style="background:#f1f5f9;color:#475569;text-align:left;font-size:9.5px;text-transform:uppercase;letter-spacing:0.04em;">
              <th style="padding:6px 8px;border-bottom:1px solid #cbd5e1;width:22%;">Pagó</th>
              <th style="padding:6px 8px;border-bottom:1px solid #cbd5e1;width:26%;">Concepto</th>
              <th style="padding:6px 8px;border-bottom:1px solid #cbd5e1;width:34%;">Participantes</th>
              <th style="padding:6px 8px;border-bottom:1px solid #cbd5e1;width:18%;text-align:right;">Monto</th>
            </tr>
          </thead>
          <tbody>
            ${filasGastosHTML}
          </tbody>
        </table>
      </div>

      <!-- Resumen de deudas -->
      <div style="margin-bottom:14px;">
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.06em;font-weight:700;color:#198754;margin-bottom:6px;">
          Resumen de deudas
        </div>
        ${deudasHTML}
      </div>

      <!-- Pie -->
      <div style="border-top:1px solid #e2e8f0;padding-top:6px;text-align:center;font-size:9px;color:#94a3b8;">
        Generado con CuentasClaras &middot; Realizado por Sergio
      </div>
    </div>
  `;
}

function obtenerMetadatosExportacion() {
  const now = new Date();
  const pad = n => n.toString().padStart(2, "0");
  const fechaArchivo = `${now.getFullYear()}_${pad(now.getMonth() + 1)}_${pad(now.getDate())}_${pad(now.getHours())}_${pad(now.getMinutes())}`;
  const fechaLegible = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const titulo = (titleEl.textContent || "").trim() || DEFAULT_TITLE;
  return {
    titulo: titulo,
    fechaLegible: fechaLegible,
    filename: `CuentasClaras_${fechaArchivo}.pdf`
  };
}

function generarPDFBlob(datos, meta) {
  const reporteWrapper = document.createElement("div");
  reporteWrapper.innerHTML = construirReportePDFHTML(datos, meta.fechaLegible);

  const opt = {
    margin: [12, 12, 12, 12],
    filename: meta.filename,
    image: { type: "png", quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
    jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
    pagebreak: { mode: ["avoid-all", "css", "legacy"] }
  };

  return html2pdf().set(opt).from(reporteWrapper).outputPdf("blob");
}

function descargarBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function construirTextoWhatsApp(datos, meta) {
  const { movimientos, deudasNetas, nombreOriginalMap, totalGastado } = datos;
  const lineas = [
    `*${meta.titulo}*`,
    `Fecha: ${meta.fechaLegible}`,
    `Total gastado: *${formatearMoneda(totalGastado)}*`
  ];

  if (movimientos.length > 0) {
    lineas.push("", "*Detalle de gastos:*");
    movimientos.forEach(mov => {
      const pagador = nombreOriginalMap[mov.pagador] || mov.pagador;
      const concepto = mov.concepto ? ` (${mov.concepto})` : "";
      const participantes = mov.integrantes
        .map(p => nombreOriginalMap[p] || p)
        .join(", ");
      lineas.push(`- ${pagador}${concepto}: ${formatearMoneda(mov.monto)} [${participantes}]`);
    });
  }

  lineas.push("", "*Resumen de deudas:*");
  if (deudasNetas.length === 0) {
    lineas.push("- No hay deudas pendientes.");
  } else {
    deudasNetas.forEach(d => {
      const deudor = nombreOriginalMap[d.deudor] || d.deudor;
      const acreedor = nombreOriginalMap[d.acreedor] || d.acreedor;
      lineas.push(`- ${deudor} le debe *${formatearMoneda(d.monto)}* a ${acreedor}`);
    });
  }

  return lineas.join("\n");
}

function puedeCompartirArchivoPDF() {
  if (typeof navigator.share !== "function" || typeof navigator.canShare !== "function") {
    return false;
  }
  try {
    const prueba = new File(["pdf"], "prueba.pdf", { type: "application/pdf" });
    return navigator.canShare({ files: [prueba] });
  } catch {
    return false;
  }
}

function mostrarFeedbackCompartir(htmlMensaje) {
  const feedback = document.getElementById("shareFeedback");
  if (!feedback) return;
  feedback.innerHTML = `
    <div class="d-flex justify-content-between align-items-start gap-2">
      <div>${htmlMensaje}</div>
      <button type="button" class="btn-close btn-sm" aria-label="Cerrar aviso"></button>
    </div>
  `;
  feedback.classList.remove("d-none");
  const btnCerrar = feedback.querySelector(".btn-close");
  if (btnCerrar) {
    btnCerrar.addEventListener("click", () => feedback.classList.add("d-none"), { once: true });
  }
}

function ocultarFeedbackCompartir() {
  const feedback = document.getElementById("shareFeedback");
  if (feedback) feedback.classList.add("d-none");
}

document.getElementById("btnDescargarPDF").addEventListener("click", async function () {
  const btn = this;
  const textoOriginal = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Generando PDF...";
  ocultarFeedbackCompartir();

  try {
    const meta = obtenerMetadatosExportacion();
    const datos = calcularDeudas();
    const blob = await generarPDFBlob(datos, meta);
    descargarBlob(blob, meta.filename);
  } finally {
    btn.disabled = false;
    btn.textContent = textoOriginal;
  }
});

document.getElementById("btnCompartirWhatsApp").addEventListener("click", async function () {
  const btn = this;
  const spanTexto = btn.querySelector("span");
  const textoOriginal = spanTexto ? spanTexto.textContent : btn.textContent;
  const setLabel = txt => {
    if (spanTexto) spanTexto.textContent = txt;
    else btn.textContent = txt;
  };

  btn.disabled = true;
  setLabel("Preparando...");
  ocultarFeedbackCompartir();

  const meta = obtenerMetadatosExportacion();
  const datos = calcularDeudas();
  const textoWhatsApp = construirTextoWhatsApp(datos, meta);
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(textoWhatsApp)}`;
  const soportaArchivoNativo = puedeCompartirArchivoPDF();

  if (!soportaArchivoNativo) {
    // Abrir WhatsApp inmediatamente en la acción del usuario para evitar bloqueo de popups
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    try {
      const blob = await generarPDFBlob(datos, meta);
      descargarBlob(blob, meta.filename);
      mostrarFeedbackCompartir(
        `Este navegador no permite adjuntar el PDF directamente en WhatsApp. Se abrió WhatsApp con el resumen y se descargó <strong>${escapeHtml(meta.filename)}</strong> por si deseas adjuntarlo.`
      );
    } finally {
      btn.disabled = false;
      setLabel(textoOriginal);
    }
    return;
  }

  let blob = null;
  try {
    blob = await generarPDFBlob(datos, meta);
    const archivoPDF = new File([blob], meta.filename, { type: "application/pdf" });
    await navigator.share({
      title: meta.titulo,
      text: textoWhatsApp,
      files: [archivoPDF]
    });
  } catch (err) {
    if (err && err.name === "AbortError") {
      return;
    }
    if (blob) {
      descargarBlob(blob, meta.filename);
    }
    mostrarFeedbackCompartir(
      `No se pudo abrir el menú nativo para adjuntar el PDF. ${blob ? "Se descargó el archivo y puedes" : "Puedes"} enviar el resumen por texto: <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" class="alert-link">Abrir WhatsApp</a>.`
    );
  } finally {
    btn.disabled = false;
    setLabel(textoOriginal);
  }
});

// Inicialización
document.querySelectorAll(".fila-datos").forEach(configurarFila);
actualizarListadosNombres();
calcularDeudas();

document.getElementById("filasContainer").addEventListener("change", function (e) {
  if (e.target.type === "checkbox") {
    calcularDeudas();
  }
});
