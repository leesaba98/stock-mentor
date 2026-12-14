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
    '<li class="src">출처: 한국거래소 정규장 종가(12/14) · 지수는 네이버 금융 fchart · 종목 종가는 KRX(Yahoo)·Ensemble ML agilkg·네이버 현재가로 교차 확인(네이버 fchart·integration은 넥스트레이드 애프터마켓 반영, 12/14 애프터마켓 48,250원과 구분) · 프리마켓은 네이버 NXT 실체결(12/15 08:18) · 미장은 연합뉴스·CNBC·로이터·머니투데이(12/15 새벽) · 오라클 실적은 오라클 IR·CNBC·아주경제(12/15) · 국내 마감시황은 연합뉴스·아주경제·뉴시스·서울신문(12/14) · 루마니아 SMR은 SNN 공시(12/09)·랑펀미디어·신한투자증권 · KAI는 뉴스핌·머니투데이·미디어펜(12/14)</li>';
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
    if (has("손절")) return "손절 원칙 요약(12/14 종가 기준) — 두산에너빌리티: 종가 48,600원으로 20일선 46,038원 위(+5.6%)를 지켰지만 5일선 49,170원 아래(-1.2%)입니다. 47,850(12/14 저가) 아래 종가면 20일선 46,038 시험, 46,038 아래 종가면 '주의', 43,900(11/27 종가) 아래면 38,000(52주 최저)을 보고, 38,000 아래면 '매도(정리)'입니다. / 한국항공우주: 종가 101,500원으로 5일선 104,980·20일선 104,100·60일선 110,087 모두 아래입니다. 104,100(20일선) 위 종가 회복이 1차 확인이고, 100,300(12/14 저가) 아래 종가면 99,000(축소선), 99,000 아래면 '1차 축소', 93,000(52주 최저) 아래면 손절입니다. 기준은 장중 터치가 아니라 종가이고, 두 종목 모두 60일선(두산 59,139원·KAI 110,087원) 아래라 추세 전환은 아직입니다. 오늘(12/15)은 밤사이 미 반도체 -3.1%·은행주 급락으로 하락 출발이 예상되므로, 하락을 추격 매도로 바꾸지도 반등을 추격 매수로 바꾸지도 마십시오.";
    if (has("두산", "원전", "에너빌")) return "두산에너빌리티는 12/14 48,600원(+850, +1.78%)으로 마감했습니다(시 48,450·고 49,000·저 47,850·거래량 1,280,579주). 5일선 49,170원 아래(-1.2%), 20일선 46,038원 위(+5.6%), 60일선 59,139원 아래(-17.8%)입니다. 12/14 수급은 외국인 -4,772주(5거래일 연속 매도)·기관 +10,003주(하루 순매수)로, 5거래일 외국인 -541,880주(-268.3억)·기관 -505,520주(-248.0억), 20거래일 외국인 -802,468주(-435.2억)·기관 -1,111,213주(-500.1억)입니다. 오늘 08:18 NXT 프리마켓은 48,250원(-0.72%, 거래량 66,509주)으로 5일선 아래입니다. 기준은 47,850원(12/14 저가)과 46,038원(20일선)이고, 종가로 49,170원(5일선)을 회복하고 49,950원(12/10 종가)을 넘어야 51,400원(12/10 고가)을 말할 수 있습니다. 새 위험은 루마니아입니다 — SNN이 12/9 도이체슈티 SMR에서 뉴스케일 대체 미국 파트너를 다시 고르기로 했고(최소 2년 지연 가능성), 신한투자증권은 12/14 두산의 10월 계약이 뉴스케일 첫 상업용 SMR 상부 원자로 기자재 범위라며 루마니아향 후속 수주 가시성이 낮아졌다고 평가했습니다. 다만 체코 두코바니 주기기 약 5조6,000억원 계약은 시공사 재선정과 별개로 유지됩니다. 자세한 진단은 '내 종목 진단' 탭에 있습니다.";
    if (has("항공", "방산", "kai", "케이에이")) return "한국항공우주는 12/14 101,500원(보합)으로 마감했습니다(시 102,400·고 104,000·저 100,300·거래량 166,914주). 5일선 104,980원(-3.3%)·20일선 104,100원(-2.5%)·60일선 110,087원(-7.8%) 모두 아래이고 52주 최고(215,500) 대비 -52.9%입니다. 12/14는 외국인 -13,746주(2거래일 연속 매도)·기관 +1,359주였고, 5거래일 외국인 +163,508주(+171.1억)·기관 -247,781주(-259.2억)입니다. 오늘 08:18 프리마켓은 100,900원(-0.59%)으로 아직 20일선 아래입니다. 재료는 12/14 항공전자 CMMI 레벨5 5회 연속 획득(2014년 이후)과 인도 공군 고등훈련기 150대(약 8조원) RFI 마감(정식 RFP는 2027년 12월 예상)입니다. 다만 양산 수주가 없고 1~3분기 누적 수주는 연간 목표의 21.2%, 부채비율 456%입니다. 종가로 104,100원(20일선)을 회복하는지가 오늘의 기준입니다.";
    if (has("삼성", "모덱서스", "하만")) return "삼성전자는 12/14 175,500원(-400, -0.23%)으로 마감했습니다(시 179,700·고 180,300·저 174,800·거래량 15,354,220주). 외국인 -5,389,092주·기관 +2,002,468주로, 코스피가 1.32% 반등한 날 외국인 매도(-9,598억)가 삼성전자에 집중됐습니다. 5거래일 외국인은 -1,198.9만주(-2조1,206억)입니다. 5일선 181,000원·20일선 186,000원·60일선 218,000원 모두 아래입니다. 오늘 08:18 프리마켓은 173,600원(-1.08%, 거래량 61만9,652주)으로 밤사이 미 반도체 -3.07%·엔비디아 19개월 최저를 반영하고 있습니다. 중기 재료는 12/9 확정 공시한 모덱서스 솔루션스 인수입니다 — 미국 데이터센터 냉각·공조(HVAC) 업체 지분 100%를 144억6,000만 달러(약 19조200억원)에 현금 취득하며, 2017년 하만(80억달러)을 넘는 역대 최대 M&A이고 2027년 3분기 종결 예정입니다. 추천 트래커 기준가 206,000원 대비 -14.81%입니다.";
    if (has("엔비디아", "젠슨", "nvda")) return "엔비디아는 12/14 123.60달러(-3.07%)로 마감해 지난해 5월 이후 19개월 만의 최저가를 기록했고 시가총액이 3조달러 아래로 내려갔습니다. 젠슨 황 CEO와 중국 정보기관 연루 의혹 기술기업 경영자의 관계가 알려진 뒤 수출통제 의문이 가라앉지 않은 데다, 12/9(현지) 10-Q에서 네오클라우드 파트너의 자금조달 난항과 파트너 금융보증 익스포저 1,180억달러·내부통제 취약점·당국 조사 가능성을 처음 공시한 것이 부담입니다. 같은 날 밤 필라델피아 반도체는 -3.07%(8,886.08)로, 장중 9,385까지 올랐다가 밀렸습니다. 인텔 -5.11%·퀄컴 -4.69%·Arm -3.22%·AMD -2.80%·SK하이닉스 ADR -3.66%·마이크론 -2.26%가 동반 하락했습니다. 다음 확인 지점은 17일 러트닉 상무장관 상원 증언, 18일 마이크론 실적, 15일 밤 미 11월 PPI입니다.";
    if (has("환율", "달러")) return "원/달러는 12/14 서울 외환시장 종가 1,322.30원(-5.4원)입니다. 12/11 주간 종가 1,327.7원에서 1,320원대로 내려왔습니다. 미 10년물은 4.859%(-2.4bp), 30년물은 5.23%대로 8월 말 이후 최저이고, 금은 현물 3,661~3,663달러(-1.8%)·COMEX 2월물 3,689.60달러(-1.45%)로 급락했습니다 — 달러인덱스가 21개월 최고 수준 근처에 머문 것이 금을 눌렀습니다. 한·미 금리차는 상단 기준 1.00%p로 원화의 구조적 약세 압력은 남아 있습니다. JPM 같은 달러 자산의 원화 환산 수익에는 환율이 높을수록 유리하지만, 달러 강세가 위험자산 회피의 신호일 때는 함께 보십시오.";
    if (has("사도", "매수", "살까", "추가", "물타")) return "오늘 신호등은 '선별(selective)'입니다. 12/14 국장은 저가매수와 유가·금리 하락에 코스피 +1.32%(5,131.24)로 반등하며 20일선 5,103을 되찾았지만, 그 밤 뉴욕은 상승분을 모두 반납했습니다(나스닥 -1.18%, 필라델피아 반도체 -3.07%). 다만 장 마감 뒤 오라클이 매출 +38%·조정EPS 2.04달러로 예상치를 넘고 3분기 가이던스도 웃돌아 시간외에서 3.6~6% 올랐습니다. 오늘 08:18 프리마켓은 두산 48,250원(-0.72%)·KAI 100,900원(-0.59%)·삼성전자 173,600원(-1.08%)이고 코스피200 야간선물은 -0.93%로 하락 출발이 예상됩니다. 새로 사는 것은 ① 시초가 하락을 추격 매수로 바꾸지 말고 오전 10시 이후 종가 방향 ② 외국인 순매수 전환 ③ 두산 20일선 46,038원·KAI 20일선 104,100원 종가 사수 ④ 코스피 20일선 5,103 유지가 확인된 뒤에 소량으로 하십시오. 오늘 SK하이닉스 자사주 매입이 끝나 하루 8,000~9,000억원 매수 공백이 생기고, 밤에 미 11월 PPI가 나옵니다.";
    if (has("사자", "주식 사자", "코인", "비트코인")) return "암호화폐는 이 앱이 다루는 범위가 아니고 변동성이 매우 큽니다. 오늘 증시 신호등은 '선별'입니다 — 12/14 코스피는 +1.32%(5,131.24)로 반등했지만 밤사이 미장이 1%대 하락(나스닥 -1.18%, 필라델피아 반도체 -3.07%)했고, 오라클 호실적만 시간외에서 나왔습니다. 12/15 08:18 프리마켓은 두산 48,250원(-0.72%)·KAI 100,900원(-0.59%)·삼성전자 173,600원(-1.08%)입니다. SK하이닉스 자사주 매입 종료(15일)와 밤 미 11월 PPI, 18일 마이크론 실적 전에는 확인 전 추격이 위험이 큽니다.";
    if (has("코스피", "시장", "증시", "장세")) return "코스피 5,131.24(+1.32%, 12/14), 코스닥 734.17(+3.71%)입니다. 코스피는 5,163.16(+1.95%)으로 출발해 장중 5,192.72(+2.54%)까지 올랐다가 5,115.62까지 밀렸고, 종가는 고점보다 61.48포인트 낮았습니다. 수급은 외국인 -9,652억(7거래일 연속, 누적 약 8조8,800억)·개인 -3,915억 vs 기관 +4,185억·기타법인 +9,382억(SK하이닉스 자사주)이고 프로그램은 +1,137억, 거래대금은 12조1,756억원입니다. 상승 640·하락 231·보합 38이었습니다. 같은 날 밤 미장은 다우 -1.01%·S&amp;P500 -1.15%(7,000선 붕괴)·나스닥 -1.18%·필라델피아 반도체 -3.07%로 밀렸지만, 오라클이 장 마감 뒤 호실적(매출 +38%·클라우드 +80%)을 내고 시간외에서 3.6~6% 올랐습니다. 코스피200 야간선물은 -0.93%(771.90), MSCI Korea ETF는 -2.05%입니다. 오늘은 ① 코스피 20일선 5,103을 종가로 지키는지 ② SK하이닉스 자사주 종료 뒤 수급 공백 ③ 두산 46,038원·KAI 104,100원(각 20일선) 종가가 관전 포인트입니다.";
    if (has("금리", "fomc", "연준")) return "연준은 12/9(현지) FOMC에서 기준금리를 3.75~4.00%에서 4.00~4.25%로 0.25%p 인상했습니다(12-0 만장일치). 점도표는 내년 말 중간값을 4.1%에서 4.6%로 높여 두 차례 추가 인상을 시사했습니다(18명 중 17명이 2회 이상). 12/10 발표된 미 11월 CPI는 전월비 -0.1%·전년비 +3.7%, 근원 +0.2%·+2.9%로 예상에 부합했지만 에너지(-4.6%)가 끌어내린 것이고 식품·주거비는 계속 올랐습니다. 미 10년물은 12/11 4.897%에서 12/14 4.859%(-2.4bp)로 더 내렸고, 30년물은 5.23%대로 8월 말 이후 종가 기준 최저입니다 — 위험자산 회피로 자금이 국채로 몰렸습니다. VIX는 24.61(+5.85%)로 20선 위에 남았습니다. 다음 분기점은 15일 밤 미 11월 PPI(전년비 5.8% 예상), 17일 러트닉 상무장관 상원 증언·ECB·영란은행, 18일 일본은행·마이크론 실적·미 선물옵션 동시만기입니다.";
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
