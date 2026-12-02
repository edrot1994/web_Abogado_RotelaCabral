(() => {
  const data = window.DATA;
  if (!data) return;

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  // Año actual en el footer
  const yearEl = $("#y");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Menú móvil
  const burger = $(".burger");
  const nav = $("#menu");
  if (burger && nav) {
    burger.addEventListener("click", () => {
      const expanded = burger.getAttribute("aria-expanded") === "true";
      burger.setAttribute("aria-expanded", String(!expanded));
      nav.classList.toggle("open", !expanded);
    });

    $$("a", nav).forEach((link) => {
      link.addEventListener("click", () => {
        burger.setAttribute("aria-expanded", "false");
        nav.classList.remove("open");
      });
    });
  }

  // Áreas de práctica + filtros + detalle
  const chipsContainer = $("#areas .chips");
  const areaGrid = $("#area-grid");
  const areaDetail = $("#area-detail");
  let activeFilter = "todas";
  let selectedAreaId = null;

  const renderAreaDetail = (area) => {
    if (!areaDetail) return;
    if (!area) {
      areaDetail.hidden = true;
      areaDetail.innerHTML = "";
      return;
    }

    areaDetail.hidden = false;
    areaDetail.innerHTML = `
      <h3>${area.name}</h3>
      <div>
        <h4>Situaciones habituales</h4>
        <ul>${area.cases.map((item) => `<li>${item}</li>`).join("")}</ul>
      </div>
      <div>
        <h4>Cómo lo abordamos</h4>
        <ul>${area.how.map((item) => `<li>${item}</li>`).join("")}</ul>
      </div>
      <div>
        <h4>Documentación útil</h4>
        <ul>${area.docs.map((item) => `<li>${item}</li>`).join("")}</ul>
      </div>
    `;
    areaDetail.focus();
  };

  const renderAreas = () => {
    if (!areaGrid) return;
    const filtered =
      activeFilter === "todas"
        ? data.areas
        : data.areas.filter((a) => Array.isArray(a.tags) && a.tags.includes(activeFilter));

    if (selectedAreaId && !filtered.some((a) => a.id === selectedAreaId)) {
      selectedAreaId = null;
      renderAreaDetail(null);
    }

    areaGrid.innerHTML = filtered
      .map((area) => {
        const isSelected = area.id === selectedAreaId;
        return `
          <button type="button" class="area" data-id="${area.id}" aria-expanded="${String(isSelected)}">
            <b>${area.name}</b>
            <span>${area.short}</span>
            <i>${isSelected ? "Ocultar detalle ↑" : "Ver detalle ↓"}</i>
          </button>
        `;
      })
      .join("");

    $$(".area", areaGrid).forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        selectedAreaId = selectedAreaId === id ? null : id;
        renderAreas();
        const current = data.areas.find((a) => a.id === selectedAreaId) || null;
        renderAreaDetail(current);
      });
    });
  };

  if (chipsContainer) {
    const filters = [
      { key: "todas", label: "Todas" },
      { key: "personas", label: "Personas" },
      { key: "empresas", label: "Empresas" }
    ];

    chipsContainer.innerHTML = filters
      .map(
        (f) =>
          `<button type="button" class="chip" data-filter="${f.key}" aria-pressed="${String(
            f.key === activeFilter
          )}">${f.label}</button>`
      )
      .join("");

    $$(".chip", chipsContainer).forEach((chip) => {
      chip.addEventListener("click", () => {
        activeFilter = chip.getAttribute("data-filter") || "todas";
        $$(".chip", chipsContainer).forEach((c) => {
          c.setAttribute("aria-pressed", String(c === chip));
        });
        renderAreas();
      });
    });
  }

  renderAreas();

  // Orientador rápido en 4 pasos
  const triageContainer = $("#triage");
  if (triageContainer && data.triage) {
    const state = {
      step: 0,
      areaName: "",
      urgencia: "",
      modalidad: "",
      resumen: ""
    };

    const buildSummaryText = () =>
      [
        `Área: ${state.areaName || "No especificada"}`,
        `Urgencia: ${state.urgencia || "No especificada"}`,
        `Modalidad: ${state.modalidad || "No especificada"}`,
        `Resumen: ${state.resumen.trim() || "Sin detalle adicional"}`
      ].join("\n");

    const canAdvance = () => {
      if (state.step === 0) return Boolean(state.areaName);
      if (state.step === 1) return Boolean(state.urgencia);
      if (state.step === 2) return Boolean(state.modalidad);
      return true;
    };

    const renderTriage = () => {
      const progress = ((state.step + 1) / 4) * 100;
      let bodyHtml = "";

      if (state.step === 0) {
        bodyHtml = `
          <fieldset>
            <legend>1. ¿De qué tema se trata?</legend>
            ${data.areas
              .map(
                (a) => `
              <label class="opt">
                <input type="radio" name="t-area" value="${a.name}" ${
                  state.areaName === a.name ? "checked" : ""
                }>
                ${a.name}
              </label>
            `
              )
              .join("")}
          </fieldset>
        `;
      } else if (state.step === 1) {
        bodyHtml = `
          <fieldset>
            <legend>2. ¿Cuál es la urgencia o el plazo?</legend>
            ${data.triage.urgencias
              .map(
                (u) => `
              <label class="opt">
                <input type="radio" name="t-urg" value="${u}" ${
                  state.urgencia === u ? "checked" : ""
                }>
                ${u}
              </label>
            `
              )
              .join("")}
          </fieldset>
        `;
      } else if (state.step === 2) {
        bodyHtml = `
          <fieldset>
            <legend>3. ¿Cómo preferís la consulta?</legend>
            ${data.triage.modalidades
              .map(
                (m) => `
              <label class="opt">
                <input type="radio" name="t-mod" value="${m}" ${
                  state.modalidad === m ? "checked" : ""
                }>
                ${m}
              </label>
            `
              )
              .join("")}
          </fieldset>
        `;
      } else {
        bodyHtml = `
          <p class="q">4. Contanos brevemente qué pasó y revisá tu resumen</p>
          <div class="field">
            <label for="t-desc">Breve descripción (opcional)</label>
            <textarea id="t-desc" rows="3" placeholder="Ej: Recibí una intimación o necesito revisar un contrato...">${state.resumen}</textarea>
          </div>
          <pre class="res" id="t-preview">${buildSummaryText()}</pre>
          <div class="row">
            <button type="button" class="btn btn-ghost btn-sm" id="t-copy">Copiar resumen</button>
            <button type="button" class="btn btn-sm" id="t-send">Pasar al formulario de contacto</button>
          </div>
          <p class="okmsg" id="t-feedback" role="status"></p>
        `;
      }

      triageContainer.innerHTML = `
        <div class="bar"><div style="width:${progress}%"></div></div>
        ${bodyHtml}
        <div class="row">
          <button type="button" class="btn btn-ghost btn-sm" id="t-prev" ${
            state.step === 0 ? "disabled" : ""
          }>Anterior</button>
          ${
            state.step < 3
              ? `<button type="button" class="btn btn-sm" id="t-next" ${
                  canAdvance() ? "" : "disabled"
                }>Siguiente</button>`
              : `<button type="button" class="btn btn-ghost btn-sm" id="t-reset">Reiniciar</button>`
          }
        </div>
      `;

      const nextBtn = $("#t-next", triageContainer);
      const syncNextState = () => {
        if (nextBtn) nextBtn.disabled = !canAdvance();
      };

      $$('input[name="t-area"]', triageContainer).forEach((input) => {
        input.addEventListener("change", () => {
          state.areaName = input.value;
          syncNextState();
        });
      });

      $$('input[name="t-urg"]', triageContainer).forEach((input) => {
        input.addEventListener("change", () => {
          state.urgencia = input.value;
          syncNextState();
        });
      });

      $$('input[name="t-mod"]', triageContainer).forEach((input) => {
        input.addEventListener("change", () => {
          state.modalidad = input.value;
          syncNextState();
        });
      });

      const descInput = $("#t-desc", triageContainer);
      const previewEl = $("#t-preview", triageContainer);
      if (descInput && previewEl) {
        descInput.addEventListener("input", () => {
          state.resumen = descInput.value;
          previewEl.textContent = buildSummaryText();
        });
      }

      const prevBtn = $("#t-prev", triageContainer);
      if (prevBtn) {
        prevBtn.addEventListener("click", () => {
          if (state.step > 0) {
            state.step -= 1;
            renderTriage();
          }
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener("click", () => {
          if (canAdvance() && state.step < 3) {
            state.step += 1;
            renderTriage();
          }
        });
      }

      const resetBtn = $("#t-reset", triageContainer);
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          state.step = 0;
          state.areaName = "";
          state.urgencia = "";
          state.modalidad = "";
          state.resumen = "";
          renderTriage();
        });
      }

      const copyBtn = $("#t-copy", triageContainer);
      const feedbackEl = $("#t-feedback", triageContainer);
      if (copyBtn && feedbackEl) {
        copyBtn.addEventListener("click", async () => {
          const text = buildSummaryText();
          try {
            await navigator.clipboard.writeText(text);
            feedbackEl.textContent = "Resumen copiado al portapapeles.";
          } catch {
            feedbackEl.textContent = "No se pudo copiar automáticamente; podés seleccionar el texto de arriba.";
          }
        });
      }

      const sendBtn = $("#t-send", triageContainer);
      if (sendBtn) {
        sendBtn.addEventListener("click", () => {
          const msgField = $("#mensaje");
          if (msgField) {
            msgField.value = buildSummaryText();
            msgField.dispatchEvent(new Event("input"));
          }
          const contactSection = $("#contacto");
          if (contactSection) contactSection.scrollIntoView({ behavior: "smooth" });
        });
      }
    };

    renderTriage();
  }

  // Equipo
  const teamContainer = $("#team");
  if (teamContainer && Array.isArray(data.team)) {
    teamContainer.innerHTML = data.team
      .map(
        (member) => `
        <article class="card person">
          <div class="ph" aria-hidden="true">${member.ini}</div>
          <div>
            <h3>${member.name}</h3>
            <p class="role">${member.role} · ${member.focus}</p>
            <p>${member.bio}</p>
          </div>
        </article>
      `
      )
      .join("");
  }

  // Preguntas frecuentes (acordeón)
  const faqContainer = $("#faq-list");
  if (faqContainer && Array.isArray(data.faqs)) {
    faqContainer.innerHTML = data.faqs
      .map(
        (item, idx) => `
        <h3>
          <button type="button" aria-expanded="false" aria-controls="faq-panel-${idx}" id="faq-btn-${idx}">
            ${item.q}
          </button>
        </h3>
        <div class="p" id="faq-panel-${idx}" role="region" aria-labelledby="faq-btn-${idx}">
          <div><p>${item.a}</p></div>
        </div>
      `
      )
      .join("");

    $$("button", faqContainer).forEach((btn) => {
      btn.addEventListener("click", () => {
        const isOpen = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!isOpen));
        const panelId = btn.getAttribute("aria-controls");
        const panel = panelId ? document.getElementById(panelId) : null;
        if (panel) panel.classList.toggle("open", !isOpen);
      });
    });
  }

  // Validación del formulario de contacto
  const form = $("#form");
  if (form) {
    const nombreInput = $("#nombre");
    const emailInput = $("#email");
    const telInput = $("#tel");
    const mensajeInput = $("#mensaje");
    const okCheckbox = $("#ok");
    const formOk = $("#form-ok");

    const setFieldState = (input, errorId, message) => {
      const field = input ? input.closest(".field") : null;
      const errEl = document.getElementById(errorId);
      if (errEl) errEl.textContent = message || "";
      if (field) {
        field.classList.toggle("invalid", Boolean(message));
        if (input && input.type !== "checkbox") {
          field.classList.toggle("valid", !message && Boolean(input.value.trim()));
        }
      }
      return !message;
    };

    const validateNombre = () => {
      const val = nombreInput ? nombreInput.value.trim() : "";
      if (!val) return setFieldState(nombreInput, "e-nombre", "Ingresá tu nombre y apellido.");
      if (val.length < 2) return setFieldState(nombreInput, "e-nombre", "El nombre es demasiado corto.");
      return setFieldState(nombreInput, "e-nombre", "");
    };

    const validateEmail = () => {
      const val = emailInput ? emailInput.value.trim() : "";
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!val) return setFieldState(emailInput, "e-email", "Ingresá tu correo electrónico.");
      if (!emailRegex.test(val)) return setFieldState(emailInput, "e-email", "Ingresá un correo válido.");
      return setFieldState(emailInput, "e-email", "");
    };

    const validateTel = () => {
      const val = telInput ? telInput.value.trim() : "";
      if (!val) return setFieldState(telInput, "e-tel", "");
      const cleaned = val.replace(/[\s()-+]/g, "");
      if (!/^\d{6,15}$/.test(cleaned)) {
        return setFieldState(telInput, "e-tel", "Revisá el formato del teléfono.");
      }
      return setFieldState(telInput, "e-tel", "");
    };

    const validateMensaje = () => {
      const val = mensajeInput ? mensajeInput.value.trim() : "";
      if (!val) return setFieldState(mensajeInput, "e-mensaje", "Contanos brevemente tu consulta.");
      if (val.length < 10) return setFieldState(mensajeInput, "e-mensaje", "Escribí un poco más de detalle (mínimo 10 caracteres).");
      return setFieldState(mensajeInput, "e-mensaje", "");
    };

    const validateOk = () => {
      if (!okCheckbox || !okCheckbox.checked) {
        return setFieldState(okCheckbox, "e-ok", "Tenés que aceptar este punto para continuar.");
      }
      return setFieldState(okCheckbox, "e-ok", "");
    };

    nombreInput?.addEventListener("input", validateNombre);
    emailInput?.addEventListener("input", validateEmail);
    telInput?.addEventListener("input", validateTel);
    mensajeInput?.addEventListener("input", validateMensaje);
    okCheckbox?.addEventListener("change", validateOk);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (formOk) formOk.textContent = "";

      const valid =
        validateNombre() &
        validateEmail() &
        validateTel() &
        validateMensaje() &
        validateOk();

      if (valid) {
        if (formOk) {
          formOk.textContent = "Consulta registrada correctamente. Nos pondremos en contacto a la brevedad.";
        }
        form.reset();
        $$(".field", form).forEach((f) => f.classList.remove("valid", "invalid"));
      }
    });
  }
})();