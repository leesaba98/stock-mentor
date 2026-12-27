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
    ).join("") + (D.meta.sourceNote ? '<li class="src">' + D.meta.sourceNote + "</li>" : "");
  }

  /* ============================================================
   * 탭 2) 내 종목 진단
   * ============================================================ */
  function renderDiagnosis() {
    const wrap = $("#stock-cards");
    wrap.innerHTML = Object.values(D.stocks).map((s) => {
      const [label, cls] = badge5(s.opinion5Level);
      const dir = s.chgPct > 0 ? "▲" : s.chgPct < 0 ? "▼" : "–";
      return (
        '<section class="stock-card" data-code="' + s.code + '">' +
        '<header class="sc-head">' +
        '<div><h3>' + s.name + ' <small>' + s.code + ' · ' + s.market + '</small></h3>' +
        '<div class="sc-price">' + won(s.price) + '원 <span class="' + clsPct(s.chgPct) + '">' + dir + " " + won(Math.abs(s.chg)) + " (" + pct(s.chgPct) + ')</span></div>' +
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
    if (has("손절")) return "손절 원칙 요약(12/28 개장 전·12/24 종가·08:23 프리마켓 기준) — 두산에너빌리티: 12/24 종가 54,900원(-1.79%)으로 5일선 53,000원·20일선 49,870원 위, 60일선 54,730원 위(+0.3%)를 간신히 지켰고, 12/28 08:23 NXT 프리마켓은 55,100원(+0.36%, 60일선 위 +0.7%)입니다. 56,800원(12/24 고가)→57,700원(12/23 고가) 위 종가면 60,000원 → 74,000원이 다음 목표고, 54,730원(60일선) 아래 종가면 회복 실패, 53,000원(5일선) 아래 종가면 위쪽 검토 중단, 49,870원(20일선) 아래 종가면 '주의', 38,000원(52주 최저) 아래면 '매도(정리)'입니다. / 한국항공우주: 12/24 종가 108,300원(-1.01%)으로 5일선 104,040원·20일선 104,880원·60일선 106,362원 위(+1.8%)를 유지했고, 12/28 08:23 프리마켓은 108,800원(+0.46%, 장 초반 110,700원 터치 뒤 108,800원, 60일선 위 +2.3%)입니다. 110,900원(12/23 고가)→112,800원(12/24 고가) 위 종가면 115,700원 → 120,000원, 106,362원(60일선) 아래 종가면 이탈, 104,880원(20일선) 아래 종가면 반등 실패, 104,040원(5일선) 아래면 93,000원(52주 최저) 시험, 93,000원 아래면 손절입니다. 기준은 장중 터치가 아니라 종가입니다. 오늘 12/28은 배당 막차·양도세 기준일이고 내일(12/29) 배당락(약 -60p 추정), 1월 인상 확률 85%·미 10년물 5.028%·수출통제법 1/1 자동 발효를 감안해 갭 추격 매수는 피하십시오.";
    if (has("두산", "원전", "에너빌")) return "두산에너빌리티는 12/24 54,900원(-1,000, -1.79%)으로 마감했습니다(시 56,000·고 56,800·저 54,300·거래량 2,074,862주). 5일선 53,000원 위(+3.6%), 20일선 49,870원 위(+10.1%), 60일선 54,730원 위(+0.3%)입니다. 12/28 08:23 NXT 프리마켓은 55,100원(+200원, +0.36%; 시 55,500·고 55,800·저 55,000·거래량 332,461주)으로 60일선 54,730원 위(+0.7%)를 이어가고 있습니다. 12/24 수급은 외국인 -489,806주(약 -268.9억, 하루 만에 순매도 전환)·기관 +118,617주(약 +65.1억, 9거래일 연속 순매수)로, 5거래일 외국인 -15,528주(-5.8억)·기관 +1,766,374주(+951.1억), 20거래일 외국인 -1,686,249주(-836.3억)·기관 +1,572,613주(+866.5억)입니다. 외국인 보유율 21.56%. 주말 매일경제 단독(12/27)에 따르면 미국 텍사스 엔시날 6.5GW AI 발전소(총사업비 223억달러) 3·4단계(2031~32년 가동)에 두산 증기터빈이 들어가는 방향으로 막판 협상 중입니다(1·2단계는 납기 어려움, 가스터빈은 GE버노바). 기존 재료 ① 남부발전 용인복합 3·4호기 가스터빈 우선협상대상자(본계약 내년 1월, 3,000억원대, 6기 전부면 1조원+) ② 무보 창원 가스터빈 AI 스마트팩토리 6,000만 유로(약 866억원) 지원 ③ EU 체코 두코바니 원전 지원 승인도 유효합니다. 56,800원→57,700원 위 종가면 60,000원→74,000원이 다음 목표이고, 54,730원(60일선) 아래 종가면 회복 실패, 53,000원(5일선) 아래 종가면 위쪽 검토 중단, 49,870원(20일선) 아래 종가면 '주의'입니다. 자세한 진단은 '내 종목 진단' 탭에 있습니다.";
    if (has("항공", "방산", "kai", "케이에이")) return "한국항공우주는 12/24 108,300원(-1,100, -1.01%)으로 마감했습니다(시 110,600·고 112,800·저 108,200·거래량 158,592주). 5일선 104,040원 위(+4.1%), 20일선 104,880원 위(+3.3%), 60일선 106,362원 위(+1.8%)이고 52주 최고(215,500) 대비 -49.7%입니다. 12/28 08:23 NXT 프리마켓은 108,800원(+500원, +0.46%; 시 110,000·고 110,700·저 108,200·거래량 3,310주)으로 60일선 위(+2.3%)를 유지 중입니다. 12/24 수급은 외국인 -15,385주(약 -16.7억, 3거래일 연속 순매도)·기관 +25,285주(약 +27.4억, 4거래일 연속 순매수)입니다(5거래일 외국인 -108,233주·기관 +254,640주). 파이낸셜뉴스(12/24)에 따르면 KAI는 내년 동남아·중동 수출 공략에 나서 4월 말레이시아 LIMA(166㎡)·필리핀 마닐라(162㎡)·UAE 두바이(155㎡) 등 해외 16건 전시를 준비하고 필리핀에서 KF-21·FA-50 성능개량을 부각할 계획입니다. 12/24 DART에는 김종출 대표이사가 12/23 장내매수한 100주(99,900원, 보유 300주) 공시가 올라왔고, 12/16 공시로 결산 배당기준일을 2027년 이사회 결의로 미뤘습니다(12/28 배당 막차 대상 아님). 110,900원→112,800원 위 종가면 115,700원→120,000원을 보고, 106,362원(60일선) 아래 종가면 이탈, 104,880원(20일선) 아래 종가면 반등 실패, 104,040원(5일선) 아래면 93,000원(52주 최저) 시험, 93,000원 아래면 손절입니다.";
    if (has("삼성", "모덱서스", "하만")) return "삼성전자는 12/24 183,700원(+2,900, +1.60%)으로 마감했습니다(시 184,100·고 185,000·저 181,600·거래량 11,735,250주). 기관 +3,004,961주(+5,520.1억, 4거래일 연속 — 기관 순매수 1위)가 매수했지만 외국인은 -520,470주(-956.1억)로 하루 만에 순매도로 돌아섰습니다. 5거래일 외국인 -422.5만주(-7,683.3억)·기관 +733.8만주(+1조3,503.8억), 20거래일 외국인 -1,281.9만주(-2조989.7억)·기관 +1,229.7만주(+2조2,498.3억)입니다. 5일선 181,420원 부근, 20일선 183,715원 아래, 60일선 206,508원 아래입니다. 12/28 08:23 KST NXT 프리마켓은 181,700원(-2,000원, -1.09%; 시 183,700·고 184,100·저 181,200)으로 약세입니다. 외국인 보유율 45.55%. 추천가 206,000원 대비 12/24 종가 -10.83%, 프리마켓 기준 -11.80%입니다. 12/31 결산배당 기준일을 유지해 오늘 12/28(월)이 마지막 매수일이고 내일 12/29이 배당락일이며, 트럼프 대통령의 '수출통제 현대화법' 서명 거부(거부권 미행사, 2027-01-01 자동 발효)와 중국 보복 경고는 부담입니다.";
    if (has("엔비디아", "젠슨", "nvda")) return "엔비디아 같은 해외 개별 종목의 실시간 시세는 이 앱의 자동 갱신 대상이 아닙니다(앱은 코스피·코스닥·나스닥·S&P500·필라델피아 반도체 지수와 보유·추천 종목을 다룹니다). 12/24 밤 뉴욕 조기 폐장에서 엔비디아는 +0.72% 올랐고(장중 2% 가까이 상승), 필라델피아 반도체는 -0.90%(9,743.25), 3대 지수는 다우 +0.86%·S&P500 +0.71%·나스닥 +0.63%였습니다. 12/25 성탄절 휴장 뒤 12/27(현지) 트럼프 대통령이 '수출통제 현대화법(S.6088)'에 서명하지 않겠다면서 거부권도 행사하지 않아 2027-01-01 자동 발효가 예정됐고(고성능 AI 칩 대중 수출 금지, 수출 허가 15일 전 의회 통보, 장비·클라우드 우회 통제), 중국은 '단호한 대응'을 경고했습니다. 12/28 08:14 KST 뉴욕 지수선물은 S&P500 선물 -0.25%·나스닥100 선물 -0.45%로 소폭 약세입니다. 미 10년물 5.028%·1월 인상 확률 85%·중국 보복 우려가 남아 있어 반도체 개별주는 12/28 개장 뒤 종가를 확인하고 대응하십시오.";
    if (has("환율", "달러")) return "원/달러는 12/24 서울 외환시장 주간거래(15:30 기준) 종가 1,335.40원(-3.50원)이고, 12/28 08:24 KST 역외 시세는 1,333.17원으로 원화가 소폭 강해졌습니다. 달러인덱스는 106.15(12/24 106.06)이고 미 10년물 5.028%·1월 인상 확률 85%·근원 PCE 3.4%로 달러는 강세 압력을 받고 있습니다. 원화 약세는 외국인 입장에서 국내 주식 환차손 부담이 되어 수급 회복을 늦출 수 있고, JPM 같은 달러 자산의 원화 환산 수익에는 환율이 높을수록 유리합니다.";
    if (has("사도", "매수", "살까", "추가", "물타")) return "오늘(12/28 월) 신호등은 '선별(selective)'입니다. 12/25 성탄절 휴장·주말을 지나 오늘 재개장하며, 직전 12/24 코스피는 +0.44%(5,246.43)로 이틀 연속 올랐고(기관 +1조5,442억), 뉴욕은 다우 +0.86%·S&P500 +0.71%·나스닥 +0.63%로 2거래일 연속 상승했습니다. 다만 주말 사이 트럼프 대통령이 '수출통제 현대화법'에 서명을 거부(거부권 미행사, 1/1 자동 발효)해 반도체 부담이 이어지고, 12/28 08:23 프리마켓에서 삼성전자 -1.09%(181,700원)·신한지주 -0.12%(85,900원) vs 두산에너빌리티 +0.36%(55,100원)·KAI +0.46%(108,800원)로 엇갈립니다. 오늘은 배당 막차·양도세 매도 기준일이고 내일(12/29)이 배당락일(약 -60p 추정)입니다. 새로 사는 것은 ① 두산 54,730원(60일선) 위 유지 + 56,800원→57,700원 위 종가 ② KAI 106,362원(60일선) 위 유지 + 110,900원→112,800원 위 종가 ③ 외국인 수급의 순매수 복귀 ④ 코스피 5,230.48(12/24 저가) 지지가 확인된 뒤 소량으로 하십시오. 개장 갭 추격은 피하십시오.";
    if (has("사자", "주식 사자", "코인", "비트코인")) return "암호화폐는 이 앱이 다루는 범위가 아니고 변동성이 매우 큽니다. 오늘 증시 신호등은 '선별'입니다 — 직전 12/24 코스피 +0.44%(5,246.43), 기관 +1조5,442억, 두산 -1.79%·KAI -1.01%였으나 12/28 08:23 프리마켓에서 두산 +0.36%(55,100원)·KAI +0.46%(108,800원)로 60일선 위에서 출발합니다. 다만 트럼프의 '수출통제 현대화법' 서명 거부(1/1 자동 발효)·중국 보복 경고, 12/24 필라델피아 반도체 -0.90%, 뉴욕 지수선물 약세, 12/29 배당락, 근원 PCE 3.4%·미 10년물 5.028%·1월 인상 확률 85%가 부담입니다. 12/28 개장 갭을 추격하지 말고 종가 확인 뒤 소량으로 접근하십시오.";
    if (has("코스피", "시장", "증시", "장세")) return "코스피 5,246.43(+0.44%, 12/24), 코스닥 737.23(-0.45%)입니다. 12/25 성탄절 휴장·주말을 지나 12/28(월) 재개장합니다. 12/24 코스피는 5,293.32로 출발해 장중 5,297.60까지 올랐다가 5,230.48까지 밀린 뒤 장 막판 일부 만회했습니다(5일선 5,217·20일선 5,209 위). 수급은 기관 +1조5,442억(금융투자 +6,003·사모 +5,568·투신 +2,717)·개인 -1조1,824억·외국인 -3,930억이고, 코스피200 선물 외국인은 -2,470억입니다. 거래대금은 유가증권 10조3,798억원·코스닥 7조1,117억원입니다. 간밤(12/24) 미 3대 지수는 상승(다우 +0.86%·S&P500 +0.71%·나스닥 +0.63%), SOX -0.90%, 미 10년물 5.028%, WTI 80.93달러였고, 주말 사이 WTI는 80.39달러로 하락, 원/달러 역외 1,333.17원, 뉴욕 지수선물은 소폭 약세(S&P500 선물 -0.25%)입니다. 12/28 관전 포인트는 ① 오늘 배당 막차·양도세 매도 공방과 12/29 배당락(약 -60p 추정) ② 코스피 5,230.48 지지 ③ 외국인 수급 회복 ④ 두산 54,730원·KAI 106,362원(60일선) 위 종가 유지입니다.";
    if (has("금리", "fomc", "연준")) return "연준은 9월과 12/9(현지) FOMC에서 연속 인상해 기준금리를 4.00~4.25%로 유지하고 내년 두 차례 추가 인상을 시사했습니다. 12/24 미 10년물은 5.028%로 전일과 같았고(보합, 장중 5.018~5.036%), 2년물 4.86%·30년물 5.43%입니다. 11월 PCE는 전년비 +3.8%(예상 3.7%), 근원 PCE는 +3.4%로 2023년 11월 이후 3년 만에 최고였고, 3분기 GDP 확정치는 +4.3%, 신규 실업수당은 18만1,000건이었습니다. CME 페드워치 기준 1월 0.25%p 인상 확률은 85%입니다. 12월 FOMC 의사록은 12/31 04:00 KST에 공개됩니다. 금리는 은행(NIM)에는 우호적이지만 성장주·반도체 밸류에이션에는 부담입니다.";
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
