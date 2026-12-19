/* 폰 버전 (백코폰 · 슬라이드폰) — 배경/색/빈칸 무늬는 다른 버전과 같이 쓰고, 글자·사진은 버전마다 따로 저장
   백코폰: 왼쪽 폰 + 오른쪽 자기소개 문답 (추가·삭제·순서)
   슬라이드폰: 왼쪽 폰 + 오른쪽 메신저 대화 (내 말 / 상대 말 추가·삭제·순서·말한 사람 바꾸기) */
(() => {
  "use strict";
  const body = document.body;
  const KIND = body.dataset.phone;
  const STORE = "maintweet-v4-" + KIND, MAIN_STORE = "maintweet-v4";
  const W = 960, MAX_QA = 10, MAX_CHAT = 14;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const state = (() => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } })();
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { toast("저장 공간이 부족해요 ☁︎"); } };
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
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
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

  /* ---------- 백코폰: 자기소개 문답 ---------- */
  if (KIND === "backco") {
    const qa = (q, a) => ({ id: uid(), q, a });
    state.qa ||= [
      qa("부르는 이름은?", "편하게 ○○라고 불러주세요"),
      qa("주로 하는 얘기는?", "일상 · 잡담 · 덕질 이야기"),
      qa("좋아하는 것은?", "♡ 여기에 적어주세요"),
      qa("멘션 · 인용은?", "언제나 환영이에요!"),
      qa("무언팔은?", "인사 한마디만 남겨주세요"),
      qa("지뢰(NG)는?", "알티 강요 · 스포일러는 부탁해요"),
    ];
    const list = $("#qaList"), tpl = $("#qaTpl"), addBtn = $("#qaAddBtn");
    const render = () => {
      list.innerHTML = "";
      state.qa.forEach((r, i) => {
        const li = tpl.content.firstElementChild.cloneNode(true);
        $$("[data-f]", li).forEach((el) => bindText(el, r, el.dataset.f));
        $('[data-act="prev"]', li).disabled = i === 0;
        $('[data-act="next"]', li).disabled = i === state.qa.length - 1;
        $$(".row-ctrl button", li).forEach((b) => b.addEventListener("click", () => {
          if (b.dataset.act === "del") state.qa.splice(state.qa.indexOf(r), 1);
          else moveItem(state.qa, r, b.dataset.act === "prev" ? -1 : 1);
          save(); render();
        }));
        list.appendChild(li);
      });
      addBtn.disabled = state.qa.length >= MAX_QA;
    };
    addBtn.addEventListener("click", () => {
      if (state.qa.length >= MAX_QA) return toast(`문답은 최대 ${MAX_QA}개까지예요`);
      state.qa.push(qa("질문을 적어주세요", "답을 적어주세요"));
      save(); render();
    });
    render();
  }

  /* ---------- 슬라이드폰: 키패드 + 메신저 대화 ---------- */
  if (KIND === "slide") {
    const KEYS = [["1", "ㄱ"], ["2", "ㄴ", "ABC"], ["3", "ㅏㅓ", "DEF"], ["4", "ㄹ", "GHI"], ["5", "ㅁ", "JKL"], ["6", "ㅗㅜ", "MNO"],
      ["7", "ㅅ", "PQRS"], ["8", "ㅇ", "TUV"], ["9", "ㅣ", "WXYZ"], ["*", "획추가"], ["0", "ㅡ"], ["#", "쌍자음"]];
    $("#keypad").innerHTML = KEYS.map(([n, k, e]) => `<span class="kp"><b>${n}</b><small><span>${k}</span>${e ? `<span>${e}</span>` : ""}</small></span>`).join("");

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
        filter: (n) => !(n.tagName === "IMG" && !n.getAttribute("src")) && n.tagName !== "INPUT" && !(n.classList && (n.classList.contains("zf-tools") || n.classList.contains("item-ctrl"))),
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
