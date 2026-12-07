(function () {
  "use strict";
  var D = window.TAKT;
  var $ = function (id) { return document.getElementById(id); };
  var S = { type: D.types[0], sub: D.types[0].subs[0], kw: [], mode: "base", pro: false, lastArea: null };
  var LS_KEY = "takt_pro_key";

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(t) { var el = $("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.remove("on"); }, 2200); }
  function track(ev) { try { fetch("/api/prompt-hit?e=" + encodeURIComponent(ev), { method: "POST", keepalive: true }).catch(function () {}); } catch (e) {} }
  /* Выбор из вариантов карточками и плашками вместо системных списков. Значение хранится в data-value. */
  function opt(box, items, fn, sel) {
    box.dataset.value = String(sel || 0);
    box.innerHTML = items.map(function (x, i) {
      var on = i === (sel || 0);
      return "<button type=\"button\" role=\"radio\" aria-checked=\"" + on + "\" data-i=\"" + i + "\" class=\"opt" + (on ? " on" : "") + "\">" + (fn ? fn(x) : esc(x)) + "</button>";
    }).join("");
  }
  function val(id) { return +$(id).dataset.value || 0; }
  function bindOpts(id, cb) {
    $(id).addEventListener("click", function (e) {
      var b = e.target.closest(".opt"); if (!b) return;
      this.dataset.value = b.dataset.i;
      Array.prototype.forEach.call(this.querySelectorAll(".opt"), function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-checked", on); });
      if (cb) cb(+b.dataset.i);
    });
  }

  /* ---------- форма ---------- */
  function renderTypes() {
    $("task-types").innerHTML = D.types.map(function (t) {
      return "<button type=\"button\" role=\"radio\" data-type=\"" + t.id + "\" class=\"type" + (t === S.type ? " on" : "") + "\" aria-checked=\"" + (t === S.type) + "\"><span>" + t.icon + "</span>" + esc(t.name) + "</button>";
    }).join("");
  }
  function targetsFor(t) { return t.id === "image" ? D.imageTargets : t.id === "video" ? D.videoTargets : D.chatTargets; }
  function onType() {
    renderTypes();
    opt($("subtask"), S.type.subs, function (s) { return esc(s.name); });
    S.sub = S.type.subs[0];
    var tg = targetsFor(S.type);
    opt($("target"), tg, function (x) { return esc(x.name); });
    $("target-label").textContent = S.type.meta ? "Где будешь генерировать" : "Для какого ИИ";
    renderBlocks();
  }
  function curTarget() { return targetsFor(S.type)[val("target")] || targetsFor(S.type)[0]; }

  $("task-types").addEventListener("click", function (e) {
    var b = e.target.closest("[data-type]"); if (!b) return;
    S.type = D.types.filter(function (t) { return t.id === b.dataset.type; })[0];
    onType();
  });
  bindOpts("subtask", function (i) { S.sub = S.type.subs[i]; });
  bindOpts("target", renderBlocks);
  bindOpts("tone"); bindOpts("length");

  /* ключевые слова */
  function renderKw() {
    var box = $("kw-box"), inp = $("kw-input");
    Array.prototype.slice.call(box.querySelectorAll(".tag")).forEach(function (n) { n.remove(); });
    S.kw.forEach(function (k, i) {
      var s = document.createElement("span"); s.className = "tag"; s.innerHTML = esc(k) + " <button type=\"button\" aria-label=\"Удалить\" data-i=\"" + i + "\">×</button>";
      box.insertBefore(s, inp);
    });
  }
  function addKw(v) {
    v.split(",").map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (x) {
      if (S.kw.length < 12 && S.kw.indexOf(x) < 0) S.kw.push(x.slice(0, 40));
    });
    renderKw();
  }
  $("kw-input").addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addKw(this.value); this.value = ""; }
    else if (e.key === "Backspace" && !this.value && S.kw.length) { S.kw.pop(); renderKw(); }
  });
  $("kw-input").addEventListener("blur", function () { if (this.value.trim()) { addKw(this.value); this.value = ""; } });
  $("kw-box").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-i]"); if (b) { S.kw.splice(+b.dataset.i, 1); renderKw(); } else $("kw-input").focus();
  });

  /* режим */
  document.querySelector(".mode").addEventListener("click", function (e) {
    var b = e.target.closest("[data-mode]"); if (!b) return;
    if (b.dataset.mode === "pro" && !S.pro) { openGate("mode"); return; }
    setMode(b.dataset.mode);
  });
  function setMode(m) {
    S.mode = m;
    Array.prototype.forEach.call(document.querySelectorAll(".mode button"), function (x) { x.classList.toggle("on", x.dataset.mode === m); });
  }

  /* ---------- сборка промта ---------- */
  function form() {
    var kwLeft = $("kw-input").value.trim(); if (kwLeft) { addKw(kwLeft); $("kw-input").value = ""; }
    return {
      niche: $("niche").value.trim(),
      topic: $("topic").value.trim(),
      audience: $("audience").value.trim(),
      tone: D.tones[val("tone")],
      length: D.lengths[val("length")],
      ask: $("opt-ask").checked, variants: $("opt-variants").checked, check: $("opt-check").checked
    };
  }

  function build(f) {
    var sub = S.sub, t = curTarget(), pro = S.mode === "pro", L = [], hints = [];
    var topic = f.topic || f.niche;
    var task = sub.task.replace("{topic}", topic);
    var ctx = [];
    if (f.niche) ctx.push("Ниша: " + f.niche + ".");
    if (f.audience) ctx.push("Аудитория: " + f.audience + ".");
    if (S.kw.length) ctx.push("Ключевые слова: " + S.kw.join(", ") + ".");

    if (S.type.meta) {
      var isVideo = S.type.id === "video";
      L.push("# Роль", "Ты промпт-инженер для " + t.name.replace("Любой ", "").replace("любой ", "") + " и арт-директор" + (isVideo ? " с опытом в видеопродакшене" : "") + ". Ты знаешь, какие формулировки этот генератор понимает лучше всего.", "");
      L.push("# Задача", task, "");
      if (ctx.length || f.tone) { L.push("# Контекст"); ctx.forEach(function (c) { L.push(c); }); L.push("Тон и настроение: " + f.tone.toLowerCase().replace(/, на «.+»/, "") + ".", ""); }
      L.push("# Требования к каждому промту");
      L.push("- Пиши промты на английском, а под каждым дай короткий перевод на русский.");
      if (isVideo) {
        L.push("- Структура: кто или что в кадре → действие и как оно меняется → окружение → движение камеры (pan, dolly in, orbit, handheld) → свет → стиль и темп.");
        L.push("- Одно главное действие на клип 5–10 секунд. Опиши, что видно в начале и в конце клипа.");
        L.push("- Если герой повторяется в нескольких сценах, описывай его одними и теми же словами в каждом промте.");
      } else {
        L.push("- Структура: главный объект → действие или поза → окружение → стиль или техника → свет → композиция и ракурс → цветовая гамма.");
        L.push("- Вместо общих слов вроде «красиво» используй конкретные визуальные детали (например, warm golden hour light, shallow depth of field).");
        L.push("- Не добавляй текст на изображение, если я этого не просил.");
      }
      if (t.id === "midjourney") L.push("- Пиши описание через запятые, от главного к деталям. Параметры Midjourney (--ar, --style raw и т. п.) ставь в самом конце промта.");
      else if (t.id === "sd") L.push("- Пиши ключевыми фразами через запятую по убыванию важности. Под каждым промтом дай отдельный negative prompt.");
      else if (t.id !== "any-img" && t.id !== "any-video") L.push("- Пиши связным описанием в 2–4 предложения: " + t.name + " хорошо понимает обычный язык.");
      if (S.kw.length) L.push("- Отрази в изображении смысл ключевых слов, а не вставляй их буквально.");
      L.push("");
      var n = /серию|сцен/.test(sub.visual) ? "по одному промту на каждое изображение или сцену" : (f.variants ? "3 промта в разных стилях" : "5 промтов: от самого простого к самому смелому");
      L.push("# Формат ответа", "Дай " + n + ". Каждый промт в отдельном блоке кода, под ним перевод и одна строка: что поменять, если результат не понравится.", "");
      hints.push("Генераторы картинок и видео лучше понимают английский, поэтому промт просит чат-ИИ сразу писать на английском. Вставь этот мастер-промт в ChatGPT, Claude или Grok, а готовые промты из ответа неси в " + t.name + ".");
      if (t.id === "midjourney") hints.push("Параметры Midjourney есть справа в группе «Midjourney». Нажми, и они добавятся в задание.");
    } else {
      L.push("# Роль", "Ты " + sub.role + "." + (f.niche ? " У тебя большой опыт в нише «" + f.niche + "»." : ""), "");
      L.push("# Задача", task, "");
      if (ctx.length) { L.push("# Контекст"); ctx.forEach(function (c) { L.push(c); }); L.push(""); }
      L.push("# Требования");
      sub.reqs.forEach(function (r) { L.push("- " + r); });
      if (S.kw.length && S.type.id === "text") L.push("- Используй ключевые слова естественно, не списком и не подряд.");
      L.push("- Тон: " + f.tone.toLowerCase() + ".");
      L.push("- Объём: " + { "Коротко": "коротко, только самое важное", "Средне": "средний, без лишнего", "Подробно": "подробно, с примерами" }[f.length] + ".");
      L.push("- Пиши на русском языке, живым языком, без штампов и воды.");
      if (f.variants) L.push("- Дай 3 разных варианта и коротко объясни, чем они отличаются.");
      L.push("");
      L.push("# Формат ответа", sub.format, "");
      hints.push("Роль задаёт уровень и точку зрения. «Ты копирайтер» и «ты аналитик» дадут на один и тот же вопрос разные ответы.");
      hints.push("Контекст и ограничения убирают общие ответы: чем точнее ниша и аудитория, тем меньше воды.");
    }

    if (pro) {
      L.push("# Порядок работы");
      L.push("1. Перескажи задачу своими словами в 2 предложениях и составь план из 3–5 шагов.");
      L.push("2. Выполни задачу по плану. Опирайся на лучшие практики ниши" + (f.niche ? " «" + f.niche + "»" : "") + " и избегай типичных ошибок новичков.");
      L.push("3. Критически оцени результат: найди 3 слабых места.");
      L.push("4. Дай финальную улучшенную версию.");
      L.push("");
      L.push("# Пример (необязательно)", "Ориентир по качеству: [вставь пример, который тебе нравится, или удали этот блок]", "");
      hints.push("ПРО режим заставляет ИИ сначала спланировать, а потом покритиковать себя. Ответ дольше, но заметно точнее.");
    }
    if (f.ask) { L.push("# Перед ответом", "Если для хорошего результата не хватает данных, сначала задай мне до 3 уточняющих вопросов и дождись ответа.", ""); hints.push("Уточняющие вопросы экономят попытки: ИИ спрашивает то, что ты забыл указать."); }
    if (f.check) { L.push("# Самопроверка", "Перед отправкой проверь: задача выполнена полностью, формат соблюдён, нет выдуманных фактов, нет повторов и воды.", ""); }
    if (sub.tip) hints.push(sub.tip);
    return { text: L.join("\n").trim(), hints: hints };
  }

  /* ---------- лента ---------- */
  function scrollFeed() { var f = $("feed"); f.scrollTop = f.scrollHeight; }
  function autosize(a) { a.style.height = "auto"; a.style.height = Math.min(a.scrollHeight + 2, 560) + "px"; }

  function pushUser(text) {
    var d = document.createElement("div"); d.className = "msg user";
    d.innerHTML = "<div class=\"bubble\">" + esc(text) + "</div>";
    $("feed").appendChild(d);
  }
  function pushResult(text, hints, title) {
    var d = document.createElement("div"); d.className = "msg bot";
    var chat = D.chatTargets.filter(function (x) { return x.open; });
    d.innerHTML =
      "<img src=\"/prompt/emblem.png\" alt=\"\" class=\"ava\"><div class=\"bubble result\">" +
      "<div class=\"res-head\"><b>" + esc(title || "Мастер-промт готов") + "</b><span class=\"muted small\">можно редактировать</span></div>" +
      "<textarea class=\"prompt\" spellcheck=\"false\"></textarea>" +
      "<div class=\"actions\"><button type=\"button\" class=\"cta sm\" data-act=\"copy\">Скопировать</button>" +
      chat.map(function (c) { return "<button type=\"button\" class=\"btn2 sm\" data-act=\"open\" data-url=\"" + c.open + "\" data-name=\"" + c.name + "\">Открыть в " + c.name + "</button>"; }).join("") +
      "</div>" +
      (hints && hints.length ? "<details class=\"hints\" open><summary>Почему промт собран так</summary><ul>" + hints.map(function (h) { return "<li>" + esc(h) + "</li>"; }).join("") + "</ul></details>" : "") +
      (S.mode === "base" ? "<p class=\"upsell small\">Нужно точнее? Включи режим <a href=\"#\" data-act=\"pro\">ПРО</a>: план, самокритика и улучшенная версия.</p>" : "") +
      "</div>";
    var a = d.querySelector("textarea"); a.value = text;
    a.addEventListener("input", function () { autosize(a); });
    a.addEventListener("focus", function () { S.lastArea = a; });
    S.lastArea = a;
    $("feed").appendChild(d);
    autosize(a); scrollFeed();
  }

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    var t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select();
    try { document.execCommand("copy"); } catch (e) {} t.remove(); return Promise.resolve();
  }

  $("feed").addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var box = b.closest(".result"), a = box && box.querySelector("textarea");
    if (b.dataset.act === "copy") { copy(a.value).then(function () { toast("Промт скопирован"); }); track("copy"); }
    else if (b.dataset.act === "open") {
      copy(a.value);
      var url = b.dataset.url + encodeURIComponent(a.value);
      window.open(url.length > 7500 ? b.dataset.url.replace(/\?q=$|new\?q=$/, "") : url, "_blank", "noopener");
      toast("Промт скопирован. Если поле в " + b.dataset.name + " пустое, вставь его вручную.");
      track("open_" + b.dataset.name.toLowerCase());
    } else if (b.dataset.act === "pro") { e.preventDefault(); if (S.pro) { setMode("pro"); toast("ПРО включён, собери промт ещё раз"); } else openGate("upsell"); }
  });

  $("btn-gen").addEventListener("click", function () {
    var f = form();
    if (!f.topic && !f.niche) { $("topic").focus(); $("topic").classList.add("err"); toast("Напиши тему или нишу"); return; }
    $("topic").classList.remove("err");
    var r = build(f);
    pushUser(S.type.icon + " " + S.sub.name + " · " + (f.niche || "без ниши") + (f.topic ? " · " + f.topic.slice(0, 80) : "") + (S.mode === "pro" ? " · ПРО" : ""));
    pushResult(r.text, r.hints);
    track("gen_" + S.sub.id + (S.mode === "pro" ? "_pro" : ""));
    if (window.matchMedia("(max-width: 900px)").matches) $("feed").scrollIntoView({ behavior: "smooth" });
  });
  $("topic").addEventListener("input", function () { this.classList.remove("err"); });

  /* ---------- блоки ---------- */
  function renderBlocks() {
    var q = ($("block-search").value || "").toLowerCase(), t = curTarget();
    $("block-groups").innerHTML = D.blocks.filter(function (g) { return !g.only || g.only === t.id; }).map(function (g, gi) {
      var items = g.items.filter(function (it) { return !q || (it.t + " " + it.v).toLowerCase().indexOf(q) >= 0; });
      if (!items.length) return "";
      return "<div class=\"bgroup\"><h3>" + esc(g.group) + "</h3>" + (g.hint ? "<p class=\"muted small\">" + esc(g.hint) + "</p>" : "") +
        items.map(function (it) {
          return "<button type=\"button\" class=\"block\" data-v=\"" + esc(it.v) + "\"" + (it.raw ? " data-raw=\"1\"" : "") + " title=\"" + esc(it.v) + "\"><b>" + esc(it.t) + "</b><span>" + esc(it.d || it.v) + "</span></button>";
        }).join("") + "</div>";
    }).join("");
  }
  $("block-search").addEventListener("input", renderBlocks);
  $("block-groups").addEventListener("click", function (e) {
    var b = e.target.closest(".block"); if (!b) return;
    var v = b.dataset.v, a = S.lastArea && document.body.contains(S.lastArea) ? S.lastArea : null;
    if (!a) { copy(v).then(function () { toast("Блок скопирован. Собери промт, и блоки будут вставляться прямо в него."); }); return; }
    if (b.dataset.raw) {
      var line = "В конец каждого промта добавь параметр: ";
      var lines = a.value.split("\n"), idx = -1;
      lines.forEach(function (l, i) { if (l.indexOf(line) >= 0) idx = i; });
      if (idx >= 0) { if (lines[idx].indexOf(v) < 0) lines[idx] += " " + v; a.value = lines.join("\n"); }
      else if (/\n\n# Формат ответа/.test(a.value)) a.value = a.value.replace(/\n\n# Формат ответа/, "\n- " + line + v + "\n\n# Формат ответа");
      else a.value += "\n- " + line + v;
    } else {
      var pos = typeof a.selectionStart === "number" && document.activeElement === a ? a.selectionStart : a.value.length;
      var before = a.value.slice(0, pos), after = a.value.slice(pos);
      var ins = (before && !/\n\n$/.test(before) ? (/\n$/.test(before) ? "\n" : "\n\n") : "") + v + (after && !/^\n/.test(after) ? "\n" : "");
      a.value = before + ins + after;
    }
    autosize(a); a.classList.add("flash"); setTimeout(function () { a.classList.remove("flash"); }, 500);
    toast("Добавлено: " + b.querySelector("b").textContent);
    track("block");
    closeBlocks();
  });
  function closeBlocks() { $("blocks").classList.remove("open"); }
  $("btn-blocks-mobile").addEventListener("click", function () { $("blocks").classList.add("open"); });
  $("btn-blocks-close").addEventListener("click", closeBlocks);

  /* ---------- ПРО сценарии ---------- */
  function renderScenarios() {
    $("scenarios").innerHTML = D.scenarios.map(function (s) {
      return "<button type=\"button\" class=\"sc" + (S.pro ? "" : " locked") + "\" data-sc=\"" + s.id + "\"><span>" + s.icon + "</span>" + esc(s.name) + (S.pro ? "" : " <i>🔒</i>") + "</button>";
    }).join("");
    $("sc-note").textContent = S.pro ? "подставят твою нишу, тему и ключевые слова из формы" : "открываются после подписки на канал";
    $("pro-lock").hidden = S.pro;
  }
  $("scenarios").addEventListener("click", function (e) {
    var b = e.target.closest("[data-sc]"); if (!b) return;
    if (!S.pro) { openGate("scenario"); return; }
    var s = D.scenarios.filter(function (x) { return x.id === b.dataset.sc; })[0], f = form();
    var fill = { niche: f.niche || "[твоя ниша]", topic: f.topic || "[опиши продукт или задачу]", keywords: S.kw.join(", ") || "[ключевые слова]", audience: f.audience || "[кто твоя аудитория]", tone: f.tone.toLowerCase() };
    var text = s.body.replace(/\{(\w+)\}/g, function (_, k) { return fill[k]; });
    pushUser(s.icon + " Сценарий: " + s.name);
    pushResult(text, ["Сценарий работает по этапам: после каждого этапа отвечай ИИ «дальше» или поправляй его. Так результат получается точнее, чем одним огромным запросом.", "Поля в квадратных скобках замени своими данными перед отправкой."], s.name);
    track("sc_" + s.id);
  });

  /* ---------- доступ ПРО ---------- */
  function openGate(src) { $("gate").hidden = false; track("gate_" + src); }
  $("gate-close").addEventListener("click", function () { $("gate").hidden = true; });
  $("gate").addEventListener("click", function (e) { if (e.target === this) this.hidden = true; });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { $("gate").hidden = true; closeBlocks(); } });
  document.addEventListener("click", function (e) { var a = e.target.closest("a[data-ev]"); if (a) track(a.dataset.ev); });

  function unlock(on) { S.pro = on; renderScenarios(); if (!on && S.mode === "pro") setMode("base"); }
  function checkKey(k, fromUrl) {
    return fetch("/api/prompt-access?k=" + encodeURIComponent(k), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : { ok: false, net: r.status >= 500 }; })
      .catch(function () { return { ok: false, net: true }; })
      .then(function (j) {
        if (j.ok) { localStorage.setItem(LS_KEY, k); unlock(true); if (fromUrl) { toast("ПРО открыт. Спасибо за подписку!"); track("unlock"); } }
        else if (j.net && !fromUrl) unlock(true); /* сервер недоступен: не наказываем подписчика */
        else { localStorage.removeItem(LS_KEY); unlock(false); if (fromUrl) { toast(j.reason === "unsub" ? "Не вижу подписки на канал. Подпишись и запроси ссылку у бота заново." : "Ссылка недействительна. Запроси новую у бота."); openGate("badkey"); } }
      });
  }

  /* ---------- старт ---------- */
  opt($("tone"), D.tones); opt($("length"), D.lengths, null, 1);
  /* подсказки ниш: чипы под полем, фильтруются по вводу */
  function renderNiche() {
    var q = $("niche").value.trim().toLowerCase();
    var list = D.niches.filter(function (n) { return !q || (n.toLowerCase().indexOf(q) >= 0 && n.toLowerCase() !== q); }).slice(0, q ? 6 : 8);
    $("niche-sugg").innerHTML = list.map(function (n) { return "<button type=\"button\" class=\"sg\">" + esc(n) + "</button>"; }).join("");
  }
  $("niche").addEventListener("input", renderNiche);
  $("niche-sugg").addEventListener("click", function (e) { var b = e.target.closest(".sg"); if (!b) return; e.preventDefault(); $("niche").value = b.textContent; renderNiche(); });
  renderNiche();
  onType(); renderScenarios();
  var params = new URLSearchParams(location.search), k = params.get("k");
  if (k) { history.replaceState(null, "", location.pathname); checkKey(k, true); }
  else if (localStorage.getItem(LS_KEY)) { unlock(true); checkKey(localStorage.getItem(LS_KEY), false); }
  track("view");
})();
