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
    '<li class="src">출처: 한국거래소 정규장 종가(12/11) · 지수는 네이버 금융 fchart · 종목 종가는 KRX(Yahoo)·Ensemble ML agilkg·뉴스로 교차 확인(네이버 fchart·integration은 넥스트레이드 애프터마켓 반영, 12/11 애프터마켓 48,500원과 구분) · 프리마켓은 네이버 NXT 실체결(12/14 08:18) · 미장은 연합뉴스·연합인포맥스·이데일리(12/12) · 국내 마감시황은 연합뉴스·뉴시스·뉴스1·서울신문(12/11) · LNG 열병합 1.3GW는 기후에너지환경부 보도자료(12/13)·한국경제 · 한-체코 두코바니는 글로벌이코노믹(12/14)·뉴스1 · KAI는 머니투데이·국제신문(12/13)</li>';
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
    if (has("손절")) return "손절 원칙 요약(12/11 종가 기준) — 두산에너빌리티: 종가 47,750원으로 20일선 45,852원 위(+4.1%)를 지켰지만 5일선 49,360원 아래(-3.2%)입니다. 47,400(12/11 저가) 아래 종가면 20일선 45,852 시험, 45,852 아래 종가면 '주의', 43,900(11/27 종가) 아래면 38,000(52주 최저)을 보고, 38,000 아래면 '매도(정리)'입니다. / 한국항공우주: 종가 101,500원으로 5일선 106,320·20일선 104,390·60일선 110,545 모두 아래입니다. 104,390(20일선) 위 종가 회복이 1차 확인이고, 101,300(12/11 저가) 아래 종가면 99,000(축소선), 99,000 아래면 '1차 축소', 93,000(52주 최저) 아래면 손절입니다. 기준은 장중 터치가 아니라 종가이고, 두 종목 모두 60일선(두산 59,766원·KAI 110,545원) 아래라 추세 전환은 아직입니다. 오늘(12/14)은 간밤 미 반도체 +4.2% 반등으로 갭업이 예상되지만, 갭업 시초가 추격은 금물입니다.";
    if (has("두산", "원전", "에너빌")) return "두산에너빌리티는 12/11 47,750원(-2,200, -4.40%)으로 마감했습니다(시 48,000·고 49,350·저 47,400·거래량 1,886,680주). 5일선 49,360원 아래(-3.2%), 20일선 45,852원 위(+4.1%), 60일선 59,766원 아래(-20.1%)입니다. 12/11 수급은 외국인 -70,163주(4거래일 연속)·기관 -198,549주(2거래일 연속)로, 5거래일 외국인 -413,432주(-204.7억)·기관 -768,116주(-378.0억)입니다. 오늘 08:18 NXT 프리마켓은 49,000원(+2.62%, 거래량 134,311주)으로 5일선 위입니다. 기준은 47,400원(12/11 저가)과 45,852원(20일선)이고, 종가로 49,360원(5일선)을 회복하고 49,950원(12/10 종가)을 넘어야 51,400원(12/10 고가)을 말할 수 있습니다. 주말 재료는 12/13 기후에너지환경부의 1.3GW LNG 열병합 용량시장 본입찰 추진(12월 설명회·2027년 1월 공고)과 체코 두코바니 일정(2027년 4월 건설허가·7월 새 시공사)입니다. 다만 매출 인식은 2027년 이후이고, 시공 컨소시엄 협상은 10/29 종료된 상태라 주기기 공급이 별개라는 회사 입장을 확인해야 합니다. 자세한 진단은 '내 종목 진단' 탭에 있습니다.";
    if (has("항공", "방산", "kai", "케이에이")) return "한국항공우주는 12/11 101,500원(-4,500, -4.25%)으로 마감했습니다(시 104,100·고 107,300·저 101,300·거래량 290,525주). 5일선 106,320원(-4.5%)·20일선 104,390원(-2.8%)·60일선 110,545원(-8.2%) 모두 아래입니다. 12/11은 외국인 +79,409주(5거래일 연속 매수)·기관 -105,429주(4거래일 연속 매도)였고, 5거래일 외국인 +193,757주(+203.0억)·기관 -250,826주(-262.4억)입니다. 오늘 08:18 프리마켓은 103,400원(+1.87%)으로 아직 20일선 아래입니다. 재료는 12/13 보도된 K-루카스 초도 비행시험(2027년 1월)·엔진 국산화 착수(내년)·2028~2029년 제품화, 수퍼게이트·가온칩스와의 방산 AI 반도체 MOU(2028년 시제품)입니다. 다만 양산 수주가 없고 1~3분기 누적 수주는 연간 목표의 21.2%, 부채비율 456%입니다. 종가로 104,390원(20일선)을 회복하는지가 오늘의 기준입니다.";
    if (has("삼성", "모덱서스", "하만")) return "삼성전자는 12/11 175,900원(-11,000, -5.89%)으로 마감했습니다(시 178,300·고 179,300·저 175,900·거래량 15,503,991주). 외국인 -5,066,851주·기관 -1,142,104주로 두 주체가 함께 팔았고, 5거래일 외국인은 -731.0만주(-1조3,065억)입니다. 5일선 183,540원·20일선 186,885원·60일선 219,620원 모두 아래입니다. 오늘 08:18 프리마켓은 181,400원(+3.13%, 거래량 88만6,414주)으로 간밤 필라델피아 반도체 +4.24%·마이크론 +6.62%를 반영하고 있습니다. 중기 재료는 12/9 확정 공시한 모덱서스 솔루션스 인수입니다 — 미국 데이터센터 냉각·공조(HVAC) 업체 지분 100%를 144억6,000만 달러(약 19조200억원)에 현금 취득하며, 2017년 하만(80억달러)을 넘는 역대 최대 M&A이고 2027년 3분기 종결 예정입니다. 추천 트래커 기준가 206,000원 대비 -14.61%입니다.";
    if (has("엔비디아", "젠슨", "nvda")) return "엔비디아는 12/9(현지) 10-Q를 제출했고 재무제표 재작성은 없었지만, ① 네오클라우드 파트너들의 자금조달·부지·전력 확보 난항을 처음 공시 ② 파트너 금융보증 최대 익스포저가 95억달러 늘어 1,180억달러 ③ 내부통제 중대 취약점 ④ SEC·법무부·상무부·주 당국 조사와 대만 고객사 건 관련 '중대할 수 있는' 벌금 가능성을 밝혔습니다. 같은 날 엔비디아가 투자한 엔스케일이 웨스트버지니아 모나크 컴퓨트 캠퍼스(690억달러, 앤스로픽 450억달러 계약의 핵심) 공사를 중단했습니다. 12/10 뉴욕증시는 이에 급락해 다우 -3.13%, 나스닥 -3.03%, 필라델피아 반도체 -4.70%였고 엔비디아는 -5%대였습니다. 젠슨 황 CEO는 12/10 하원 정보위 비공개 청문에 출석했습니다. 12/11에는 장중 약세를 딛고 +1.45%로 마감했고 필라델피아 반도체는 +4.24% 올랐습니다. 다만 코어위브 -7.24%·아이렌 -12.23% 등 네오클라우드는 이틀째 급락해 자금조달 우려는 남아 있습니다. 다음 확인 지점은 엔스케일 자금조달 재개(2027년 1분기)와 15일 미 11월 PPI·12월 PCE입니다.";
    if (has("환율", "달러")) return "원/달러는 12/11 서울 외환시장 주간 종가 1,327.7원(+6.5원)입니다. 1,334.0원에 출발해 11:54 1,335.3원까지 올랐다가 수출 네고·롱스탑으로 15:18 1,327.0원까지 내렸고, 12/14 08:10에는 1,324.97원입니다. 미 10년물은 4.897%(-3.2bp)로 내렸고 금은 3,731.87달러(+1.31%)로 반등했습니다 — 유가 -5.75%가 달러·금리 압력을 덜었습니다. 한·미 금리차는 상단 기준 1.00%p로 원화의 구조적 약세 압력은 남아 있습니다. JPM 같은 달러 자산의 원화 환산 수익에는 환율이 높을수록 유리하지만, 달러 강세가 위험자산 회피의 신호일 때는 함께 보십시오.";
    if (has("사도", "매수", "살까", "추가", "물타")) return "오늘 신호등은 '선별(selective)'입니다 — 어제 '경계'에서 한 단계 올렸습니다. 12/11 국장 급락(코스피 -5.36%, 5,064.32)은 이미 반영됐고, 같은 날 밤 뉴욕이 반도체 중심으로 반등했습니다(나스닥 +1.09%, 필라델피아 반도체 +4.24%, VIX 23.25). 네타냐후 퇴진으로 WTI가 -5.75%(77.20달러) 급락한 것도 물가·금리 부담을 덜었습니다. 오늘 08:18 프리마켓은 두산 49,000원(+2.62%)·KAI 103,400원(+1.87%)·삼성전자 181,400원(+3.13%)이고 코스피200 야간선물은 +1.99%로 갭업 출발이 유력합니다. 다만 외국인은 6거래일 연속 팔았고, 오늘 밤 오라클 실적·15일 미 PPI·18일 동시만기가 남아 있습니다. 새로 사는 것은 ① 시초가 추격이 아니라 오전 10시 이후 종가 방향 ② 외국인 순매수 전환 ③ 두산 49,360원(5일선)·KAI 104,390원(20일선) 종가 회복이 확인된 뒤에 소량으로 하십시오. 갭업이 하루로 끝날 수 있는 날입니다.";
    if (has("사자", "주식 사자", "코인", "비트코인")) return "암호화폐는 이 앱이 다루는 범위가 아니고 변동성이 매우 큽니다. 오늘 증시 신호등은 '선별'입니다 — 12/11 코스피 -5.36%(5,064.32) 급락 뒤 밤사이 미장이 반도체 중심으로 반등(나스닥 +1.09%, 필라델피아 반도체 +4.24%)했고 유가가 -5.75% 급락했습니다. 12/14 08:18 프리마켓은 두산 49,000원(+2.62%)·KAI 103,400원(+1.87%)·삼성전자 181,400원(+3.13%)입니다. 다만 외국인 6거래일 연속 순매도(-2조6,909억)와 오늘 밤 오라클 실적·15일 미 PPI가 남아 있어 확인 전 추격은 위험이 큽니다.";
    if (has("코스피", "시장", "증시", "장세")) return "코스피 5,064.32(-5.36%, 12/11), 코스닥 707.88(-3.53%)입니다. 코스피는 5,139.76(-3.95%)으로 출발해 장 초반 5,192.66까지 반등했다가 장중 5,064.08까지 밀렸고 09:07 매도 사이드카가 발동됐습니다(올해 35번째). 수급은 외국인 -2조6,909억(6거래일 연속)·기관 -5,391억 vs 개인 +2조3,548억·기타법인 +8,761억이고 프로그램은 -1조8,525억, 거래대금은 14조3,116억원입니다. 상승 118·보합 25·하락 765로 하락 종목이 압도했습니다. 같은 날 밤 미장은 나스닥 +1.09%·S&P500 +0.28%·필라델피아 반도체 +4.24%로 반등했고, 12/14 08:18 프리마켓과 코스피200 야간선물(+1.99%)은 5,141~5,205선 갭업 출발을 가리킵니다. 오늘은 ① 갭업을 종가로 지키는지 ② 외국인 순매수 전환 ③ 두산 49,360원·KAI 104,390원 종가 회복이 관전 포인트입니다.";
    if (has("금리", "fomc", "연준")) return "연준은 12/9(현지) FOMC에서 기준금리를 3.75~4.00%에서 4.00~4.25%로 0.25%p 인상했습니다(12-0 만장일치). 점도표는 내년 말 중간값을 4.1%에서 4.6%로 높여 두 차례 추가 인상을 시사했고(18명 중 17명이 2회 이상, 2회 9명·3회 8명), 2028년 말은 4.1%입니다. 한·미 금리차는 상단 기준 1.00%p입니다. 12/10 발표된 미 11월 CPI는 전월비 -0.1%·전년비 +3.7%, 근원 +0.2%·+2.9%로 모두 예상에 부합했지만, 에너지(-4.6%)가 끌어내린 것이고 식품 +0.5%·주거비 +0.4%는 계속 올라 긴축 기조를 바꾸지 못했습니다. 미 10년물은 장중 4.99%까지 치솟았다가 주식 급락에 4.929%로 마감했습니다. 12/11에는 유가 급락으로 미 10년물이 4.897%(-3.2bp)까지 내렸고, 연준 인사들은 매파 발언을 이어갔습니다(굴스비 '금리 인상을 너무 오래 미뤘다', 월러 '점도표가 충분히 매파적', 쿡 '최소 두세 차례 추가 인상 필요'). 다음 분기점은 15일 미 11월 PPI(전년비 5.8% 예상)와 12월 PCE(근원 3.4% 예상)입니다.";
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
