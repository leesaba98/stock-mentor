/* ============================================================
 * AI 주식 멘토 — 화면 로직 (app.js)
 * ============================================================ */
(function () {
  const D = window.APP_DATA;
  const KD = window.CHART_DATA_KR || {};
  const UD = window.CHART_DATA_US || {};
  // 차트 선택값(US_IXIC·US_INX·US_SOX·US_VIX)으로도 미국 지수를 찾을 수 있게 별칭을 함께 넣습니다
  const UD_ALIAS = {};
  Object.keys(UD).forEach((k) => { UD_ALIAS["US_" + k] = UD[k]; });
  const ALL = Object.assign({}, KD, UD, UD_ALIAS);
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));

  const won = (v) => v.toLocaleString("ko-KR");
  const pct = (v) => (v > 0 ? "+" : "") + v.toFixed(2) + "%";
  const clsPct = (v) => (v > 0 ? "up" : v < 0 ? "down" : "flat");
  const badge5 = (level) => {
    const m = { "active-sell": ["적극 매도", "b-red"], "sell": ["매도", "b-red"], "hold": ["보류", "b-amber"], "buy": ["매수", "b-green"], "active-buy": ["적극 매수", "b-green"] };
    return m[level] || ["-", "b-amber"];
  };

  /* ---------- 탭 전환 ---------- */
  $$(".tabbar button").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".tabbar button").forEach((b) => b.classList.remove("on"));
      btn.classList.add("on");
      $$(".tab").forEach((t) => t.classList.remove("on"));
      $("#" + btn.dataset.tab).classList.add("on");
      window.scrollTo(0, 0);
      if (btn.dataset.tab === "tab-chart") setTimeout(resizeChart, 60);
    });
  });

  /* ============================================================
   * 탭 1) 오늘 브리핑
   * ============================================================ */
  function renderBriefing() {
    const b = D.briefing;
    const lv = { rest: "쉼", hold: "관망", selective: "선별", buy: "매수", caution: "경계" }[b.signalLevel] || "";
    $("#signal-banner").className = "signal " + b.signalLevel;
    $("#signal-banner").innerHTML =
      '<div class="sig-top"><span class="sig-ico">🚦</span><span class="sig-label">오늘의 장세 신호등</span></div>' +
      '<div class="sig-name">' + b.signal + ' <small>(' + lv + ')</small></div>' +
      '<div class="sig-sub">' + b.signalHeadline + '</div>' +
      '<ul class="sig-reasons">' + b.signalReasons.map((r) => "<li>" + r + "</li>").join("") + '</ul>' +
      '<div class="sig-note">💡 ' + b.signalColorNote + '</div>';

    $("#idx-cards").innerHTML = D.indices.map((i) =>
      '<div class="idx-card ' + clsPct(i.chgPct || 0) + '">' +
      '<div class="idx-name">' + i.name + ' <span class="idx-date">' + i.date + '</span></div>' +
      '<div class="idx-val">' + (i.unit === "%" ? (+i.val).toFixed(2) : won(+i.val.toFixed(2))) + '<small>' + i.unit + '</small></div>' +
      '<div class="idx-chg">' + (i.chgText || (i.chgPct == null ? "" : pct(i.chgPct) + " (" + (i.chg > 0 ? "+" : i.chg < 0 ? "-" : "") + Math.abs(i.chg).toFixed(2) + (i.unit === "p" ? "p" : i.unit) + ")")) + '</div>' +
      (i.note ? '<div class="idx-note">' + i.note + '</div>' : "") +
      '</div>'
    ).join("");

    $("#macro-summary").innerHTML = D.macro.summary.map((m) =>
      '<div class="macro-item"><span class="tag">' + m.tag + '</span><b>' + m.title + '</b><p>' + m.body + '</p></div>'
    ).join("");

    $("#bottom-check").innerHTML = D.macro.bottomCheck.map((c) =>
      '<li class="' + (c.ok ? "ok" : "warn") + '">' + (c.ok ? "✅" : "⚠️") + " " + c.text + "</li>"
    ).join("") +
    '<li class="src">출처: 한국거래소 정규장 종가(12/02) · 지수는 네이버 금융 fchart · 종목 종가는 Yahoo Finance(034020.KS·047810.KS)·Ensemble ML agilkg·한국항공우주 IR·KRX로 교차 확인(네이버 fchart·integration은 넥스트레이드 애프터마켓 반영) · 프리마켓은 네이버 NXT 실체결(12/03 08:20) · 파이낸셜포스트·Businesskorea·대한민국 조간(12/02 마감시황·수급) · KBS·두산그룹·넘버스(고양창릉복합 EPC 5,418억) · 리틀빗·서울경제TV·K중공업워치(12/02 KAI·방산 수주잔고) · 연합뉴스·뉴스핌·마켓타임스·뉴스센터(12/02 미장·반도체·청문회)</li>';
  }

  /* ============================================================
   * 탭 2) 내 종목 진단
   * ============================================================ */
  function renderDiagnosis() {
    const wrap = $("#stock-cards");
    wrap.innerHTML = Object.values(D.stocks).map((s) => {
      const [label, cls] = badge5(s.opinion5Level);
      const up = s.chgPct >= 0;
      return (
        '<section class="stock-card" data-code="' + s.code + '">' +
        '<header class="sc-head">' +
        '<div><h3>' + s.name + ' <small>' + s.code + ' · ' + s.market + '</small></h3>' +
        '<div class="sc-price">' + won(s.price) + '원 <span class="' + clsPct(s.chgPct) + '">' + (up ? "▲" : "▼") + " " + won(Math.abs(s.chg)) + " (" + pct(s.chgPct) + ')</span></div>' +
        '<div class="sc-date">' + D.meta.asOf + '</div></div>' +
        '<div class="sc-opinion"><span class="badge5 ' + cls + '">' + label + '</span><small>5단계 의견</small></div>' +
        '</header>' +
        '<p class="sc-tagline">' + s.opinionTagline + '</p>' +
        '<div class="sc-facts">' +
        '<span>시총 ' + s.cap + '</span><span>PER ' + s.per + '</span><span>PBR ' + s.pbr + '</span>' +
        '<span>52주 ' + s.w52 + '</span><span>외국인 지분 ' + s.foreignRate + '</span>' +
        '</div>' +
        '<div class="sc-block"><h4>📈 추세</h4><p>' + s.trend + '</p></div>' +
        '<div class="sc-block"><h4>💰 수급 (외국인·기관)</h4><p>' + s.supply + '</p></div>' +
        '<div class="sc-block levels"><h4>🎯 지지 · 저항 · 손절</h4>' +
        '<table><tr><th>1차 지지</th><td>' + s.levels.support1 + '</td></tr>' +
        '<tr><th>2차 지지</th><td>' + s.levels.support2 + '</td></tr>' +
        '<tr><th>1차 저항</th><td>' + s.levels.resist1 + '</td></tr>' +
        '<tr><th>2차 저항</th><td>' + s.levels.resist2 + '</td></tr>' +
        '<tr class="stop"><th>손절 기준</th><td>' + s.levels.stop + '</td></tr></table></div>' +
        '<div class="sc-block"><h4>🏁 목표가</h4><p><b>단기</b> ' + s.targets.short + '<br><b>장기</b> ' + s.targets.long + '</p></div>' +
        '<div class="sc-block"><h4>✅ 대응 원칙</h4><ol>' + s.principles.map((p) => "<li>" + p + "</li>").join("") + '</ol></div>' +
        '<details class="sc-news"><summary>📰 최신 뉴스 · 리포트 (펼쳐보기)</summary>' +
        s.news.map((n) => '<div class="news-item"><div class="n-head">' + n.date + ' · ' + n.src + '</div><a href="' + n.url + '" target="_blank" rel="noopener">' + n.title + '</a><p>' + n.summary + '</p></div>').join("") +
        '<h4 class="rep-h">증권사 목표가 동향</h4><ul class="rep-list">' + s.reports.map((r) => "<li>" + r + "</li>").join("") + '</ul>' +
        '</details>' +
        '</section>'
      );
    }).join("");
  }

  /* ============================================================
   * 탭 3) 차트·지표
   * ============================================================ */
  const chartState = { code: "034020", tf: "day", showMA: true, showBB: false, showIchi: false };
  const TF_LABEL = { min15: "15분", min60: "60분", day: "일봉", week: "주봉", month: "월봉" };
  const TF_AVAIL = { "034020": ["min15", "min60", "day", "week", "month"], "047810": ["min15", "min60", "day", "week", "month"], KOSPI: ["day"], KOSDAQ: ["day"], US_IXIC: ["day"], US_INX: ["day"], US_SOX: ["day"], US_VIX: ["day"] };
  const CHART_NAMES = { "034020": "두산에너빌리티", "047810": "한국항공우주", KOSPI: "코스피", KOSDAQ: "코스닥", US_IXIC: "나스닥", US_INX: "S&P500", US_SOX: "필라델피아 반도체", US_VIX: "VIX" };

  function aggregateMin(bars, mins) {
    const out = [];
    let cur = null;
    for (const b of bars) {
      const hh = +b[0].slice(9, 11), mm = +b[0].slice(11, 13);
      const day = b[0].slice(0, 8);
      const bucket = Math.floor((hh * 60 + mm) / mins);
      const key = day + "-" + bucket;
      if (!cur || cur.key !== key) {
        if (cur) out.push(cur.bar);
        cur = { key, bar: [b[0].slice(0, 8) + "/" + String(hh).padStart(2, "0") + String(mm - mm % (mins % 60)).padStart(2, "0"), b[1], b[2], b[3], b[4], b[5]] };
      } else {
        cur.bar[2] = Math.max(cur.bar[2], b[2]);
        cur.bar[3] = Math.min(cur.bar[3], b[3]);
        cur.bar[4] = b[4];
        cur.bar[5] += b[5];
      }
    }
    if (cur) out.push(cur.bar);
    return out;
  }

  function chartBars() {
    const { code, tf } = chartState;
    let bars = (ALL[code] || [])[tf === "min15" || tf === "min60" ? "minute" : tf] || [];
    if ((tf === "min15" || tf === "min60") && bars.length) bars = aggregateMin(bars, tf === "min15" ? 15 : 60);
    return bars;
  }

  function renderChart() {
    const { code, tf } = chartState;
    const bars = chartBars();
    const closes = bars.map((b) => b[4]);
    const maN = [5, 20, 60, 120, 240, 480];
    const calc = {};
    maN.forEach((n) => { const a = window.IND.sma(closes, n); if (a.some((v) => v != null)) calc["ma" + n] = a; });
    const bb = window.IND.bb(closes, 20, 2);
    if (bb.up.some((v) => v != null)) { calc.bbUp = bb.up; calc.bbDn = bb.dn; calc.bbMid = bb.mid; }
    const ich = window.IND.ichimoku(bars);
    if (ich.conv.some((v) => v != null)) { calc.conv = ich.conv; calc.base = ich.base; calc.spanA = ich.spanA; calc.spanB = ich.spanB; }

    const showMA = chartState.showMA && (tf === "day" || tf === "week" || tf === "month");
    window.MChart.draw($("#chart-canvas"), bars, tf, {
      calc, volume: true,
      showMA, showBB: chartState.showBB, showIchimoku: chartState.showIchi,
    });
    $("#chart-title").textContent = CHART_NAMES[code] + " · " + TF_LABEL[tf];

    // 지표 배지
    renderBadges(bars, closes, calc);
  }

  function renderBadges(bars, closes, calc) {
    const last = closes[closes.length - 1];
    const items = [];
    const tf = chartState.tf;

    // MA
    if (tf === "day" || tf === "week" || tf === "month") {
      for (const n of [5, 20, 60, 120, 240, 480]) {
        const arr = calc["ma" + n];
        if (!arr || arr[arr.length - 1] == null) continue;
        const v = arr[arr.length - 1];
        const above = last >= v;
        items.push({
          name: "이동평균 " + n + "일선",
          badge: above ? "🟢" : "🔴",
          text: "현재가 " + won(Math.round(last)) + "원은 " + n + "일선(" + won(Math.round(v)) + "원) " + (above ? "위 — 단기 순풍" : "아래 — 단기 역풍"),
        });
      }
    } else {
      items.push({ name: "이동평균선", badge: "🟡", text: "분봉 화면에서는 이동평균 배지를 일봉 이상에서 확인하세요" });
    }

    // 일목균형표
    if (tf === "day" || tf === "week" || tf === "month") {
      const { conv, base, spanA, spanB } = calc;
      if (conv && conv[conv.length - 1] != null) {
        const c1 = conv[conv.length - 1];
        const st = spanA && spanB && spanA[spanA.length - 1] != null ? (spanA[spanA.length - 1] + spanB[spanB.length - 1]) / 2 : null;
        const aboveCloud = st != null ? last > st : null;
        const bull = last >= c1 && (aboveCloud !== false);
        items.push({
          name: "일목균형표",
          badge: aboveCloud === null ? "🟡" : bull ? "🟢" : "🔴",
          text: "기준선 " + won(Math.round(c1)) + "원 " + (last >= c1 ? "상회" : "이탈") + (aboveCloud === null ? "" : aboveCloud ? ", 구름대 위 — 추세 양호" : ", 구름대 아래 — 추세 약세"),
        });
      }
    } else {
      items.push({ name: "일목균형표", badge: "🟡", text: "일봉 이상에서 확인하세요" });
    }

    // 볼린저
    if (calc.bbUp && calc.bbUp[calc.bbUp.length - 1] != null) {
      const u = calc.bbUp[calc.bbUp.length - 1], d = calc.bbDn[calc.bbDn.length - 1], m = calc.bbMid[calc.bbMid.length - 1];
      const pos = (last - d) / (u - d);
      const badge = pos > 0.95 ? "🔴" : pos < 0.05 ? "🟢" : "🟡";
      const txt = pos > 0.95 ? "상단 밴드 접근 — 단기 과열, 눌림 대기" : pos < 0.05 ? "하단 밴드 접근 — 단기 과매도, 반등 시도 구간" : "밴드 중심(" + won(Math.round(m)) + "원) 기준 " + Math.round(pos * 100) + "% 위치 — 방향 관찰";
      items.push({ name: "볼린저밴드(20,2)", badge, text: txt });
    }

    // DMI
    const tfBars = bars;
    if (tfBars.length > 40) {
      const d = window.IND.dmi(tfBars);
      const i = tfBars.length - 1;
      if (d.plusDI[i] != null && d.adx[i] != null) {
        const pdi = d.plusDI[i], mdi = d.minusDI[i], adx = d.adx[i];
        const strong = adx > 25;
        items.push({
          name: "DMI / ADX",
          badge: pdi > mdi ? "🟢" : "🔴",
          text: "+DI " + pdi.toFixed(1) + " vs -DI " + mdi.toFixed(1) + (pdi > mdi ? " (상승 우위)" : " (하락 우위)") + ", ADX " + adx.toFixed(1) + (strong ? " — 추세 힘이 있음" : " — 추세 약함(횡보 성향)"),
        });
      }
    }

    // CCI
    if (tfBars.length > 25) {
      const cc = window.IND.cci(tfBars);
      const v = cc[cc.length - 1];
      if (v != null) {
        items.push({
          name: "CCI(20)",
          badge: v > 100 ? "🔴" : v < -100 ? "🟢" : "🟡",
          text: "CCI " + v.toFixed(1) + (v > 100 ? " — 과열 구간, 차익실현 매물 주의" : v < -100 ? " — 과매도 구간, 반등 대기" : " — 중립 구간"),
        });
      }
    }

    // RSI
    if (closes.length > 20) {
      const r = window.IND.rsi(closes);
      const v = r[r.length - 1];
      if (v != null) {
        items.push({
          name: "RSI(14)",
          badge: v >= 70 ? "🔴" : v <= 30 ? "🟢" : "🟡",
          text: "RSI " + v.toFixed(1) + (v >= 70 ? " — 과열(70 이상)" : v <= 30 ? " — 과매도(30 이하)" : " — 중립 30~70"),
        });
      }
    }

    // MACD
    if (closes.length > 40) {
      const mc = window.IND.macd(closes);
      const i = closes.length - 1;
      if (mc.line[i] != null && mc.signal[i] != null) {
        const bull = mc.line[i] > mc.signal[i];
        const zero = mc.line[i] > 0;
        items.push({
          name: "MACD(12,26,9)",
          badge: bull ? "🟢" : "🔴",
          text: "MACD가 시그널 " + (bull ? "위(골든크로스 상태)" : "아래(데드크로스 상태)") + ", 0선 " + (zero ? "위 — 상승 모멘텀" : "아래 — 하락 모멘텀"),
        });
      }
    }

    // 거래량
    if (bars.length > 10) {
      const v5 = bars.slice(-5).reduce((s, b) => s + b[5], 0) / 5;
      const v20 = bars.slice(-20).reduce((s, b) => s + b[5], 0) / Math.min(20, bars.length);
      const hot = v5 > v20 * 1.5;
      items.push({
        name: "거래량",
        badge: hot ? "🟢" : "🟡",
        text: "최근 5일 평균 거래량이 20일 평균 대비 " + Math.round(v5 / v20 * 100) + "% — " + (hot ? "관심 집중, 수급 움직임 주목" : "평이한 수준"),
      });
    }

    // 수급
    const flow = D.flows[chartState.code];
    if (flow) {
      const bad = flow.sum20.frgn.startsWith("-") && flow.sum20.inst.startsWith("-");
      items.push({
        name: "외국인·기관 수급(20일)",
        badge: bad ? "🔴" : "🟢",
        text: "외국인 " + flow.sum20.frgn + " / 기관 " + flow.sum20.inst + " (최근 5일: 외국인 " + flow.sum5.frgn + ", 기관 " + flow.sum5.inst + ")",
      });
    }

    $("#ind-list").innerHTML = items.map((it) =>
      '<div class="ind-item"><span class="ind-badge">' + it.badge + '</span><b>' + it.name + '</b><p>' + it.text + '</p></div>'
    ).join("");
  }

  function buildChartSelectors() {
    const codes = Object.keys(TF_AVAIL);
    $("#sel-stock").innerHTML = codes.map((c) => '<option value="' + c + '"' + (c === chartState.code ? " selected" : "") + ">" + CHART_NAMES[c] + "</option>").join("");
    $("#sel-stock").addEventListener("change", (e) => {
      chartState.code = e.target.value;
      const avail = TF_AVAIL[chartState.code];
      if (!avail.includes(chartState.tf)) chartState.tf = avail[avail.length - 1];
      buildTFButtons();
      renderChart();
    });
    buildTFButtons();
    $("#btn-ma").addEventListener("click", (e) => { chartState.showMA = !chartState.showMA; e.target.classList.toggle("on", chartState.showMA); renderChart(); });
    $("#btn-bb").addEventListener("click", (e) => { chartState.showBB = !chartState.showBB; e.target.classList.toggle("on", chartState.showBB); renderChart(); });
    $("#btn-ichi").addEventListener("click", (e) => { chartState.showIchi = !chartState.showIchi; e.target.classList.toggle("on", chartState.showIchi); renderChart(); });
    $("#btn-ma").classList.add("on");
  }
  function buildTFButtons() {
    const avail = TF_AVAIL[chartState.code];
    $("#tf-buttons").innerHTML = ["min15", "min60", "day", "week", "month"].map((tf) =>
      '<button class="tf' + (chartState.tf === tf ? " on" : "") + '" data-tf="' + tf + '"' + (avail.includes(tf) ? "" : " disabled") + ">" + TF_LABEL[tf] + "</button>"
    ).join("");
    $$("#tf-buttons .tf").forEach((b) => b.addEventListener("click", () => {
      if (b.disabled) return;
      chartState.tf = b.dataset.tf;
      buildTFButtons();
      renderChart();
    }));
  }
  function resizeChart() { renderChart(); }
  window.addEventListener("resize", () => { if ($("#tab-chart").classList.contains("on")) resizeChart(); });

  /* ============================================================
   * 탭 4) 추천·수익률
   * ============================================================ */
  function renderRecs() {
    const R = D.recommendations;
    $("#rec-note-head").textContent = R.asOf;
    $("#rec-cards").innerHTML = R.items.map((r, i) =>
      '<div class="rec-card">' +
      '<h3>' + (i + 1) + '. ' + r.name + ' <small>' + r.code + ' · ' + r.market + '</small></h3>' +
      '<p class="rec-why">' + r.why + '</p>' +
      '<p class="rec-fun">📊 ' + r.fundamentals + '</p>' +
      '<p class="rec-risk">⚠️ 리스크: ' + r.risk + '</p>' +
      '</div>'
    ).join("");
    $("#rec-tbody").innerHTML = R.items.map((r) => {
      const ret = r.nowPrice && r.recPrice ? (r.nowPrice / r.recPrice - 1) * 100 : 0;
      const pfmt = (v) => v < 1000 ? v.toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : won(v);
      return '<tr><td>' + r.name + '</td><td>' + r.recDate + '</td><td>' + pfmt(r.recPrice) + '</td><td>' + pfmt(r.nowPrice) + '</td><td class="' + clsPct(ret) + '">' + pct(ret) + '</td></tr>';
    }).join("") +
    '<tr class="total"><td colspan="5">누적 평균 수익률: ' + pct(R.items.reduce((s, r) => s + (r.nowPrice / r.recPrice - 1) * 100, 0) / R.items.length) + ' (추천일 이후)</td></tr>';
    $("#rec-note").textContent = R.note;
  }

  /* ============================================================
   * 탭 5) Q&A
   * ============================================================ */
  const QA_KEY = "stock-mentor-qa-v1";
  function loadQA() { try { return JSON.parse(localStorage.getItem(QA_KEY)) || []; } catch (e) { return []; } }
  function saveQA(list) { localStorage.setItem(QA_KEY, JSON.stringify(list.slice(0, 50))); }

  function answerFor(q) {
    const t = q.toLowerCase();
    const has = (...ws) => ws.some((w) => t.includes(w));
    if (has("안녕", "하이", "하삼")) return "안녕하세요, 상봉 님 😊 아래에 궁금한 점을 적어두시면 다음 아침 업데이트 때 함께 확인해 드릴게요.";
    if (has("증안", "펀드", "시장안정")) return "증안펀드(증권시장안정펀드)는 11/30 금융위 '금융권 시장안정 긴급 점검회의'에서 ① 기존 약정 10조7,600억원의 출자금 납입을 30일부터 즉시 개시 ② 펀드 규모 추가 확대를 결정했습니다. 12/1부터 출자금 납입이 실제로 시작됐고, 시장에서는 5대 금융지주가 그룹별 최대 2조원까지 늘려 20조원대가 되는 시나리오를 거론합니다. 다만 증액 규모와 집행 조건은 비공개이고, iM증권 박상현 연구원은 20조원도 코스피 시총의 0.5% 수준이라 추세를 바꾸는 직접 동력보다 투매를 막는 심리적 안전판이라고 평가했습니다. 신한지주 같은 은행주에는 출자에 따른 CET1 부담이 변수입니다.";
    if (has("손절")) return "손절 원칙 요약(12/02 종가 기준) — 두산에너빌리티: 종가 48,700원으로 20일선 44,555원 위(+9.3%)입니다. 48,400원(12/02 저가)이 무너지면 5일선 45,680원까지 빠르게 열리고, 종가 44,555 아래면 '주의'로 낮춥니다. 42,400(손절선) 아래면 '매도(정리)', 40,900 아래는 잔여분 정리입니다. / 한국항공우주: 종가 108,900원으로 20일선 103,055원 위(+5.7%)입니다. 108,000원(12/02 저가) → 105,060(5일선) → 103,055 아래 종가면 축소 검토, 99,000(축소선) 아래면 축소 재개, 93,100 아래면 손절입니다. 기준은 장중 터치가 아니라 종가이고, 두 종목 모두 60일선(두산 64,155원·KAI 112,985원) 아래라 추세 전환은 아직입니다.";
    if (has("두산", "원전", "에너빌")) return "두산에너빌리티는 12/02 48,700원(+200, +0.41%)으로 마감했습니다(시 49,950·고 50,200·저 48,400·거래량 2,404,702주). 장중 +2.99%까지 올랐다가 상승분을 반납한, 이틀 연속 위꼬리입니다. 5일선 45,680원·20일선 44,555원 위(+9.3%), 60일선 64,155원 아래(-24.1%)입니다. 12/02 수급은 외국인 -39,377주(3거래일 연속 순매도)·기관 -185,069주였고, 5거래일 누적으로는 외국인 +550,289주(+217.7억)·기관 -95,169주(-48.2억)입니다. 12/03 08:20 NXT 프리마켓은 48,500원(-0.41%, 고 49,200, 거래량 13만5,146주)입니다. 11/30 공시한 남부발전 고양창릉복합 EPC 5,418억원(매출 대비 3.17%)으로 올해 가스복합 수주가 6건·4조3,700억원으로 늘었고, 3분기 영업이익 2,612억원(+90.6%)·수주잔고 26조 5,805억원이 재료입니다. 종가가 20일선 44,555원 위에서 유지되는지와 50,200원 돌파 여부가 판단 기준이고, 42,400원 아래로 되돌리면 정리 원칙이 다시 작동합니다. 자세한 진단은 '내 종목 진단' 탭에 있습니다.";
    if (has("항공", "방산", "kai", "케이에이")) return "한국항공우주는 12/02 108,900원(+600, +0.55%)으로 마감했습니다(시 109,000·고 110,800·저 108,000·거래량 187,999주). 5일선 105,060원·20일선 103,055원 위(+5.7%), 60일선 112,985원 아래(-3.6%)입니다. 12/02에는 외국인 +4,811주·기관 +6,134주로 양쪽이 함께 샀고, 방산 업종 평균(-0.76%)보다 강했습니다. 20거래일 누적으로는 외국인 -367.6억·기관 +675.1억으로 기관이 받치는 구도입니다. 12/03 08:20 프리마켓은 108,900원(보합, 거래량 1,080주)으로 호가가 얇습니다. 12/02 미국 쉴드(Shield AI)의 한국 방산사 자율비행·AI 협력 확대 보도, 현대차증권 BUY·목표 158,000원(11/30), 2031년까지 경남 1조5,000억 투자가 재료이고, 방산 4사 수주잔고 5.9% 감소와 연간 수주 목표 달성률 21.2%가 변수입니다. 오늘 종가 103,055원 사수와 110,800원 돌파 여부가 기준입니다.";
    if (has("엔비디아", "젠슨", "nvda")) return "엔비디아는 12/02(현지) -3.00% 내린 151.72달러로 마감하며 3거래일 상승을 끝냈습니다. 하원 중국특위·외교위 비공개 면담 뒤 위원장이 젠슨 황 CEO를 '중국에 매우 순진'하다고 비판하고 이달 국방수권법(NDAA)에 수출통제 조항을 넣으라고 촉구한 데다, 법무부가 AI 칩 밀수 수사와 관련해 소환장을 발부했다는 보도가 겹쳤습니다. 마벨 테크놀로지의 매출 전망 실망도 반도체 전반을 눌러 필라델피아 반도체지수는 9,626.80(-2.59%)입니다. 12/4 0시(한국시간) 상원 은행위 공개 청문회가 남아 있고, 대중 수출통제가 강화되면 국내 HBM 수요 전망에도 영향이 갑니다. 다만 같은 날 GE버노바 +1.94% 등 전력설비는 올라 데이터센터 전력 수요 기대는 유지됐습니다.";
    if (has("환율", "달러")) return "원/달러는 12/02 서울 외환시장에서 1,326.2원(+0.1원)에 주간 거래를 마쳤고, 12/03 08:20에는 1,325.8원입니다(달러인덱스 104.84). 5거래일 연속 상승장에서 외국인이 코스피 +9,541억을 사들이며 원화가 1,320원대를 지키고 있습니다. 다만 미 10년물이 5.076%로 5%대가 굳어지고 WTI가 87달러대에 있으면 원화가 밀릴 수 있어 1,330원대 진입 여부를 보십시오. JPM 같은 달러 자산의 원화 환산 수익에는 원화 강세가 불리합니다.";
    if (has("사도", "매수", "살까", "추가", "물타")) return "오늘 신호등은 '선별'입니다. 12/02 코스피는 +1.22%(5,348.86)로 5거래일 연속 올랐고, 두산에너빌리티(48,700원)·한국항공우주(108,900원)가 20일선(44,555·103,055) 위에 있으니 보유는 유지하십시오. 다만 새로 사는 것은 별개입니다 — ① 코스피 5거래일 +13.9%, 두산 5거래일 +21.8%로 20일선과 거리가 벌어짐 ② 두산은 외국인 3거래일 연속 순매도(-39,377주)이고 기관은 20거래일 -747억 ③ 간밤 미 반도체 -2.59%·엔비디아 -3.00% ④ 12/4 젠슨 황 청문회·미 고용보고서, 12/10 FOMC ⑤ 08:20 프리마켓은 두산 48,500원(-0.41%)·KAI 보합으로 힘이 빠진 상태. 48,400원(두산)·108,000원(KAI)이 지켜지는지와 외국인 순매수 재개를 확인한 뒤에 소량으로 검토하십시오.";
    if (has("사자", "주식 사자", "코인", "비트코인")) return "암호화폐는 이 앱이 다루는 범위가 아니고 변동성이 매우 큽니다. 오늘 증시 신호등은 '선별' — 코스피는 5,348.86(+1.22%)로 5거래일 연속 상승했고 두산 48,700원·KAI 108,900원이 20일선 위에 있습니다. 다만 간밤 미 반도체 -2.59%와 5거래일 +13.9% 급등 뒤라 추격 매수는 위험이 크니, 오늘 종가와 외국인 수급을 확인한 뒤 대응하십시오.";
    if (has("코스피", "시장", "증시", "장세")) return "코스피 5,348.86(+1.22%, 12/02), 코스닥 732.20(+0.07%)입니다. 코스피는 5,383.17로 출발해 장중 5,461.10까지 올랐다가 5,348.86에 마감했고, 11/26부터 5거래일 연속 상승(누적 +13.9%), 5,400선 재돌파는 11/13 이후 13거래일 만입니다. 수급은 외국인 +9,541억(4거래일 연속)·기관 -9,937억(3거래일 연속 매도)·개인 -8,464억이고, 외국인 순매수 1·2위가 SK하이닉스(+3,613억)·삼성전자(+2,414억)로 반도체에 집중됐습니다. 간밤 미장은 다우 +0.63%(7거래일 연속)·나스닥 -0.45%·반도체 -2.59%로 갈렸습니다. 오늘은 ① 반도체 수출주가 미 반도체 약세를 얼마나 반영하는지 ② 외국인 전기·전자 순매수 지속 여부 ③ 두 종목의 20일선 유지가 관전 포인트입니다.";
    if (has("금리", "fomc", "연준")) return "미 10년물은 12/02 5.076%로 0.022%p 올라 5%대에 머물고 있습니다. 11월 민간고용이 7만6,000명 늘어 지표는 견조하고 유가도 WTI 87.36달러로 높은 수준입니다. CME 페드워치 기준 12월 25bp 인상은 100% 반영, 2027년 1월 추가 인상 확률은 64%입니다. 한은은 11/26 기준금리를 3.00%→3.25%로 인상했고(5대2), 11월 소비자물가는 2.7%(근원 2.9%)입니다. 남은 일정은 12/4 밤 10시30분 미 11월 고용보고서, 12/10 새벽 4시 FOMC 결과입니다.";
    return null;
  }

  function renderQA() {
    const list = loadQA();
    $("#qa-list").innerHTML = list.length
      ? list.map((it, i) =>
        '<div class="qa-item"><div class="qa-q"><span>❓</span><b>' + esc(it.q) + '</b><button class="qa-del" data-i="' + i + '" aria-label="삭제">🗑️</button></div>' +
        '<div class="qa-a">' + esc(it.a) + '</div><div class="qa-date">' + it.d + '</div></div>'
      ).join("")
      : '<div class="qa-empty">아직 질문이 없습니다. 궁금한 점을 적어 등록해 보세요.<br>예: "두산에너빌리티 손절선 얼마야?"</div>';
    $$("#qa-list .qa-del").forEach((b) => b.addEventListener("click", () => {
      const list2 = loadQA(); list2.splice(+b.dataset.i, 1); saveQA(list2); renderQA();
    }));
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  function initQA() {
    $("#qa-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = $("#qa-input");
      const q = inp.value.trim();
      if (!q) return;
      const a = answerFor(q) ||
        "좋은 질문입니다. 이 앱은 증시 브리핑·보유 종목 진단·지표 확인·추천 성과를 매일 아침 업데이트해 드립니다. 질문을 남겨두시면 다음 업데이트 때 확인해 답해 드릴게요. (매매 판단과 책임은 투자자 본인에게 있습니다)";
      const list = loadQA();
      list.unshift({ q, a, d: new Date().toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" }) });
      saveQA(list);
      inp.value = "";
      renderQA();
    });
    $("#qa-notice").textContent = "📌 " + D.qaDefaults.morningNotice;
    $("#qa-disclaimer").textContent = "⚠️ " + D.qaDefaults.disclaimer;
    renderQA();
  }

  /* ---------- init ---------- */
  renderBriefing();
  renderDiagnosis();
  buildChartSelectors();
  renderChart();
  renderRecs();
  initQA();
  $("#build-date").textContent = D.meta.generatedAt + " · " + D.meta.asOf + " · " + D.meta.buildNote;
})();
