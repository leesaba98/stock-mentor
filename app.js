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
    if (has("손절")) return "손절 원칙 요약(12/23 종가 기준) — 두산에너빌리티: 종가 55,900원(+7.71%)으로 5일선 51,780원·20일선 49,150원 위, 60일선 55,157원을 +1.3% 차이로 회복했습니다. 12/24 08:16 프리마켓은 57,000원(+1.97%)입니다. 57,700원(12/23 고가) 위 종가면 60,000원 → 74,000원이 다음 목표고, 55,157원(60일선) 아래 종가면 회복 실패, 51,780원(5일선) 아래 종가면 위쪽 검토 중단, 49,150원(20일선) 아래 종가면 '주의', 38,000원(52주 최저) 아래면 '매도(정리)'입니다. / 한국항공우주: 종가 109,400원(+2.72%)으로 5일선 101,780원·20일선 104,410원·60일선 106,673원 위에 이틀째 자리했습니다. 08:16 프리마켓은 110,000원(+0.55%)입니다. 110,900원(12/23 고가) 위 종가면 115,700원 → 120,000원, 106,673원(60일선) 아래 종가면 이탈, 104,410원(20일선) 아래 종가면 반등 실패, 101,780원(5일선) 아래면 93,000원(52주 최저) 시험, 93,000원 아래면 손절입니다. 기준은 장중 터치가 아니라 종가이고, 두 종목 모두 60일선 위 종가를 확인했지만 오늘 재확인(유지)이 필요합니다. 1월 인상 확률 85%·미 10년물 5.028%·근원 PCE 3.4%를 감안해 급등분을 추격 매수로 바꾸지 마십시오.";
    if (has("두산", "원전", "에너빌")) return "두산에너빌리티는 12/23 55,900원(+4,000, +7.71%)으로 마감했습니다(시 51,600·고 57,700·저 51,600·거래량 6,352,600주). 장중 57,700원(+11.18%)까지 오르며 오전 9:31 정적 VI가 발동됐습니다. 5일선 51,780원 위(+8.0%), 20일선 49,150원 위(+13.7%), 60일선 55,157원 위(+1.3%)입니다. 12/23 수급은 외국인 +516,835주(약 +288.9억, 순매수 전환)·기관 +916,005주(약 +512.0억, 8거래일 연속 순매수)로, 5거래일 외국인 +417,790주(+235.6억)·기관 +1,821,744주(+970.8억), 20거래일 외국인 -895,600주(-445.5억)·기관 +1,475,186주(+810.0억)입니다. 12/24 08:16 NXT 프리마켓은 57,000원(+1.97%, 고 58,000·거래량 662,988주)입니다. 재료는 ① 한동평대해상풍력 6,195억원 PC 계약 공시(제주 110MW, DART 20261223800588) ② 무역보험공사 창원 가스터빈 AI 스마트팩토리 6,000만 유로(약 866억원) 지원 ③ EU의 체코 두코바니 원전 금융지원 승인 보도입니다. 57,700원 위 종가면 60,000원→74,000원이 다음 목표이고, 55,157원(60일선) 아래 종가면 회복 실패, 51,780원(5일선) 아래 종가면 위쪽 검토 중단, 49,150원(20일선) 아래 종가면 '주의'입니다. 자세한 진단은 '내 종목 진단' 탭에 있습니다.";
    if (has("항공", "방산", "kai", "케이에이")) return "한국항공우주는 12/23 109,400원(+2,900, +2.72%)으로 마감했습니다(시 105,100·고 110,900·저 103,900·거래량 375,230주). 5일선 101,780원 위(+7.5%), 20일선 104,410원 위(+4.8%), 60일선 106,673원 위(+2.6%)로 60일선 위에 이틀째 자리했고 52주 최고(215,500) 대비 -49.2%입니다. 12/23 수급은 외국인 -38,799주(약 -42.4억, 2거래일 연속 순매도)·기관 +95,496주(약 +104.5억, 3거래일 연속 순매수)입니다(5거래일 외국인 -126,260주·기관 +225,274주). 12/24 08:16 프리마켓은 110,000원(+0.55%, 고 111,400)입니다. 방산 4종목(한화에어로·KAI·LIG디펜스·현대로템)이 3거래일 연속 상승했고, 올해 매출 컨센서스는 5조1,392억원으로 사상 첫 5조원대 진입이 예상됩니다(아주경제). 다만 3분기 누적 신규 수주는 연간 목표의 21.2%에 그쳤습니다. 110,900원(12/23 고가) 위 종가면 115,700원→120,000원을 보고, 106,673원(60일선) 아래 종가면 이탈, 104,410원(20일선) 아래 종가면 반등 실패, 101,780원(5일선) 아래면 93,000원(52주 최저) 시험, 93,000원 아래면 손절입니다.";
    if (has("삼성", "모덱서스", "하만")) return "삼성전자는 12/23 180,800원(+1,900, +1.06%)으로 마감했습니다(시 180,600·고 185,700·저 179,100·거래량 15,976,180주). 장중 185,700원(+3.80%)까지 올랐다가 상승분을 대부분 반납했습니다. 외국인 +918,557주(+1,660.8억, 8거래일 연속 순매도에서 순매수 전환 — 순매수 상위 1위)·기관 +1,333,235주(+2,410.5억, 3거래일 연속)로, 5거래일 외국인은 -590.1만주(-1조665.9억), 기관은 +623.3만주(+1조1,384.0억)입니다. 5일선 180,480원 위, 20일선 183,095원·60일선 207,988원 아래입니다. 외국인 보유율 45.55%. 12/24 08:16 프리마켓은 184,500원(+2.05%)입니다. 추천가 206,000원 대비 -12.23%입니다. 트럼프 대통령의 대중 반도체 규제법 반대 입장과 미·중 무역휴전 6개월 연장이 반등 재료였습니다.";
    if (has("엔비디아", "젠슨", "nvda")) return "엔비디아 같은 해외 개별 종목의 실시간 시세는 이 앱의 자동 갱신 대상이 아닙니다(앱은 코스피·코스닥·나스닥·S&P500·필라델피아 반도체 지수와 보유·추천 종목을 다룹니다). 12/23 밤 뉴욕에서 엔비디아는 +4.36% 반등하며 전일(-4.60%) 낙폭을 대부분 만회했고, 브로드컴 +2.75%, AMD +2.52%, 인텔 +1.99%, SK하이닉스 ADR +1.72%로 반도체가 되살아나 SOX +1.75%(9,831.26), 나스닥 +1.14%(25,028.96)였습니다. 트럼프 대통령이 대중 반도체 수출규제 강화법에 반대 입장을 보이고 장 막판 미·중 무역휴전이 6개월 연장된 영향입니다. 다만 근원 PCE 3.4%·미 10년물 5.028%·중국 희토류 보복 검토가 남아 있어 반도체 개별주는 종가 확인 후 대응하십시오.";
    if (has("환율", "달러")) return "원/달러는 12/23 서울 외환시장 주간거래(15:30 기준) 종가 1,338.90원(-0.40원)입니다. 1,337.10원에 출발해 장중 1,340.30원까지 올랐다가 1,334.70원까지 내려간 뒤 1,330원 후반대에서 등락했습니다. 달러인덱스는 106.3대(전일 106.11)로 21개월 만의 최고 수준 부근, 12/24 06시경 야간 시세는 1,337.00원입니다. 미 10년물 5.028%·1월 인상 확률 85%·근원 PCE 3.4%로 달러는 강세 압력을 받고 있습니다. 원화 약세는 외국인 입장에서 국내 주식 환차손 부담이 되어 수급 회복을 늦출 수 있고, JPM 같은 달러 자산의 원화 환산 수익에는 환율이 높을수록 유리합니다.";
    if (has("사도", "매수", "살까", "추가", "물타")) return "오늘 신호등은 '선별(selective)'입니다. 12/23 코스피는 +0.97%(5,223.44)로 5,200선을 회복했고 기관 +9,596억 순매수(미래대응기금 39.4조원 위탁운용 개시)가 끌었으며, 간밤 뉴욕은 다우 +0.65%·나스닥 +1.14%·SOX +1.75%로 반등했습니다. 다만 외국인 수급은 KRX 잠정 +59억~-30억, NXT 통합 +2,179억으로 엇갈리고 코스닥은 -0.50%, 11월 근원 PCE는 3.4%로 3년 최고입니다. 두산에너빌리티는 +7.71%(55,900원)로 60일선 55,157원을, KAI는 +2.72%(109,400원)로 60일선 106,673원 위를 확인했습니다. 12/24 08:16 프리마켓은 두산 57,000원(+1.97%)·KAI 110,000원(+0.55%)·삼성전자 184,500원(+2.05%)·신한지주 86,300원(+0.70%)입니다. 새로 사는 것은 ① 두산 55,157원(60일선) 위 유지 + 57,700원(12/23 고가) 위 종가 ② KAI 106,673원(60일선) 위 유지 + 110,900원 위 종가 ③ 외국인 현물 확정치 순매수 확인 ④ 코스피 5,177.49(12/23 저가) 지지가 확인된 뒤 소량으로 하십시오. 오늘은 미국 조기 폐장·내일 성탄절 휴장으로 거래가 얇습니다.";
    if (has("사자", "주식 사자", "코인", "비트코인")) return "암호화폐는 이 앱이 다루는 범위가 아니고 변동성이 매우 큽니다. 오늘 증시 신호등은 '선별'입니다 — 12/23 코스피 +0.97%(5,223.44), 기관 +9,596억, 두산 +7.71%·KAI +2.72%로 60일선을 회복했고 간밤 미장도 다우 +0.65%·나스닥 +1.14%·SOX +1.75%로 반등했습니다. 다만 근원 PCE 3.4%(3년 최고)·미 10년물 5.028%·1월 인상 확률 85%·외국인 수급 논쟁·코스닥 -0.50%가 부담입니다. 08:16 프리마켓은 두산 57,000원·KAI 110,000원·삼성전자 184,500원입니다. 성탄 연휴로 거래가 얇으니 급등 추격은 피하고 종가 확인 뒤 소량으로 접근하십시오.";
    if (has("코스피", "시장", "증시", "장세")) return "코스피 5,223.44(+0.97%, 12/23), 코스닥 740.53(-0.50%)입니다. 코스피는 5,200.64로 출발해 장중 5,312.77까지 올랐다가 5,177.49까지 밀린 뒤 장 막판 기관 매수에 5,200선을 지켰습니다(20일선 5,182 위). 수급은 기관 +9,596억(투신 +6,034·사모 +5,225)·개인 -9,839억이고, 외국인은 KRX 정규장 잠정 +59억(연합, 14거래일 만 순매수 전환)~-30억(한경), NXT 통합 +2,179억(조선비즈)으로 집계가 엇갈립니다. 코스피200 선물 외국인은 -3,911억입니다. 거래대금은 유가증권 11조9,857억원·코스닥 7조원입니다. 미래대응기금 여유자금 39.4조원 위탁운용 개시가 기관 매수의 배경으로 지목됐고, 건설(+4.87%)·기계·장비(+4.06%)·금속(+4.03%)이 강했으며 삼성전자 +1.06%(180,800원)·SK하이닉스 -0.42%(1,177,000원)로 반도체는 엇갈렸습니다. 간밤 미 3대 지수는 반등(다우 +0.65%·S&P500 +0.82%·나스닥 +1.14%), SOX +1.75%, 미 10년물 5.028%, WTI 81.29달러(-3.62%)였습니다. 오늘은 ① 코스피 5,177.49 지지 ② 외국인 수급 확정치 ③ 두산 55,157원·KAI 106,673원(60일선) 위 종가 유지가 관전 포인트입니다.";
    if (has("금리", "fomc", "연준")) return "연준은 9월과 12/9(현지) FOMC에서 연속 인상해 기준금리를 4.00~4.25%로 유지하고 내년 두 차례 추가 인상을 시사했습니다. 12/23 미 10년물은 5.028%(+1.7bp), 2년물·30년물도 5% 안팎입니다. 11월 PCE는 전년비 +3.8%(예상 3.7%), 근원 PCE는 +3.4%로 2023년 11월 이후 3년 만에 최고였고, 3분기 GDP 확정치는 +4.3%, 신규 실업수당은 18만1,000건이었습니다. CME 페드워치 기준 1월 0.25%p 인상 확률은 83%에서 85%로 높아졌습니다. 금리는 은행(NIM)에는 우호적이지만 성장주·반도체 밸류에이션에는 부담입니다.";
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
