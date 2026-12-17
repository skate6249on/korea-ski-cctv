/* 전국 스키장 실시간 CCTV - 100% 클라이언트 */
(function () {
  "use strict";
  const RESORTS = window.RESORTS;
  const REGION_LABEL = window.REGION_LABEL;
  const ICHEON = { lat: 37.272, lon: 127.435, label: "이천" };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- storage ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  let favs = new Set(store.get("ksc.favs", []));
  let customs = store.get("ksc.custom", []); // {id, resortId, name, kind, src}
  let multi = store.get("ksc.multi", []); // [{resortId, camId}]
  const saveFavs = () => store.set("ksc.favs", [...favs]);
  const saveCustom = () => store.set("ksc.custom", customs);
  const saveMulti = () => store.set("ksc.multi", multi);

  // ---------- state ----------
  let origin = { ...ICHEON };
  let region = "all";
  let query = "";
  let sortBy = "dist";
  const weather = {}; // resortId -> {base, summit, hourly, at}
  const players = new Set(); // cleanup fns

  const byId = (id) => RESORTS.find((r) => r.id === id);
  function camerasOf(resort) {
    return resort.cameras.concat(customs.filter((c) => c.resortId === resort.id).map((c) => ({ ...c, custom: true })));
  }
  function findCam(resortId, camId) {
    const r = byId(resortId); if (!r) return null;
    return camerasOf(r).find((c) => c.id === camId) || null;
  }
  function distanceKm(a, b, c, d) {
    const R = 6371, t = (x) => (x * Math.PI) / 180;
    const dLat = t(c - a), dLon = t(d - b);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(t(a)) * Math.cos(t(c)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }
  const fmtKm = (km) => (km < 10 ? km.toFixed(1) : Math.round(km)) + "km";
  const distOf = (r) => distanceKm(origin.lat, origin.lon, r.lat, r.lon);

  const WMO = {
    0: ["☀️", "맑음"], 1: ["🌤️", "대체로 맑음"], 2: ["⛅", "구름 조금"], 3: ["☁️", "흐림"],
    45: ["🌫️", "안개"], 48: ["🌫️", "짙은 안개"], 51: ["🌦️", "약한 이슬비"], 53: ["🌦️", "이슬비"], 55: ["🌧️", "강한 이슬비"],
    56: ["🌧️", "어는 이슬비"], 57: ["🌧️", "어는 이슬비"], 61: ["🌧️", "약한 비"], 63: ["🌧️", "비"], 65: ["🌧️", "강한 비"],
    66: ["🌧️", "어는 비"], 67: ["🌧️", "어는 비"], 71: ["🌨️", "약한 눈"], 73: ["❄️", "눈"], 75: ["❄️", "강한 눈"], 77: ["🌨️", "싸락눈"],
    80: ["🌦️", "소나기"], 81: ["🌧️", "소나기"], 82: ["⛈️", "강한 소나기"], 85: ["🌨️", "소낙눈"], 86: ["❄️", "강한 소낙눈"],
    95: ["⛈️", "뇌우"], 96: ["⛈️", "뇌우·우박"], 99: ["⛈️", "뇌우·우박"],
  };
  const wmo = (c) => WMO[c] || ["🌡️", "정보 없음"];
  const deg = (v) => (v == null || Number.isNaN(v) ? "-" : Math.round(v) + "°");

  // ---------- weather ----------
  async function loadWeather(force) {
    const now = Date.now();
    const cached = store.get("ksc.wx", null);
    if (!force && cached && now - cached.at < 10 * 60 * 1000) { Object.assign(weather, cached.data); renderAll(); return; }
    const cur = "temperature_2m,apparent_temperature,precipitation,snowfall,snow_depth,weather_code,wind_speed_10m,wind_gusts_10m";
    const lats = RESORTS.map((r) => r.lat).concat(RESORTS.map((r) => r.sLat)).join(",");
    const lons = RESORTS.map((r) => r.lon).concat(RESORTS.map((r) => r.sLon)).join(",");
    const url = "https://api.open-meteo.com/v1/forecast?latitude=" + lats + "&longitude=" + lons +
      "&current=" + cur + "&hourly=temperature_2m,snowfall,weather_code&forecast_hours=12&wind_speed_unit=ms&timezone=Asia%2FSeoul";
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("wx");
      let arr = await res.json();
      if (!Array.isArray(arr)) arr = [arr];
      const n = RESORTS.length;
      RESORTS.forEach((r, i) => {
        const b = arr[i] || {}, s = arr[i + n] || {};
        const hourly = b.hourly ? b.hourly.time.map((t, k) => ({ t, temp: b.hourly.temperature_2m[k], snow: b.hourly.snowfall[k], code: b.hourly.weather_code[k] })) : [];
        weather[r.id] = { base: b.current || null, summit: s.current || null, summitEl: s.elevation, baseEl: b.elevation, hourly, at: now };
      });
      store.set("ksc.wx", { at: now, data: weather });
    } catch (e) {
      if (cached) Object.assign(weather, cached.data);
    }
    renderAll();
  }

  function wxBlock(r, compact) {
    const w = weather[r.id];
    if (!w || !w.base) return '<div class="wx"><div class="ico">⏳</div><div class="d">날씨 불러오는 중…</div></div>';
    const b = w.base, s = w.summit;
    const [ico, label] = wmo(b.weather_code);
    const snow = (b.snowfall || 0) > 0 ? " · 강설 " + b.snowfall + "cm" : "";
    let summitTxt = "";
    if (s && s.temperature_2m != null) summitTxt = deg(s.temperature_2m);
    else if (b.temperature_2m != null) summitTxt = "약 " + deg(b.temperature_2m - 0.0065 * (r.summitEl - r.baseEl));
    const depth = b.snow_depth ? " · 적설 " + Math.round(b.snow_depth * 100) + "cm" : "";
    return '<div class="wx"><div class="ico">' + ico + '</div><div><div class="t">' + deg(b.temperature_2m) + ' <small style="font-size:13px;font-weight:500;color:var(--mut)">' + esc(label) + snow + '</small></div>' +
      '<div class="d">체감 ' + deg(b.apparent_temperature) + ' · 바람 ' + (b.wind_speed_10m != null ? b.wind_speed_10m.toFixed(1) : "-") + 'm/s</div></div></div>' +
      '<div class="wx-grid"><span>베이스(' + r.baseEl + 'm) <b>' + deg(b.temperature_2m) + '</b></span><span>정상(' + r.summitEl + 'm) <b>' + summitTxt + '</b></span>' +
      (compact ? "" : "<span>" + esc(depth.replace(" · ", "")) + "</span>") + "</div>";
  }

  // ---------- player ----------
  function stopPlayers() { players.forEach((fn) => { try { fn(); } catch {} }); players.clear(); }

  function officialLink(resort, cam) {
    return (cam && cam.pageUrl) || resort.webcamUrl || (cam && cam.kind === "external" ? cam.src : null) || resort.homepage;
  }

  function fallbackHtml(resort, cam, title) {
    const link = officialLink(resort, cam);
    const note = (cam && cam.note) || resort.note || "이 화면을 지금 재생하지 못했습니다. 공식 웹캠 페이지에서 확인해 주세요.";
    return '<div class="fallback"><strong>' + esc(title) + "</strong><p>" + esc(note) + "</p>" +
      (link ? '<a class="solid" target="_blank" rel="noopener" href="' + esc(link) + '">공식 웹캠 바로 열기 ↗</a>' : "") + "</div>";
  }

  function mountCamera(container, resort, cam, opts = {}) {
    container.innerHTML = "";
    const stage = document.createElement("div");
    stage.className = "stage";
    container.appendChild(stage);
    if (!cam) { stage.innerHTML = fallbackHtml(resort, null, "카메라가 없습니다"); return; }
    const httpsPage = location.protocol === "https:";

    if (cam.kind === "external" || (cam.kind === "hls" && cam.insecure && httpsPage)) {
      stage.innerHTML = fallbackHtml(resort, cam, cam.kind === "external" ? "공식 페이지에서 보는 카메라" : "앱 안에서 재생할 수 없는 카메라");
      return;
    }
    if (cam.kind === "youtube") {
      stage.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + esc(cam.src) + '?autoplay=1&mute=1&playsinline=1&rel=0" title="' + esc(cam.name) +
        '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
      return;
    }
    // HLS
    const video = document.createElement("video");
    video.muted = true; video.defaultMuted = true; video.playsInline = true; video.setAttribute("playsinline", "");
    video.controls = !opts.compact; video.autoplay = true; video.setAttribute("autoplay", "");
    stage.appendChild(video);
    const overlay = document.createElement("div");
    overlay.className = "stage-overlay";
    overlay.innerHTML = "<strong>카메라 연결 중…</strong>";
    stage.appendChild(overlay);
    let done = false, hls = null;
    const fail = () => { if (done) return; done = true; stage.innerHTML = fallbackHtml(resort, cam, "지금 재생하지 못했습니다"); };
    const ok = () => { if (done) return; overlay.style.display = "none"; };
    video.addEventListener("playing", ok);
    video.addEventListener("loadeddata", ok);
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (!isIOS && window.Hls && Hls.isSupported()) {
      hls = new Hls({ lowLatencyMode: true, manifestLoadingTimeOut: 12000, levelLoadingTimeOut: 12000 });
      hls.loadSource(cam.src); hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => video.play().catch(() => {}));
      hls.on(Hls.Events.ERROR, (_e, d) => { if (d.fatal) fail(); });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = cam.src;
      video.addEventListener("error", fail);
      video.play().catch(() => {});
    } else fail();
    const timer = setTimeout(() => { if (overlay.style.display !== "none" && video.readyState < 2) fail(); }, 15000);
    players.add(() => { clearTimeout(timer); if (hls) hls.destroy(); video.pause(); video.removeAttribute("src"); video.load(); });
  }

  // ---------- list ----------
  function liveBadge(r) {
    const cams = camerasOf(r);
    const playable = cams.filter((c) => c.kind === "youtube" || (c.kind === "hls" && !(c.insecure && location.protocol === "https:"))).length;
    return playable ? '<span class="badge">🔴 앱 재생 ' + playable + "개</span>" : '<span class="badge off">공식 페이지 연결</span>';
  }

  function cardHtml(r) {
    const fav = favs.has(r.id);
    const link = r.webcamUrl || r.homepage;
    return '<article class="card" data-id="' + r.id + '">' +
      '<div class="card-head"><div><h2>' + esc(r.name) + '</h2><div class="meta">' + esc(REGION_LABEL[r.region]) + " · " + esc(r.place) + " · " + esc(origin.label) + "에서 " + fmtKm(distOf(r)) + "</div></div>" +
      '<button class="fav" type="button" data-fav="' + r.id + '" aria-label="즐겨찾기">' + (fav ? "⭐" : "☆") + "</button></div>" +
      wxBlock(r, true) +
      '<div class="badges">' + liveBadge(r) + '<span class="badge">📷 카메라 ' + camerasOf(r).length + "개</span></div>" +
      '<div class="actions"><button class="solid" type="button" data-open="' + r.id + '">실시간 보기</button>' +
      '<a class="ghost" target="_blank" rel="noopener" href="' + esc(link) + '">공식 웹캠 바로 열기 ↗</a></div></article>';
  }

  function filtered() {
    const q = query.trim().toLowerCase();
    let list = RESORTS.filter((r) => {
      if (region === "fav" ? !favs.has(r.id) : region !== "all" && r.region !== region) return false;
      if (!q) return true;
      return (r.name + " " + r.shortName + " " + r.place + " " + REGION_LABEL[r.region]).toLowerCase().includes(q);
    });
    if (sortBy === "name") list.sort((a, b) => a.name.localeCompare(b.name, "ko"));
    else if (sortBy === "temp") list.sort((a, b) => ((weather[a.id]?.base?.temperature_2m) ?? 99) - ((weather[b.id]?.base?.temperature_2m) ?? 99));
    else list.sort((a, b) => distOf(a) - distOf(b));
    return list;
  }

  function renderList() {
    const list = filtered();
    $("#cards").innerHTML = list.length ? list.map(cardHtml).join("") : '<p class="muted">조건에 맞는 스키장이 없습니다.</p>';
    const favList = RESORTS.filter((r) => favs.has(r.id)).sort((a, b) => distOf(a) - distOf(b));
    $("#favCards").innerHTML = favList.length ? favList.map(cardHtml).join("") : '<p class="muted">카드의 ☆ 를 눌러 즐겨찾기에 추가하세요.</p>';
    $("#originLabel").textContent = origin.label + " 기준 가까운 순 · 로그인 없이 바로 보기";
  }
  function renderAll() { renderList(); if (mapReady) updateMarkers(); }

  // ---------- detail ----------
  let currentDetail = null;
  function openDetail(id, camId) {
    const r = byId(id); if (!r) return;
    currentDetail = id;
    stopPlayers();
    $("#detail").hidden = false;
    document.body.style.overflow = "hidden";
    $("#detailTitle").textContent = r.name;
    $("#detailFav").textContent = favs.has(id) ? "⭐" : "☆";
    const cams = camerasOf(r);
    const first = cams.find((c) => c.id === camId) || cams.find((c) => c.kind !== "external" && !(c.insecure && location.protocol === "https:")) || cams[0];
    const body = $("#detailBody");
    body.innerHTML = '<div id="dStage"></div>' +
      '<div class="camlist" id="dCams">' + cams.map((c) => '<button class="chip' + (c === first ? " on" : "") + '" type="button" data-cam="' + esc(c.id) + '">' + esc(c.name) + (c.custom ? " (내 추가)" : "") + "</button>").join("") + "</div>" +
      '<div class="links"><a class="solid" id="dOfficial" target="_blank" rel="noopener" href="' + esc(officialLink(r, first)) + '">공식 웹캠 바로 열기 ↗</a>' +
      (r.statusUrl ? '<a class="ghost" target="_blank" rel="noopener" href="' + esc(r.statusUrl) + '">슬로프 현황 ↗</a>' : "") +
      '<a class="ghost" target="_blank" rel="noopener" href="' + esc(r.homepage) + '">홈페이지 ↗</a>' +
      '<button class="ghost" type="button" id="dMulti">🔲 멀티뷰에 추가</button></div>' +
      (r.note ? '<p class="muted">' + esc(r.note) + "</p>" : "") +
      '<div class="panel"><h3>현재 날씨 (Open-Meteo)</h3>' + wxBlock(r, false) + '<div class="hourly" id="dHourly" style="margin-top:8px"></div></div>' +
      '<div class="panel"><h3>이 스키장에 CCTV 직접 추가</h3><form class="custom-form" id="dCustom"><input type="text" name="name" placeholder="카메라 이름" maxlength="40"><input type="url" name="url" placeholder=".m3u8 또는 유튜브 주소" inputmode="url"><button class="solid" type="submit">저장</button><p class="muted" data-msg></p></form></div>';
    const w = weather[id];
    if (w && w.hourly) {
      $("#dHourly").innerHTML = w.hourly.slice(0, 12).map((h) => '<div><div>' + esc(h.t.slice(11, 16)) + '</div><div class="i">' + wmo(h.code)[0] + "</div><div>" + deg(h.temp) + "</div>" + (h.snow > 0 ? '<div style="color:#9fe0ff">❄' + h.snow + "</div>" : "") + "</div>").join("");
    }
    let activeCam = first;
    const show = (c) => {
      activeCam = c;
      stopPlayers();
      mountCamera($("#dStage"), r, c);
      $("#dOfficial").href = officialLink(r, c);
      $$("#dCams .chip").forEach((b) => b.classList.toggle("on", b.dataset.cam === c.id));
    };
    show(first);
    $("#dCams").onclick = (e) => { const b = e.target.closest("[data-cam]"); if (!b) return; const c = camerasOf(r).find((x) => x.id === b.dataset.cam); if (c) show(c); };
    $("#dMulti").onclick = () => { if (activeCam) addMulti(r.id, activeCam.id); closeDetail(); showView("multi"); };
    $("#dCustom").onsubmit = (e) => {
      e.preventDefault();
      const f = e.target;
      const msg = addCustom(r.id, f.name.value, f.url.value);
      f.querySelector("[data-msg]").textContent = msg;
      if (msg.startsWith("✅")) { const last = customs[customs.length - 1]; openDetail(r.id, last.id); }
    };
    history.replaceState(null, "", "#r=" + id);
  }
  function closeDetail() {
    if ($("#detail").hidden) return;
    stopPlayers();
    $("#detail").hidden = true;
    document.body.style.overflow = "";
    currentDetail = null;
    history.replaceState(null, "", location.pathname + location.search);
    renderAll();
  }

  // ---------- views ----------
  let view = "list";
  function showView(v) {
    view = v;
    ["list", "map", "multi", "fav"].forEach((k) => { $("#view-" + k).hidden = k !== v; });
    $$(".tab").forEach((t) => t.classList.toggle("on", t.dataset.view === v));
    if (v !== "multi" && $("#detail").hidden) stopPlayers();
    if (v === "map") initMap();
    if (v === "multi") renderMulti(); else if (!$("#detail").hidden) {} else clearMultiPlayers();
    if (v === "fav") { renderList(); renderCustomList(); }
    window.scrollTo(0, 0);
  }

  // ---------- map ----------
  let map = null, mapReady = false, markers = {};
  function initMap() {
    if (!map) {
      map = L.map("map", { zoomControl: true }).setView([36.6, 128.0], 7);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
      L.circleMarker([ICHEON.lat, ICHEON.lon], { radius: 6, color: "#ffd166", fillOpacity: 0.9 }).addTo(map).bindPopup("이천 (기준 위치)");
      mapReady = true;
    }
    updateMarkers();
    setTimeout(() => map.invalidateSize(), 100);
  }
  function updateMarkers() {
    RESORTS.forEach((r) => {
      const w = weather[r.id];
      const t = w && w.base ? deg(w.base.temperature_2m) : "";
      const icon = L.divIcon({ className: "", html: '<div class="mk' + (favs.has(r.id) ? " fav" : "") + '">⛷ ' + esc(r.shortName) + (t ? " " + t : "") + "</div>", iconSize: null, iconAnchor: [30, 13] });
      const popup = '<strong>' + esc(r.name) + "</strong><br>" + esc(r.place) + " · " + fmtKm(distOf(r)) + (t ? "<br>현재 " + t + " " + wmo(w.base.weather_code)[0] : "") +
        '<br><a href="#" data-open="' + r.id + '" style="color:#5cc8ff;font-weight:700">실시간 CCTV 보기 →</a> · <a target="_blank" rel="noopener" href="' + esc(r.webcamUrl || r.homepage) + '" style="color:#ffd166">공식 웹캠 ↗</a>';
      if (markers[r.id]) { markers[r.id].setIcon(icon).setPopupContent(popup); }
      else markers[r.id] = L.marker([r.lat, r.lon], { icon }).addTo(map).bindPopup(popup);
    });
  }

  // ---------- multi ----------
  let multiCleanups = [];
  function clearMultiPlayers() { multiCleanups.forEach((fn) => fn()); multiCleanups = []; }
  function addMulti(resortId, camId) {
    if (multi.some((m) => m.resortId === resortId && m.camId === camId)) return;
    if (multi.length >= 4) multi.shift();
    multi.push({ resortId, camId });
    saveMulti();
  }
  function renderMulti() {
    stopPlayers();
    const grid = $("#multiGrid");
    const cells = [];
    for (let i = 0; i < 4; i++) {
      const m = multi[i];
      if (!m) { cells.push('<div class="cell empty">빈 칸 ' + (i + 1) + "</div>"); continue; }
      const r = byId(m.resortId), c = findCam(m.resortId, m.camId);
      if (!r || !c) { multi.splice(i, 1); saveMulti(); cells.push('<div class="cell empty">빈 칸</div>'); continue; }
      cells.push('<div class="cell"><div class="lbl"><span>' + esc(r.shortName) + " · " + esc(c.name) + '</span><button type="button" data-rm="' + i + '">✕</button></div><div class="mstage" data-i="' + i + '"></div></div>');
    }
    grid.innerHTML = cells.join("");
    $$("#multiGrid .mstage").forEach((el) => {
      const m = multi[+el.dataset.i];
      mountCamera(el, byId(m.resortId), findCam(m.resortId, m.camId), { compact: true });
    });
    fillPick();
  }
  function fillPick() {
    const rs = $("#pickResort");
    if (!rs.options.length) rs.innerHTML = RESORTS.map((r) => '<option value="' + r.id + '">' + esc(r.name) + "</option>").join("");
    fillPickCams();
  }
  function fillPickCams() {
    const r = byId($("#pickResort").value) || RESORTS[0];
    $("#pickCam").innerHTML = camerasOf(r).map((c) => '<option value="' + esc(c.id) + '">' + esc(c.name) + "</option>").join("");
  }

  // ---------- custom cams ----------
  const YT = /^[\w-]{11}$/;
  function parseStream(input) {
    const raw = (input || "").trim();
    if (!raw || raw.length > 2000) return null;
    let u; try { u = new URL(raw); } catch { return null; }
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (host === "youtu.be") { const id = u.pathname.split("/").filter(Boolean)[0] || ""; return YT.test(id) ? { kind: "youtube", src: id } : null; }
    if (["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)) {
      const v = u.searchParams.get("v") || "";
      if (YT.test(v)) return { kind: "youtube", src: v };
      const parts = u.pathname.split("/").filter(Boolean);
      const k = parts.findIndex((p) => ["embed", "live", "shorts"].includes(p));
      const id = k >= 0 ? parts[k + 1] || "" : "";
      return YT.test(id) ? { kind: "youtube", src: id } : null;
    }
    if (/\.m3u8(?:$|\?)/i.test(u.pathname + u.search)) return { kind: "hls", src: u.toString(), insecure: u.protocol === "http:" };
    return null;
  }
  function addCustom(resortId, name, url) {
    if (!byId(resortId)) return "스키장을 선택해 주세요.";
    const p = parseStream(url);
    if (!p) return "유튜브 주소 또는 .m3u8 주소만 추가할 수 있어요.";
    customs.push({ id: "custom-" + Date.now().toString(36), resortId, name: (name || "").trim() || "내 CCTV", ...p });
    saveCustom();
    renderCustomList(); renderList();
    return "✅ 저장했습니다.";
  }
  function renderCustomList() {
    const el = $("#customList");
    el.innerHTML = customs.length ? customs.map((c) => {
      const r = byId(c.resortId);
      return '<div class="citem"><div><b>' + esc(r ? r.shortName : "") + " · " + esc(c.name) + "</b><small>" + esc(c.kind === "youtube" ? "YouTube " + c.src : c.src) + '</small></div><div style="display:flex;gap:6px">' +
        '<button class="chip" type="button" data-cplay="' + c.id + '">보기</button><button class="chip" type="button" data-cdel="' + c.id + '">삭제</button></div></div>';
    }).join("") : '<p class="muted">아직 추가한 CCTV가 없습니다.</p>';
  }

  // ---------- events ----------
  document.addEventListener("click", (e) => {
    const fav = e.target.closest("[data-fav]");
    if (fav) { const id = fav.dataset.fav; favs.has(id) ? favs.delete(id) : favs.add(id); saveFavs(); renderAll(); if (currentDetail === id) $("#detailFav").textContent = favs.has(id) ? "⭐" : "☆"; return; }
    const open = e.target.closest("[data-open]");
    if (open) { e.preventDefault(); openDetail(open.dataset.open); return; }
    const tab = e.target.closest(".tab");
    if (tab) { closeDetail(); showView(tab.dataset.view); return; }
    const rc = e.target.closest("#regionChips [data-region]");
    if (rc) { region = rc.dataset.region; $$("#regionChips .chip").forEach((b) => b.classList.toggle("on", b === rc)); renderList(); return; }
    const rm = e.target.closest("[data-rm]");
    if (rm) { multi.splice(+rm.dataset.rm, 1); saveMulti(); renderMulti(); return; }
    const cp = e.target.closest("[data-cplay]");
    if (cp) { const c = customs.find((x) => x.id === cp.dataset.cplay); if (c) openDetail(c.resortId, c.id); return; }
    const cd = e.target.closest("[data-cdel]");
    if (cd) { customs = customs.filter((x) => x.id !== cd.dataset.cdel); saveCustom(); renderCustomList(); renderList(); return; }
  });
  $("#detailBack").onclick = closeDetail;
  $("#detailFav").onclick = () => { if (!currentDetail) return; favs.has(currentDetail) ? favs.delete(currentDetail) : favs.add(currentDetail); saveFavs(); $("#detailFav").textContent = favs.has(currentDetail) ? "⭐" : "☆"; };
  $("#search").oninput = (e) => { query = e.target.value; renderList(); };
  $("#sortSel").onchange = (e) => { sortBy = e.target.value; renderList(); };
  $("#refreshWeather").onclick = () => loadWeather(true);
  $("#geoBtn").onclick = () => {
    if (!navigator.geolocation) { alert("이 브라우저는 위치 기능을 지원하지 않습니다."); return; }
    $("#geoBtn").textContent = "📍 확인 중…";
    navigator.geolocation.getCurrentPosition((pos) => {
      origin = { lat: pos.coords.latitude, lon: pos.coords.longitude, label: "내 위치" };
      sortBy = "dist"; $("#sortSel").value = "dist";
      $("#geoBtn").textContent = "📍 내 위치 ✓"; $("#geoBtn").classList.add("on");
      renderAll();
    }, () => { $("#geoBtn").textContent = "📍 내 위치"; alert("위치를 가져오지 못했습니다. 이천 기준으로 보여 드립니다."); }, { timeout: 10000, maximumAge: 300000 });
  };
  $("#pickResort").onchange = fillPickCams;
  $("#pickAdd").onclick = () => { const r = $("#pickResort").value, c = $("#pickCam").value; if (r && c) { addMulti(r, c); renderMulti(); } };
  $("#multiClear").onclick = () => { multi = []; saveMulti(); renderMulti(); };
  $("#customForm").onsubmit = (e) => {
    e.preventDefault();
    $("#customMsg").textContent = addCustom($("#customResort").value, $("#customName").value, $("#customUrl").value);
    if ($("#customMsg").textContent.startsWith("✅")) { $("#customName").value = ""; $("#customUrl").value = ""; }
  };
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDetail(); });

  // ---------- init ----------
  $("#customResort").innerHTML = RESORTS.map((r) => '<option value="' + r.id + '">' + esc(r.name) + "</option>").join("");
  multi = multi.filter((m) => findCam(m.resortId, m.camId));
  renderAll();
  loadWeather(false);
  const hash = location.hash.match(/r=(\w+)/);
  if (hash && byId(hash[1])) openDetail(hash[1]);
})();
