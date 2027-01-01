// FICAT: cola automática de fotos de recetas en Higgsfield (GPT Image 2.6 Sunburst, modo UNLIMITED, gratis).
// Se pega en la consola de Chrome (o con javascript_tool) en la pestaña:
//   https://higgsfield.ai/ai/image?model=gpt-image-2-6-sunburst
// ANTES: prender el interruptor "Unlimited" (al final de la fila de ajustes, flecha ">"); se apaga al recargar.
// Lee la lista de fotos de cola-restante.json (repo ficat-privacidad, vía jsDelivr) y guarda en qué foto va
// en localStorage, así que si se recarga la página basta volver a pegarlo y sigue donde iba.
// Reglas de Angel: SOLO el botón "UNLIMITED" (nunca gastar créditos), nunca tocar botones de pago.
// cola-dos.js (30 dic): dos pestañas a la vez. Antes de pegarlo, define window.__fcCfg:
//   GPT:  {tag:'gpt', modelo:/GPT Image 2\.6 Sunburst/, huevo:false}
//   NB3:  {tag:'nb3', modelo:/Nano Banana 3/, huevo:true}   (con las 3 fotos guía de huevo puestas)
// huevo:true hace solo las recetas con huevo o claras; huevo:false solo las demás. Cada pestaña guarda su avance aparte.
(() => {
  const C = window.__fcCfg; if (!C) { console.log('falta __fcCfg'); return; }
  const COLA = 'https://cdn.jsdelivr.net/gh/angel-programacion/ficat-privacidad@bfff1cb/cola/cola-restante.json';
  const KI = 'ficatCola_i_' + C.tag, KL = 'ficatCola_log_' + C.tag;
  const esHuevo = q => /huevo|clara/.test(q.id) || /Lleva exactamente:[^.]*\b(huevo|clara)/i.test(q.p);
  const EXTRA = ' Sin vasos, tazas ni bebidas que no estén en la receta.' + (C.huevo ? ' El huevo debe verse exactamente como en las imágenes de referencia adjuntas. De las referencias copia solo el huevo, no el plato, el mantel ni el fondo.' : '');
  const texto = q => { let t = q.p; if (C.huevo) { const a = t.indexOf('Si se ve huevo:'), b = t.indexOf('Si lleva pan de caja'); if (a > 0 && b > a) t = t.slice(0, a) + t.slice(b); } return t + EXTRA; };
  const sl = ms => new Promise(r => setTimeout(r, ms));
  // 30 dic: la única prueba fiable de que una foto arrancó es la respuesta del servidor a POST /fnf/jobs/v2/<modelo>:
  // 200 = arrancó; 429 = rechazada (demasiadas a la vez), se espera y se reintenta la MISMA (no duplica).
  if (!window.__fcJobs) { window.__fcJobs = []; const of = window.fetch; window.fetch = async function (u, o) { const r = await of.apply(this, arguments); try { const url = String((u && u.url) || u); const m = (o && o.method) || (u && u.method) || 'GET'; if (m === 'POST' && /\/fnf\/jobs\/v2\//.test(url)) window.__fcJobs.push(r.status); } catch (e) {} return r; }; }
  const P = window.__fc = window.__fc || { parar: false };
  P.max = P.max || 2;
  P.log = JSON.parse(localStorage.getItem(KL) || '[]');
  const ed = () => document.querySelector('[data-lexical-editor="true"]');
  const setP = t => { const L = ed().__lexicalEditor; L.setEditorState(L.parseEditorState(JSON.stringify({ root: { children: [{ children: [{ detail: 0, format: 0, mode: 'normal', style: '', text: t, type: 'text', version: 1 }], direction: null, format: '', indent: 0, type: 'paragraph', version: 1 }], direction: null, format: '', indent: 0, type: 'root', version: 1 } }))); };
  const boton = () => [...document.querySelectorAll('button')].find(b => { const t = b.innerText.trim(); return t === 'UNLIMITED' || (/^UNLIMITED\n/.test(t) && /\n0$/.test(t)); });
  const enGPT = () => C.modelo.test(document.body.innerText);
  const nProc = () => (document.body.innerText.match(/Processing|Generating|In queue|Queued/g) || []).length;
  // Vigilante de avisos: cierra promociones con X / Close / Not now / Escape; nunca botones de pago.
  const MALO = /upgrade|buy|subscribe|purchase|pay|checkout|get unlimited|claim|start|try|confirm|continue|plan/i;
  if (!window.__fcAvisos) window.__fcAvisos = setInterval(() => {
    for (const d of document.querySelectorAll('[role=dialog],[role=alertdialog]')) {
      const bs = [...d.querySelectorAll('button')];
      const x = bs.find(b => !MALO.test(b.innerText) && /close|×|✕|not now|skip|dismiss|no thanks/i.test((b.getAttribute('aria-label') || '') + ' ' + b.innerText));
      if (x) x.click(); else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      (window.__fcCerrados = window.__fcCerrados || []).push([Date.now(), (d.innerText || '').slice(0, 60)]);
    }
  }, 5000);
  const esperaListo = async () => { // hasta 10 min a que haya prompt + botón UNLIMITED + modelo GPT
    for (let k = 0; k < 200; k++) { if (ed() && boton() && enGPT()) return true; await sl(3000); }
    return false;
  };
  window.__fcCorrer = async () => {
    if (P.vivo) { console.log('[FICAT cola] ya está corriendo; no se arranca otra copia'); return; }  // dos copias a la vez se saltan fotos
    P.vivo = true;
    P.parar = false;
    P.i = +localStorage.getItem(KI) || +C.desde || 0;
    if (!P.Q) P.Q = await fetch(COLA).then(r => r.json());          // [{id, p}]
    P.estado = 'corriendo';
    while (P.i < P.Q.length && !P.parar) {
      if (esHuevo(P.Q[P.i]) !== !!C.huevo || (C.saltar || []).includes(P.i)) { P.i++; localStorage.setItem(KI, P.i); continue; }
      const t0 = Date.now(); while (nProc() >= P.max && Date.now() - t0 < 600000) await sl(5000);   // máx. P.max fotos a la vez (2 desde 30 dic); hasta 10 min, luego ignora una ficha atorada
      if (P.parar) break;
      const base = nProc();
      if (!await esperaListo()) { P.estado = 'ALTO: no está en el modelo con botón UNLIMITED en 0 (foto ' + P.i + ')'; break; }
      // Se manda UNA sola vez (30 dic: reintentar duplicaba fotos). Arrancó = aparece una ficha más con el texto de este platillo.
      const cab = P.Q[P.i].p.slice(0, 60), nCab = () => document.body.innerText.split(cab).length - 1;
      const antes = nCab();
      setP(texto(P.Q[P.i])); await sl(1500);
      const antes2 = nCab();   // el cuadro del prompt también lo contiene
      let hecho = false, rech = 0;
      for (let intento = 0; intento < 40 && !hecho && !P.parar; intento++) {
        if (!await esperaListo()) break;
        const n0 = window.__fcJobs.length;
        boton().click();
        const t1 = Date.now(); while (window.__fcJobs.length === n0 && Date.now() - t1 < 60000) await sl(1000);
        const st = window.__fcJobs[window.__fcJobs.length - 1];
        if (window.__fcJobs.length > n0 && st >= 200 && st < 300) hecho = true;
        else { rech++; await sl(20000); }   // 429 o sin respuesta: esperar y volver a intentar la misma
      }
      if (!hecho) { P.estado = 'ALTO: no arrancó la foto ' + P.i + ' (' + P.Q[P.i].id + ')'; break; }
      P.log.push([P.i, P.Q[P.i].id, Date.now(), rech]); P.i++;
      localStorage.setItem(KI, P.i); localStorage.setItem(KL, JSON.stringify(P.log.slice(-2000)));
      await sl(4000);
    }
    P.vivo = false;
    if (P.i >= P.Q.length) P.estado = 'terminado';
    console.log('[FICAT cola]', P.estado, 'van', P.i, 'de', P.Q.length);
  };
  window.__fcCorrer();
})();
// Estado: JSON.stringify({i: __fc.i, n: __fc.Q.length, estado: __fc.estado, ult: __fc.log.slice(-3)})
// Pausar: __fc.parar = true      Seguir: __fcCorrer()
