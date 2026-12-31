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
    if (has("손절")) return "손절 원칙 요약(12/30 폐장 종가 기준, 12/31~1/3 휴장·1/4 10:00 개장) — 두산에너빌리티: 12/30 종가 55,800원(-0.18%)으로 5일선 55,160원·20일선 51,160원·60일선 53,387원 위(+4.5%)입니다. 53,387원(60일선) 위 유지가 기준이고, 56,100원(12/29·30 고가)→57,700원(12/23 고가) 위 종가면 60,000원 → 74,000원이 다음 목표입니다. 53,387원 아래 종가면 53,300원(12/28 종가) 시험, 51,160원(20일선) 아래 종가면 '주의', 38,400원(52주 최저) 아래면 '매도(정리)'입니다. / 한국항공우주: 12/30 종가 111,300원(-1.94%)으로 5일선 109,780원·20일선 105,565원·60일선 105,435원 위(+5.6%)입니다. 114,500원(12/29·30 고가)→115,700원(12월 초 고점) 위 종가면 120,000원, 110,200원(12/30 저가) 아래면 105,565원(20일선)·105,435원(60일선) 시험, 105,435원 아래 종가면 이탈, 93,100원(52주 최저) 아래면 손절입니다. 기준은 장중 터치가 아니라 종가입니다. 오늘 1/1은 신정 휴장이고 간밤 뉴욕은 이란 추가 공습 검토 보도에 유가가 급등(WTI 80.87달러 +5.91%)하고 미 10년물 5.20%·나스닥 -0.96%·SOX -1.60%로 4거래일 연속 하락했습니다. 1/4(월) 10:00 개장 갭 추격 매수는 피하십시오.";
    if (has("두산", "원전", "에너빌")) return "두산에너빌리티는 12/30 55,800원(-100원, -0.18%)으로 2026년을 마감했고 12/31~1/3 휴장으로 이 종가가 유지 중입니다(시 55,300·고 56,100·저 54,800·거래량 KRX 정규장 1,367,814주). 5일선 55,160원·20일선 51,160원·60일선 53,387원 위(60일선 +4.5%)이고 52주 최고(139,200) 대비 -59.9%입니다. 12/30 수급은 외국인 -77,088주(약 -43.0억, 2거래일 연속 매수 뒤 순매도 전환)·기관 -4,018주(약 -2.2억, 11거래일 연속 매수 종료), 개인 +75,473주(+42.0억)입니다. 5거래일 외국인 +292,937주(+164.3억)·기관 +1,380,540주(+768.0억) 순매수, 20거래일 외국인 -1,709,164주(-807.0억)·기관 +1,849,821주(+1,024.0억)입니다. 외국인 보유율 21.55%. 12/31~1/1 DART 신규 공시는 없었고 텍사스 엔시날 3·4단계 증기터빈은 협상 단계(미체결, 1분기 계약 일정)입니다. 더트래커(12/31)는 가스터빈 7기(3월)·스팀터빈 4기(5월) 수주와 3분기 누적 에너지 신규수주 9조9,990억원(+85.5%)을 정리했습니다. 60일선 53,387원 위 유지가 기준이고 56,100원(12/29·30 고가) 위 종가면 57,700원→60,000원을 보고, 53,387원 아래 종가면 53,300원→51,160원(20일선) 시험, 20일선 아래면 '주의'입니다. 자세한 진단은 '내 종목 진단' 탭에 있습니다.";
    if (has("항공", "방산", "kai", "케이에이")) return "한국항공우주는 12/30 111,300원(-2,200원, -1.94%)으로 마감했고 12/31~1/3 휴장으로 이 종가가 유지 중입니다(시 112,300·고 114,500·저 110,200·거래량 KRX 정규장 192,935주). 5일선 109,780원·20일선 105,565원·60일선 105,435원 위(+5.6%)이고 52주 최고(215,500) 대비 -48.4%입니다. 12/30 수급은 기관 +13,987주(약 +15.6억, 7거래일 연속 순매수)·외국인 -38,290주(약 -42.6억, 2거래일 연속 순매도)입니다(5거래일 외국인 -133,460주·기관 +261,213주). 12/31 발표에 따르면 KAI는 12/30 KF-21 양산 8호기를 공군에 인도해 올해 목표 8대를 100% 달성했습니다(9/22 1호기 인도 뒤 99일). 12/15 수정계약으로 체계개발 계약금액은 7조9,210억원에서 6조6,785억원(-15.7%)으로 확정됐고 2028년까지 40대를 공급합니다. 12/31~1/1 DART 신규 공시는 없었습니다. 114,500원(12/29·30 고가)→115,700원 위 종가면 120,000원을 보고, 110,200원(12/30 저가) 아래면 105,435원(60일선) 시험, 60일선 아래 종가면 이탈, 93,100원(52주 최저) 아래면 손절입니다.";
    if (has("삼성", "모덱서스", "하만")) return "삼성전자는 국내에서 12/30 176,100원(-5,000원, -2.76%)으로 마감했고 12/31~1/3 휴장입니다(시 177,300·고 177,600·저 175,100·거래량 11,050,802주). 외국인 -1,585,456주(-2,792.0억, 2거래일 연속 순매도)·기관 -2,453,812주(-4,321.2억, 6거래일 연속 매수 종료)가 동반 매도했습니다. 5거래일 외국인 -262.1만주(-4,697.5억)·기관 +529.7만주(+9,710.9억), 20거래일 외국인 -2,660.2만주(-4조6,749.4억)·기관 +1,403.3만주(+2조5,835.3억)입니다. 5일선 180,080원·20일선 182,310원·60일선 201,765원 아래입니다. 외국인 보유율 45.48%. 추천가 206,000원 대비 12/30 종가 -14.51%입니다. 간밤(12/31) 뉴욕에서 필라델피아 반도체가 -1.60%(마이크론 -2.61%·엔비디아 -1.33%)로 추가 하락했고, 1/1 대중 반도체 수출통제 현대화법(S.6088)이 서명 없이 발효됩니다. 미 10년물 5.20%·달러인덱스 107.45·WTI 80.87달러·구리 15% 관세도 반도체 투자심리에 부담입니다. 중국의 단계적 보복(희토류 등) 여부를 지켜보십시오.";
    if (has("엔비디아", "젠슨", "nvda")) return "엔비디아 같은 해외 개별 종목의 실시간 시세는 이 앱의 자동 갱신 대상이 아닙니다(앱은 코스피·코스닥·나스닥·S&P500·필라델피아 반도체 지수와 보유·추천 종목을 다룹니다). 12/31(현지) 뉴욕에서 엔비디아는 -1.33%(134.85달러) 하락했고, 마이크론 -2.61%·브로드컴 -1.74%·AMD -1.41%, 필라델피아 반도체는 -1.60%(9,339.92)로 마감했습니다. 3대 지수는 다우 -0.88%·S&P500 -0.90%·나스닥 -0.96%로 4거래일 연속 하락했습니다(이란 추가 공습 검토 보도에 WTI 80.87달러 +5.91%·미 10년물 5.20%·1/1 S.6088 발효). VIX는 17.69(+5.17%)로 올랐고 SOX 연간 수익률은 +31.9%입니다. 반도체 개별주는 1/4(월) 10:00 국장 개장 뒤 종가를 확인하고 대응하십시오.";
    if (has("환율", "달러")) return "원/달러는 12/31 서울 외환시장 주간거래(15:30 기준) 종가 1,325.90원(-7.10원)으로 2026년을 마쳤습니다. 연말 네고 물량이 유입되며 전년 말(1,439.00원) 대비 113.10원(-7.86%) 내렸고 서울 외환시장은 12/31 24:00 연말 폐장했습니다. 달러인덱스는 107.45(+0.42%)로 2025년 2월 이후 최고 수준권이고 미 10년물 5.20%·1월 FOMC 인상 확률 85~88%로 달러는 강세 압력을 받고 있습니다. 원화 강세는 외국인 입장에서 국내 주식 환차손 부담을 덜어 주는 요인이고, JPM 같은 달러 자산의 원화 환산 수익에는 환율이 높을수록 유리합니다.";
    if (has("사도", "매수", "살까", "추가", "물타")) return "오늘(1/1 금)은 신정으로 한·미 증시가 모두 휴장이고, 1/4(월) 10:00 개장 전까지의 기준입니다. 신호등은 '관망(hold)'입니다. 12/30 폐장일 코스피는 -1.16%(5,177.80)로 5일선 5,205.0·20일선 5,215.6 아래로 내려왔고 기관 -9,194억·외국인 -2,461억 순매도였지만, 코스닥은 +2.27%(779.11)로 강했고 두산에너빌리티는 -0.18%(55,800원)로 60일선 53,387원 위, KAI는 -1.94%(111,300원)로 60일선 105,435원 위를 지켰습니다. 다만 간밤(12/31) 뉴욕은 이란 추가 공습 검토 보도에 유가가 급등(WTI 80.87달러 +5.91%)하고 미 10년물이 5.20%(+14.4bp)로 오르며 4거래일 연속 하락했습니다(다우 -0.88%·나스닥 -0.96%·SOX -1.60%·VIX 17.69 +5.17%). 1/1 S.6088 발효와 중국 보복, 구리 15% 관세도 남았습니다. 새로 사는 것은 ① 두산 53,387원(60일선) 위 종가 유지 ② KAI 105,435원(60일선) 위 유지 ③ 코스피 5,205~5,216(5·20일선) 회복 ④ 외국인 수급 회복이 확인된 뒤 소량으로 하십시오. 개장 갭 추격은 피하십시오.";
    if (has("사자", "주식 사자", "코인", "비트코인")) return "암호화폐는 이 앱이 다루는 범위가 아니고 변동성이 매우 큽니다. 오늘 1/1(금)은 신정으로 국내외 증시가 휴장이고 장세 신호등은 '관망'입니다 — 12/30 코스피 -1.16%(5,177.80)·코스닥 +2.27%(779.11), 두산 -0.18%(55,800원)·KAI -1.94%(111,300원)로 두 종목 모두 60일선 위는 지켰습니다. 간밤(12/31) 뉴욕은 이란 추가 공습 검토 보도에 유가가 급등(WTI 80.87달러 +5.91%)하고 미 10년물 5.20%·나스닥 -0.96%·SOX -1.60%·VIX 17.69(+5.17%)로 4거래일 연속 하락했습니다. 1/4(월) 10:00 개장 갭을 추격하지 말고 종가 확인 뒤 소량으로 접근하십시오.";
    if (has("코스피", "시장", "증시", "장세")) return "코스피 5,177.80(-1.16%, 12/30 폐장), 코스닥 779.11(+2.27%)으로 12/31~1/3 휴장 중입니다. 12/30 코스피는 5,160.62로 출발해 장중 고가 5,188.46·저가 5,137.86 사이에서 움직인 뒤 5,177.80에 마감했습니다(5일선 5,205.0·20일선 5,215.6·60일선 5,414.2 아래, 연간 +22.9%, 시총 4,238조966억원). 수급은 기관 -9,194억·외국인 -2,461억 vs 개인 +11,406억이고 거래대금은 10조원대로 연내 최저였습니다. 코스닥은 5·20·60·120일선을 모두 회복하고 기관 +2,134억·외국인 +801억 순매수였습니다(연간 -15.8%). 간밤(12/31) 미 3대 지수는 4거래일 연속 하락(다우 -0.88% 49,520.78·S&P500 -0.90% 7,265.61·나스닥 -0.96% 24,493.17), SOX -1.60%, VIX 17.69(+5.17%), 미 10년물 5.20%(+14.4bp), WTI 80.87달러(+5.91%), 금 3,596.70달러(+1.79%), 달러인덱스 107.45, 원/달러 1,325.90원이었습니다. 2026년 연간으로 S&P500 +6.13%·나스닥 +5.38%·다우 +3.03%였습니다. 오늘 1/1은 신정 휴장, 09:00 12월 수출입 동향 발표 예정이고 1/4(월) 10:00에 개장합니다. 관전 포인트는 ① 코스피 5,205~5,216(5·20일선) 회복과 5,137.86 지지 ② 두산 53,387원·KAI 105,435원(60일선) 위 유지 ③ 1/1 S.6088 발효·중국 대응과 유가·금리입니다.";
    if (has("금리", "fomc", "연준")) return "연준은 12/9(현지) FOMC에서 기준금리를 25bp 올려 4.00~4.25%로 인상했고 내년 두 차례 추가 인상을 시사했습니다. 12/31 04:00 KST 공개된 12월 FOMC 의사록은 매파적이었습니다 — 모든 참석자가 25bp 인상을 지지했고 거의 모든 참석자가 추가 인상이 적절하다고 봤으며 일부(두어 명)는 50bp 가능성을 언급했습니다. 대부분이 '2%를 향한 진전 정체'를 평가했고 인플레이션 리스크는 '높고 상방 쏠림'입니다. 12/31 미 10년물은 14.4bp 오른 5.20%로 2001년 이후 첫 5%대 연말을 기록했고(재무부 CMT 5.21%, 1999년 이후 최고 연말), 2년물 4.98%·5년물 5.04%·30년물 5.59%입니다. 이란 추가 공습 검토 보도에 WTI가 80.87달러(+5.91%)로 급등하고 구리 15% 관세로 인플레이션 우려가 재점화됐습니다. 달러인덱스는 107.45(+0.42%)이고 CME 페드워치의 1/26~27 FOMC 25bp 인상 확률은 85~88%입니다. 금리는 은행(NIM)에는 우호적이지만 성장주·반도체 밸류에이션에는 부담입니다.";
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
