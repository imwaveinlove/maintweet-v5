/* 폰 버전 (백코폰 · 슬라이드폰) — 배경/색/빈칸 무늬는 maintweet-v4와 같이 쓰고, 글자·사진·스티커는 버전마다 따로 저장
   두 폰 모두: 왼쪽 갤러리(페어 그림) + 가운데 폰 + 오른쪽 메신저 대화 (내 말 / 상대 말 추가·삭제·순서·말한 사람 바꾸기) */
(() => {
  "use strict";
  const body = document.body;
  const KIND = body.dataset.phone;
  const STORE = "maintweet-v4-" + KIND, MAIN_STORE = "maintweet-v4";
  const W = 960, MAX_CHAT = 14;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const state = (() => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } })();
  const save = (quiet) => { try { localStorage.setItem(STORE, JSON.stringify(state)); return true; } catch { if (!quiet) toast("저장 공간이 부족해요 ☁︎"); return false; } };
  const toastEl = $("#toast");
  let tt;
  function toast(m) { toastEl.textContent = m; toastEl.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove("show"), 2000); }
  const isEditing = () => body.classList.contains("editing");
  const uid = () => Math.random().toString(36).slice(2, 10);
  const plainPaste = (el) => el.addEventListener("paste", (e) => { e.preventDefault(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain")); });
  const bindText = (el, obj, f) => {
    el.textContent = obj[f] ?? "";
    el.setAttribute("contenteditable", isEditing() ? "true" : "false");
    plainPaste(el);
    el.addEventListener("input", () => { obj[f] = el.innerText; save(); });
  };
  const moveItem = (arr, item, dir) => {
    const i = arr.indexOf(item), j = i + dir;
    if (i < 0 || j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  };

  /* ---------- 색 · 빈칸 무늬 (모든 버전이 같은 저장값을 함께 써요) ---------- */
  const { IMAGE_TONE, GRADIENTS, applyColors } = MT;
  const readMain = () => { try { return JSON.parse(localStorage.getItem(MAIN_STORE)) || {}; } catch { return {}; } };
  const writeMain = (patch) => { try { localStorage.setItem(MAIN_STORE, JSON.stringify({ ...readMain(), ...patch })); } catch {} };
  let colors = MT.savedColors();
  let pattern = MT.savedPattern();
  let bgShape = MT.savedShape();
  MT.setShape(bgShape);
  const applyPattern = () => { body.dataset.pattern = pattern; };
  applyColors(colors);
  applyPattern();

  const colorWin = $("#colorWin"), swatchBox = $("#swatches"), pickA = $("#pickA"), pickB = $("#pickB");
  const cwDesc = $("#cwDesc"), cwCustom = $("#cwCustom");
  let draft = null, patternBefore = null, shapeBefore = null;
  const renderSwatches = () => {
    swatchBox.innerHTML = "";
    if (draft.mode !== "gradient") return;
    GRADIENTS.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch";
      btn.innerHTML = `<i style="background:linear-gradient(90deg,${p.a},${p.b})"></i><span>${p.name}</span>`;
      if (draft.a === p.a && draft.b === p.b) btn.classList.add("active");
      btn.addEventListener("click", () => { draft = { mode: "gradient", name: p.name, a: p.a, b: p.b }; syncColorUI(); });
      swatchBox.appendChild(btn);
    });
  };
  const syncColorUI = () => {
    $$(".tab", colorWin).forEach((t) => t.classList.toggle("active", t.dataset.tab === draft.mode));
    const isImage = draft.mode === "image";
    cwDesc.textContent = isImage
      ? "하늘색과 흰 무늬가 번지는 기본 톤이에요."
      : "두 가지 색으로 그라데이션을 만들어요. 아래에서 고르거나 직접 지정하세요.";
    cwCustom.hidden = isImage;
    pickA.value = draft.a;
    pickB.value = draft.b;
    renderSwatches();
    applyColors(draft);
  };
  $$(".tab", colorWin).forEach((t) => t.addEventListener("click", () => {
    if (t.dataset.tab === draft.mode) return;
    draft = t.dataset.tab === "image" ? { ...IMAGE_TONE } : { mode: "gradient", ...GRADIENTS[0] };
    syncColorUI();
  }));
  pickA.addEventListener("input", () => { draft = { ...draft, mode: "gradient", name: "custom", a: pickA.value }; syncColorUI(); });
  pickB.addEventListener("input", () => { draft = { ...draft, mode: "gradient", name: "custom", b: pickB.value }; syncColorUI(); });
  $$('input[name="pattern"]', colorWin).forEach((r) => r.addEventListener("change", () => { pattern = r.value; applyPattern(); }));
  $$('input[name="bgshape"]', colorWin).forEach((r) => r.addEventListener("change", () => { bgShape = r.value; MT.setShape(bgShape); applyColors(draft); }));
  const openColor = () => {
    patternBefore = pattern;
    shapeBefore = bgShape;
    $$('input[name="bgshape"]', colorWin).forEach((r) => { r.checked = r.value === bgShape; });
    $$('input[name="pattern"]', colorWin).forEach((r) => { r.checked = r.value === pattern; });
    draft = { ...colors };
    colorWin.hidden = false;
    syncColorUI();
  };
  const closeColor = (ok) => {
    if (ok) { colors = draft; writeMain({ colors, pattern, bgShape }); }
    else { pattern = patternBefore; applyPattern(); bgShape = shapeBefore; MT.setShape(bgShape); }
    applyColors(colors);
    colorWin.hidden = true;
  };
  $("#cwOk").addEventListener("click", () => closeColor(true));
  $("#cwCancel").addEventListener("click", () => closeColor(false));
  $("[data-close]", colorWin).addEventListener("click", () => closeColor(false));
  $("#colorBtn").addEventListener("click", openColor);

  state.text ||= {};
  state.imgs ||= {};
  state.views ||= {};

  /* ---------- 고정 글자 ---------- */
  $$("[data-key]").forEach((el) => {
    const k = el.dataset.key;
    if (k in state.text) el.innerText = state.text[k];
    el.addEventListener("input", () => { state.text[k] = el.innerText; save(); });
    plainPaste(el);
  });
  const setEditing = (on) => {
    body.classList.toggle("editing", on);
    $$("[data-key], [data-f], .who-name, .who-say").forEach((el) => el.setAttribute("contenteditable", on ? "true" : "false"));
  };

  /* ---------- 사진 칸: 넣기 + 휠/드래그/핀치 확대·이동 ---------- */
  // 사진은 긴 쪽 1200px로 줄여 dataURL로 저장, 위치는 {s, x, y} (x, y는 칸 크기 대비 비율)
  const imgInput = $("#imgInput");
  let pickTarget = null;
  function shrinkImage(file, done) {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, 1200 / Math.max(im.width, im.height));
      const c = document.createElement("canvas");
      c.width = Math.round(im.width * k);
      c.height = Math.round(im.height * k);
      const g = c.getContext("2d");
      g.fillStyle = "#fff"; // 투명 배경 그림이 JPG로 바뀌면서 검게 되지 않게 흰 바탕
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      done(c.toDataURL("image/jpeg", 0.9));
    };
    im.onerror = () => { URL.revokeObjectURL(url); toast("이 사진은 열 수 없어요 ☁︎"); };
    im.src = url;
  }
  function makeZoomFrame(frame, key) {
    const img = $("img", frame);
    const MAX = 8;
    let t = state.views[key] || { s: 1, x: 0, y: 0 };
    const clamp = () => {
      t.s = Math.min(MAX, Math.max(1, t.s));
      const m = (t.s - 1) / 2;
      t.x = Math.min(m, Math.max(-m, t.x));
      t.y = Math.min(m, Math.max(-m, t.y));
    };
    const apply = () => { img.style.transform = `translate(${t.x * frame.offsetWidth}px, ${t.y * frame.offsetHeight}px) scale(${t.s})`; };
    const commit = () => { state.views[key] = { ...t }; save(); };
    const zoomAt = (cx, cy, f) => {
      const r = frame.getBoundingClientRect();
      const px = (cx - r.left) / r.width - 0.5, py = (cy - r.top) / r.height - 0.5;
      const s2 = Math.min(MAX, Math.max(1, t.s * f));
      t.x = px - (px - t.x) * (s2 / t.s);
      t.y = py - (py - t.y) * (s2 / t.s);
      t.s = s2;
      clamp(); apply();
    };
    const hasImg = () => frame.classList.contains("has-img");
    const active = () => isEditing() && hasImg();
    const show = (src) => {
      if (src) { img.src = src; frame.classList.add("has-img"); }
      else { img.removeAttribute("src"); frame.classList.remove("has-img"); }
      apply();
    };
    const reset = () => { t = { s: 1, x: 0, y: 0 }; apply(); commit(); };
    const pick = () => { if (!isEditing()) return; pickTarget = { key, show, reset }; imgInput.click(); };

    frame.addEventListener("wheel", (e) => {
      if (!active()) return;
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
      commit();
    }, { passive: false });

    const pts = new Map();
    let moved = false;
    frame.addEventListener("pointerdown", (e) => {
      if (!active() || e.target.closest("button")) return;
      e.preventDefault();
      frame.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      frame.classList.add("dragging");
    });
    frame.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId)) return;
      moved = true;
      const r = frame.getBoundingClientRect();
      if (pts.size === 1) {
        const p = pts.get(e.pointerId);
        t.x += (e.clientX - p.x) / r.width;
        t.y += (e.clientY - p.y) / r.height;
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        clamp(); apply();
      } else if (pts.size === 2) {
        const [a0, b0] = [...pts.values()];
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const [a1, b1] = [...pts.values()];
        const d0 = Math.hypot(a0.x - b0.x, a0.y - b0.y) || 1, d1 = Math.hypot(a1.x - b1.x, a1.y - b1.y) || 1;
        const m0 = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 }, m1 = { x: (a1.x + b1.x) / 2, y: (a1.y + b1.y) / 2 };
        t.x += (m1.x - m0.x) / r.width;
        t.y += (m1.y - m0.y) / r.height;
        zoomAt(m1.x, m1.y, d1 / d0);
      }
    });
    const end = (e) => {
      if (!pts.delete(e.pointerId)) return;
      if (!pts.size) { frame.classList.remove("dragging"); if (moved) commit(); moved = false; }
    };
    frame.addEventListener("pointerup", end);
    frame.addEventListener("pointercancel", end);
    frame.addEventListener("dblclick", (e) => { if (active() && !e.target.closest("button")) reset(); });
    frame.addEventListener("click", (e) => { if (!hasImg() && !e.target.closest("button")) pick(); });
    const pk = $(".zf-pick", frame); if (pk) pk.addEventListener("click", pick);
    $(".zf-reset", frame).addEventListener("click", reset);
    new ResizeObserver(apply).observe(frame);
    show(state.imgs[key]);
    return { pick };
  }
  imgInput.addEventListener("change", () => {
    const f = imgInput.files && imgInput.files[0];
    imgInput.value = "";
    if (!f || !pickTarget) return;
    const tg = pickTarget;
    shrinkImage(f, (src) => {
      state.imgs[tg.key] = src;
      tg.show(src);
      tg.reset();
      toast("휠·드래그(모바일은 두 손가락)로 확대·이동할 수 있어요");
    });
  });

  $$(".zf[data-img]").forEach((f) => makeZoomFrame(f, f.dataset.img));

  /* ---------- 슬라이드폰: 키패드 ---------- */
  if (KIND === "slide") {
    const KEYS = [["1", "ㄱ"], ["2", "ㄴ", "ABC"], ["3", "ㅏㅓ", "DEF"], ["4", "ㄹ", "GHI"], ["5", "ㅁ", "JKL"], ["6", "ㅗㅜ", "MNO"],
      ["7", "ㅅ", "PQRS"], ["8", "ㅇ", "TUV"], ["9", "ㅣ", "WXYZ"], ["*", "획추가"], ["0", "ㅡ"], ["#", "쌍자음"]];
    $("#keypad").innerHTML = KEYS.map(([n, k, e]) => `<span class="kp"><b>${n}</b><small><span>${k}</span>${e ? `<span>${e}</span>` : ""}</small></span>`).join("");
  }

  /* ---------- 메신저 대화 (두 폰 공통) ---------- */
  {
    const msg = (who, t) => ({ id: uid(), who, t });
    state.names ||= { me: "★나★", you: "☆너☆", say: "님의 말 :" };
    state.chat ||= [
      msg("you", "안녕! 처음 왔는데 소개 좀 해줘 ㅎㅎ"),
      msg("me", "안녕하세요 ○○예요 ☆ 편하게 불러주세요!"),
      msg("you", "주로 무슨 얘기 해?"),
      msg("me", "일상 · 잡담 · 덕질 이야기 많이 해요 ♡"),
      msg("you", "멘션이랑 인용 해도 돼?"),
      msg("me", "언제나 환영이에요!! (≧▽≦)"),
      msg("you", "무언팔은 괜찮아?"),
      msg("me", "인사 한마디만 남겨주세요 ㅎㅎ"),
      msg("you", "혹시 싫어하는 건?"),
      msg("me", "알티 강요랑 스포일러는 부탁해요 ㅠㅠ"),
    ];
    const log = $("#chatLog"), tpl = $("#chatTpl");
    const render = () => {
      log.innerHTML = "";
      state.chat.forEach((m, i) => {
        const d = tpl.content.firstElementChild.cloneNode(true);
        d.classList.add(m.who);
        const nm = $(".who-name", d), sy = $(".who-say", d);
        nm.dataset.who = m.who;
        sy.dataset.who = "say";
        [nm, sy].forEach((el) => {
          el.textContent = state.names[el.dataset.who];
          el.setAttribute("contenteditable", isEditing() ? "true" : "false");
          plainPaste(el);
        });
        bindText($('[data-f="t"]', d), m, "t");
        $('[data-act="prev"]', d).disabled = i === 0;
        $('[data-act="next"]', d).disabled = i === state.chat.length - 1;
        $$(".row-ctrl button", d).forEach((b) => b.addEventListener("click", () => {
          const act = b.dataset.act;
          if (act === "del") state.chat.splice(state.chat.indexOf(m), 1);
          else if (act === "swap") m.who = m.who === "me" ? "you" : "me";
          else moveItem(state.chat, m, act === "prev" ? -1 : 1);
          save(); render();
        }));
        log.appendChild(d);
      });
      $("#addMeBtn").disabled = $("#addYouBtn").disabled = state.chat.length >= MAX_CHAT;
    };
    // 이름은 한 곳에서 고치면 같은 사람의 모든 줄에 같이 바뀌어요
    log.addEventListener("input", (e) => {
      const el = e.target.closest("[data-who]");
      if (!el) return;
      const w = el.dataset.who;
      state.names[w] = el.innerText;
      $$(`[data-who="${w}"]`, log).forEach((o) => { if (o !== el) o.textContent = state.names[w]; });
      save();
    });
    const add = (who) => {
      if (state.chat.length >= MAX_CHAT) return toast(`대화는 최대 ${MAX_CHAT}줄까지예요`);
      state.chat.push(msg(who, who === "me" ? "내 말을 적어주세요" : "상대 말을 적어주세요"));
      save(); render();
    };
    $("#addMeBtn").addEventListener("click", () => add("me"));
    $("#addYouBtn").addEventListener("click", () => add("you"));
    render();
  }


  /* ---------- 갤러리: 페어 그림 칸 (두 폰 공통, 최대 4칸) ----------
     칸마다 그림은 state.imgs["g_" + id], 확대·이동은 state.views["g_" + id] */
  {
    const MAX_GAL = 4;
    const item = (cap) => ({ id: uid(), cap });
    state.gallery ||= [item("♡ 나"), item("♡ 너")];
    const list = $("#galList"), tpl = $("#galTpl"), addBtn = $("#galAddBtn");
    const dropImg = (key) => { Reflect.deleteProperty(state.imgs, key); Reflect.deleteProperty(state.views, key); };
    const render = () => {
      list.innerHTML = "";
      list.dataset.n = state.gallery.length;
      state.gallery.forEach((g, i) => {
        const el = tpl.content.firstElementChild.cloneNode(true);
        const frame = $(".zf", el);
        frame.dataset.img = "g_" + g.id;
        makeZoomFrame(frame, "g_" + g.id);
        bindText($("[data-f]", el), g, "cap");
        $('[data-act="prev"]', el).disabled = i === 0;
        $('[data-act="next"]', el).disabled = i === state.gallery.length - 1;
        $('[data-act="del"]', el).disabled = state.gallery.length <= 1;
        $$(".row-ctrl button", el).forEach((b) => b.addEventListener("click", () => {
          if (b.dataset.act === "del") {
            state.gallery.splice(state.gallery.indexOf(g), 1);
            dropImg("g_" + g.id);
          } else moveItem(state.gallery, g, b.dataset.act === "prev" ? -1 : 1);
          save(); render();
        }));
        list.appendChild(el);
      });
      addBtn.disabled = state.gallery.length >= MAX_GAL;
    };
    addBtn.addEventListener("click", () => {
      if (state.gallery.length >= MAX_GAL) return toast(`갤러리는 최대 ${MAX_GAL}칸까지예요`);
      state.gallery.push(item("♡ 그림 설명"));
      save(); render();
    });
    render();
  }

  /* ---------- 캔버스를 화면에 맞게 축소 (높이는 내용 따라 최소 720) ---------- */
  const stage = $("#capture"), wrap = $("#phWrap");
  function fit() {
    const H = stage.offsetHeight;
    const availH = window.innerHeight - $(".top-bar").offsetHeight - 12;
    const s = Math.min(1, (window.innerWidth - 12) / W, Math.max(0.25, availH / H));
    stage.style.transform = s < 1 ? `scale(${s})` : "";
    stage.style.marginLeft = s < 1 ? `${Math.max(0, (window.innerWidth - W * s) / 2)}px` : "";
    wrap.style.height = H * s + "px";
  }
  window.addEventListener("resize", fit);
  new ResizeObserver(fit).observe(stage);


  /* ---------- 스티커: 사진을 캔버스 어디든 붙여서 꾸미기 ----------
     저장값 {id, src, x, y, w, r} — x, y는 캔버스(960 기준) 안의 가운데 좌표, w는 너비(px), r은 회전(도)
     끌어서 이동 · 휠(Shift+휠은 회전) / 두 손가락으로 확대·회전 · 모서리 ◢로 크기·회전 · ✕로 삭제 */
  const MAX_ST = 20, ST_MIN = 24, ST_MAX = 900;
  state.stickers ||= [];
  const stLayer = document.createElement("div");
  stLayer.className = "stickers";
  stage.appendChild(stLayer);
  const stInput = $("#stickerInput");
  let selSt = null;
  const stageScale = () => stage.getBoundingClientRect().width / W || 1;
  const toStage = (cx, cy) => { const r = stage.getBoundingClientRect(), k = stageScale(); return { x: (cx - r.left) / k, y: (cy - r.top) / k }; };
  const clampSt = (d) => {
    d.w = Math.min(ST_MAX, Math.max(ST_MIN, d.w));
    d.x = Math.min(W, Math.max(0, d.x));
    d.y = Math.min(stage.offsetHeight, Math.max(0, d.y));
    d.r = ((d.r % 360) + 540) % 360 - 180;
  };
  const placeSt = (el, d) => {
    el.style.left = d.x + "px";
    el.style.top = d.y + "px";
    el.style.width = d.w + "px";
    el.style.transform = `translate(-50%, -50%) rotate(${d.r}deg)`;
  };
  const selectSt = (el) => {
    if (selSt && selSt !== el) selSt.classList.remove("sel");
    selSt = el;
    if (el) el.classList.add("sel");
  };
  const bringFront = (el, d) => {
    const i = state.stickers.indexOf(d);
    if (i > -1 && i < state.stickers.length - 1) { state.stickers.splice(i, 1); state.stickers.push(d); stLayer.appendChild(el); }
  };
  const removeSt = (el, d) => {
    state.stickers.splice(state.stickers.indexOf(d), 1);
    el.remove();
    if (selSt === el) selSt = null;
    save();
    syncStBtn();
  };
  const syncStBtn = () => { $("#stickerBtn").disabled = state.stickers.length >= MAX_ST; };

  function makeSticker(d) {
    const el = document.createElement("div");
    el.className = "st";
    el.tabIndex = 0;
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", "스티커 (방향키 이동 · +/- 크기 · [ ] 회전 · Delete 삭제)");
    el.innerHTML = '<img alt="" /><span class="st-ui"><button class="st-del" type="button" title="스티커 삭제">✕</button><span class="st-handle" title="끌어서 크기·회전">◢</span></span>';
    $("img", el).src = d.src;
    placeSt(el, d);

    const pts = new Map();
    let mode = null, start = null, moved = false;
    const begin = () => {
      const p = [...pts.values()];
      if (mode === "handle") {
        const c = el.getBoundingClientRect();
        const cx = c.left + c.width / 2, cy = c.top + c.height / 2;
        start = { cx, cy, d0: Math.hypot(p[0].x - cx, p[0].y - cy) || 1, a0: Math.atan2(p[0].y - cy, p[0].x - cx), w: d.w, r: d.r };
      } else if (p.length >= 2) {
        mode = "pinch";
        start = { d0: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1, a0: Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x), m0: { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 }, w: d.w, r: d.r, x: d.x, y: d.y };
      } else {
        mode = "move";
        start = { px: p[0].x, py: p[0].y, x: d.x, y: d.y };
      }
    };
    const down = (e, asHandle) => {
      if (e.button > 0) return;
      e.preventDefault();
      e.stopPropagation();
      selectSt(el);
      bringFront(el, d);
      el.focus({ preventScroll: true });
      el.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (asHandle) mode = "handle";
      else if (mode === "handle") return;
      begin();
      el.classList.add("dragging");
    };
    el.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".st-del")) return;
      down(e, !!e.target.closest(".st-handle"));
    });
    el.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const p = [...pts.values()], k = stageScale();
      moved = true;
      if (mode === "handle") {
        d.w = start.w * (Math.hypot(p[0].x - start.cx, p[0].y - start.cy) / start.d0);
        d.r = start.r + ((Math.atan2(p[0].y - start.cy, p[0].x - start.cx) - start.a0) * 180) / Math.PI;
      } else if (mode === "pinch" && p.length >= 2) {
        const m = { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 };
        d.w = start.w * (Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) / start.d0);
        d.r = start.r + ((Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x) - start.a0) * 180) / Math.PI;
        d.x = start.x + (m.x - start.m0.x) / k;
        d.y = start.y + (m.y - start.m0.y) / k;
      } else if (mode === "move") {
        d.x = start.x + (p[0].x - start.px) / k;
        d.y = start.y + (p[0].y - start.py) / k;
      }
      clampSt(d);
      placeSt(el, d);
    });
    const up = (e) => {
      if (!pts.delete(e.pointerId)) return;
      if (pts.size) { if (mode === "pinch") mode = null; begin(); return; }
      el.classList.remove("dragging");
      mode = null;
      if (moved) save();
      moved = false;
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", (e) => {
      e.preventDefault();
      selectSt(el);
      if (e.shiftKey) d.r += (e.deltaY || e.deltaX) > 0 ? 5 : -5;
      else d.w *= Math.exp(-e.deltaY * 0.0015);
      clampSt(d); placeSt(el, d); save();
    }, { passive: false });
    el.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 20 : 4;
      const acts = {
        ArrowLeft: () => { d.x -= step; }, ArrowRight: () => { d.x += step; },
        ArrowUp: () => { d.y -= step; }, ArrowDown: () => { d.y += step; },
        "+": () => { d.w *= 1.08; }, "=": () => { d.w *= 1.08; }, "-": () => { d.w /= 1.08; },
        "[": () => { d.r -= 5; }, "]": () => { d.r += 5; },
      };
      if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); removeSt(el, d); return; }
      if (e.key === "Escape") { selectSt(null); el.blur(); return; }
      if (!acts[e.key]) return;
      e.preventDefault();
      acts[e.key]();
      clampSt(d); placeSt(el, d); save();
    });
    el.addEventListener("focus", () => selectSt(el));
    $(".st-del", el).addEventListener("click", (e) => { e.stopPropagation(); removeSt(el, d); });
    stLayer.appendChild(el);
    return el;
  }
  // 투명 배경을 살리려고 PNG/WebP로, 긴 쪽 640px로 줄여서 저장 (JPG 사진은 JPG 그대로)
  function shrinkSticker(file) {
    return new Promise((res) => {
      const url = URL.createObjectURL(file);
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 640 / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(im.width * k));
        c.height = Math.max(1, Math.round(im.height * k));
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        let src;
        if (file.type === "image/jpeg") src = c.toDataURL("image/jpeg", 0.9);
        else { src = c.toDataURL("image/webp", 0.92); if (!src.startsWith("data:image/webp")) src = c.toDataURL("image/png"); }
        res({ src, ratio: c.height / c.width });
      };
      im.onerror = () => { URL.revokeObjectURL(url); res(null); };
      im.src = url;
    });
  }
  $("#stickerBtn").addEventListener("click", () => {
    if (state.stickers.length >= MAX_ST) return toast(`스티커는 최대 ${MAX_ST}개까지예요`);
    stInput.click();
  });
  stInput.addEventListener("change", async () => {
    const files = [...(stInput.files || [])];
    stInput.value = "";
    let added = 0, el = null;
    for (const f of files) {
      if (state.stickers.length >= MAX_ST) { toast(`스티커는 최대 ${MAX_ST}개까지예요`); break; }
      const r = await shrinkSticker(f);
      if (!r) { toast("이 사진은 열 수 없어요 ☁︎"); continue; }
      const n = state.stickers.length;
      const d = { id: uid(), src: r.src, x: W / 2 + (n % 5) * 24 - 48, y: stage.offsetHeight / 2 + (n % 5) * 24 - 48, w: r.ratio > 1 ? 150 / r.ratio : 150, r: 0 };
      clampSt(d);
      state.stickers.push(d);
      if (!save(true)) { state.stickers.pop(); toast("저장 공간이 부족해서 스티커를 더 넣을 수 없어요. 다른 스티커를 지워 주세요"); break; }
      el = makeSticker(d);
      added++;
    }
    if (el) { selectSt(el); toast("끌어서 이동 · 휠이나 두 손가락으로 확대 · 모서리 ◢로 크기·회전"); }
    syncStBtn();
  });
  // 스티커 밖을 누르면 선택 해제
  document.addEventListener("pointerdown", (e) => { if (selSt && !e.target.closest(".st")) selectSt(null); });
  state.stickers.forEach(makeSticker);
  syncStBtn();

  delete state.editing;
  setEditing(true);
  save();
  document.fonts.ready.then(fit);

  /* ---------- PNG 저장 ---------- */
  const exportWin = $("#exportWin"), exportImg = $("#exportImg"), exportDl = $("#exportDl");
  exportWin.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => { exportWin.hidden = true; }));
  $("#pngBtn").addEventListener("click", async () => {
    const wasEditing = body.classList.contains("editing");
    document.activeElement?.blur();
    selectSt(null);
    if (wasEditing) body.classList.remove("editing");
    stage.classList.add("exporting");
    toast("PNG 만드는 중 . . .");
    try {
      await document.fonts.ready;
      const opts = {
        pixelRatio: 2,
        width: W,
        height: stage.offsetHeight,
        style: { margin: "0", transform: "none" },
        filter: (n) => !(n.tagName === "IMG" && !n.getAttribute("src")) && n.tagName !== "INPUT" && !(n.classList && (n.classList.contains("zf-tools") || n.classList.contains("item-ctrl") || n.classList.contains("st-ui"))),
      };
      await htmlToImage.toPng(stage, opts).catch(() => {});
      const url = await htmlToImage.toPng(stage, opts);
      exportImg.src = url;
      exportDl.href = url;
      exportWin.hidden = false;
      toast("PNG 완성 ✦");
    } catch (err) {
      console.error(err);
      toast("PNG 저장에 실패했어요 ☁︎");
    } finally {
      stage.classList.remove("exporting");
      if (wasEditing) body.classList.add("editing");
    }
  });
  document.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; exportWin.hidden = true; if (!colorWin.hidden) closeColor(false); });
})();
