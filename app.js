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
    '<li class="src">출처: 한국거래소 정규장 종가(12/15) · 지수는 네이버 금융 fchart · 종목 종가는 KRX(Yahoo)·Ensemble ML agilkg·네이버 현재가로 교차 확인(네이버 fchart·integration은 넥스트레이드 애프터마켓 반영, 12/15 애프터마켓 두산 47,600원·KAI 99,300원과 구분) · 프리마켓은 네이버 NXT 실체결(12/16 08:23) · 미장은 CNBC·AP·연합인포맥스·뉴시스(12/16 새벽) · 국내 마감시황은 연합뉴스·머니투데이·이데일리·데이터투자뉴스(12/15) · 은행주 급락은 디지털타임스·파이낸셜뉴스(12/15) · 두산 두큼 착공은 뉴시스·전자신문(12/16), SK실트론 질권은 금감원 전자공시·데이터투자뉴스(12/15) · KAI 현금흐름은 서울경제(12/15)</li>';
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
    if (has("손절")) return "손절 원칙 요약(12/15 종가 기준) — 두산에너빌리티: 종가 47,800원으로 20일선 46,298원 위(+3.2%)를 지켰지만 5일선 48,790원 아래(-2.0%)입니다. 오늘 08:23 프리마켓 46,650원은 20일선까지 +0.8%뿐입니다. 46,050(12/15 저가) 아래 종가면 20일선 46,298 시험, 46,298 아래 종가면 '주의', 43,900(11/27 종가) 아래면 38,000(52주 최저)을 보고, 38,000 아래면 '매도(정리)'입니다. / 한국항공우주: 종가 99,600원으로 5일선 103,160·20일선 103,980·60일선 109,528 모두 아래이고, 프리마켓 97,700원은 99,000(축소선) 아래입니다. 99,000 아래 종가면 '1차 축소', 96,400(12/15 저가) 아래면 93,000(52주 최저), 93,000 아래면 손절입니다. 기준은 장중 터치가 아니라 종가이고, 두 종목 모두 60일선 아래라 추세 전환은 아직입니다. 오늘은 밤사이 미장 2거래일 연속 하락(다우 -1.62%)과 외국인 8거래일 연속 매도로 하락 출발이 예상되므로, 하락을 추격 매도로 바꾸지도 반등을 추격 매수로 바꾸지도 마십시오.";
    if (has("두산", "원전", "에너빌")) return "두산에너빌리티는 12/15 47,800원(-800, -1.65%)으로 마감했습니다(시 48,550·고 48,550·저 46,050·거래량 2,251,131주). 5일선 48,790원 아래(-2.0%), 20일선 46,298원 위(+3.2%), 60일선 58,520원 아래(-18.3%)입니다. 12/15 수급은 외국인 -443,587주(6거래일 연속 매도)·기관 +215,182주(2거래일 연속 순매수)로, 5거래일 외국인 -704,965주(-341.0억)·기관 -121,569주(-61.3억), 20거래일 외국인 -1,073,731주(-573.8억)·기관 -718,333주(-321.5억)입니다. 오늘 08:23 NXT 프리마켓은 46,650원(-2.41%, 거래량 141,306주)으로 20일선까지 0.8% 남았습니다. 중동 재료는 실행 단계로 들어섰습니다 — 오만 두큼 가스복합발전소(870~877MW)가 금융종결·착공했고 두산 EPC 계약은 약 5,300억원, 8월 미스파 9,300억원과 합치면 약 1조4,600억원입니다(2029년 준공). 반대로 ㈜두산은 12/15 SK실트론 인수자금 1조원 차입과 차환 담보를 의결하며 두산에너빌리티 주식 6,282만7,227주(9.8%)를 추가 질권으로 잡았습니다 — ㈜두산의 담보 설정 비율이 5.50%에서 15.31%로 올라 담보유지비율 110%를 지켜야 합니다. 체코 두코바니 주기기 약 5조6,000억원 계약은 시공사 재선정과 별개로 유지됩니다. 자세한 진단은 '내 종목 진단' 탭에 있습니다.";
    if (has("항공", "방산", "kai", "케이에이")) return "한국항공우주는 12/15 99,600원(-1,900, -1.87%)으로 마감했습니다(시 101,300·고 101,300·저 96,400·거래량 256,450주). 5일선 103,160원(-3.5%)·20일선 103,980원(-4.2%)·60일선 109,528원(-9.1%) 모두 아래이고 52주 최고(215,500) 대비 -53.8%입니다. 12/15는 외국인 -56,852주(2거래일 연속 매도)·기관 +24,826주(2거래일 연속 매수)였고, 5거래일 외국인 +92,606주(+99.2억)·기관 -199,183주(-208.6억)입니다. 오늘 08:23 프리마켓은 97,700원(-1.91%)으로 이미 99,000원(1차 축소선) 아래입니다. 3분기 누적 영업현금흐름은 -4,861억원으로 재고자산 증가로만 6,337억원이 유출됐고(재공품 2조3,597억원·재고의 55.5%), 이자지급액은 646억원으로 두 배가 됐습니다. 미르온(LAH)은 엔진 문제가 해결돼 시범비행 중이고 연내 최대 2~3대 납품이 예상됩니다. 99,000원 아래 종가면 '1차 축소', 93,000원(52주 최저) 아래면 손절입니다. 종가로 103,980원(20일선)을 회복하는지가 반등의 기준입니다.";
    if (has("삼성", "모덱서스", "하만")) return "삼성전자는 12/15 171,700원(-3,800, -2.17%)으로 마감했습니다(시 174,500·고 176,400·저 169,400·거래량 20,761,068주). 외국인 -4,501,618주(3거래일 연속)·기관 +914,730주(2거래일 연속)로, 5거래일 외국인은 -1,538.8만주(-2조6,874억)입니다. 5일선 178,480원·20일선 184,890원·60일선 217,040원 모두 아래입니다. 오늘 08:23 프리마켓은 168,800원(-1.69%, 거래량 84만9,071주)입니다. 밤사이 엔비디아가 119.22달러(사상최고 대비 -51%)로 연중 최저를 냈지만 필라델피아 반도체는 -0.52%로 버텼고, 18일 마이크론 실적이 메모리 업황의 다음 기준입니다. 중기 재료는 12/9 확정 공시한 모덱서스 솔루션스 인수입니다 — 미국 데이터센터 냉각·공조(HVAC) 업체 지분 100%를 144억6,000만 달러(약 19조200억원)에 현금 취득하며 2027년 3분기 종결 예정입니다. 추천 트래커 기준가 206,000원 대비 -16.65%입니다.";
    if (has("엔비디아", "젠슨", "nvda")) return "엔비디아는 12/15 119.22달러(-3%대)로 연중 최저를 새로 썼습니다. 10월 6일 사상 최고가 243.37달러의 절반 수준이고 올해 들어 -36%입니다. 전일 -3% 하락으로 젠슨 황 CEO 복귀 이후 쌓은 상승분을 모두 반납한 데 이어 추가로 밀렸습니다. 배경은 AI 인프라 자금조달 우려입니다 — 엔스케일 같은 네오클라우드가 차입으로 데이터센터를 지어온 구조가 흔들리면 신용위험이 번질 수 있다는 시각이 커졌습니다. 같은 날 오라클은 2분기 매출 221억달러(+38%)·조정EPS 2.04달러·3분기 가이던스 상회로 +10%대 올랐지만, 부채가 1,350억달러에 육박한 점이 부담으로 지적됐습니다. 필라델피아 반도체는 -0.52%(8,840.19)로 엔비디아 낙폭에 비해 선방했습니다. 다음 확인 지점은 18일 마이크론 실적과 미 선물옵션 동시만기입니다.";
    if (has("환율", "달러")) return "원/달러는 12/15 서울 외환시장 종가 1,344.40원(+22.10, +1.67%)입니다. 장중 1,345.00원까지 올라 11/23(1,345.9원) 이후 약 3주 만에 가장 높았습니다. 외국인이 코스피에서 2조8,028억원을 순매도한 데다 달러선물을 역대 최대(18만 계약 이상)로 순매수하며 환율을 밀어올렸고, 달러인덱스는 106.04로 21개월 최고권입니다. 미 10년물은 4.839%(-2.0bp), 30년물은 5.243%이고, 금은 현물 3,711달러(+1.3%)로 반등했습니다. 원화 약세는 외국인 입장에서 국내 주식 환차손 부담이 되어 수급 회복을 늦출 수 있습니다. JPM 같은 달러 자산의 원화 환산 수익에는 환율이 높을수록 유리하지만, 달러 강세가 위험자산 회피의 신호일 때는 함께 보십시오.";
    if (has("사도", "매수", "살까", "추가", "물타")) return "오늘 신호등은 '경계(caution)'입니다. 12/15 코스피는 -2.36%(5,010.04)로 5,000선을 간신히 지켰고(장중 4,899.99), 외국인은 -2조8,034억으로 8거래일 연속 팔았습니다(누적 약 10조5,528억). KRX은행지수가 -6.68%로 무너졌고(하나 -7.77%·신한 -7.40%·KB -7.14%), 밤사이 뉴욕은 다우 -1.62%·S&P500 -1.30%·나스닥 -0.87%로 2거래일 연속 하락하며 다우와 나스닥이 올해 상승분을 반납했습니다. 오늘 08:23 프리마켓은 두산 46,650원(-2.41%)·KAI 97,700원(-1.91%)·삼성전자 168,800원(-1.69%)입니다. 새로 사는 것은 ① 하락 출발을 추격 매수로 바꾸지 말고 오전 10시 이후 종가 방향 ② 외국인 순매수 전환 ③ 두산 20일선 46,298원 사수·KAI 99,000원 사수(프리마켓은 이미 아래) ④ 코스피 20일선 5,104.9 회복이 확인된 뒤에 소량으로 하십시오. 오늘 밤 미 11월 소매판매, 18일 마이크론 실적·동시만기 전에는 서두를 이유가 없습니다.";
    if (has("사자", "주식 사자", "코인", "비트코인")) return "암호화폐는 이 앱이 다루는 범위가 아니고 변동성이 매우 큽니다. 오늘 증시 신호등은 '경계'입니다 — 12/15 코스피 -2.36%(5,010.04), 외국인 8거래일 연속 순매도(누적 10조5,528억), KRX은행 -6.68%에 이어 밤사이 미장도 2거래일 연속 하락했습니다(다우 -1.62%·나스닥 -0.87%). 엔비디아는 119.22달러로 사상최고 대비 반토막입니다. 12/16 08:23 프리마켓은 두산 46,650원·KAI 97,700원·삼성전자 168,800원입니다. 미 소매판매(16일)와 마이크론 실적·동시만기(18일) 전에는 확인 전 추격이 위험이 큽니다.";
    if (has("코스피", "시장", "증시", "장세")) return "코스피 5,010.04(-2.36%, 12/15), 코스닥 740.52(+0.86%)입니다. 코스피는 5,105.12로 출발해 장중 4,899.99(-4.51%)까지 밀렸다가 110.05포인트를 되돌려 5,000선을 지켰고, 20일선 5,104.9 아래로 마감했습니다. 수급은 외국인 -2조8,034억(8거래일 연속, 누적 약 10조5,528억)·개인 +1조6,930억·기관 +2,995억·기타법인 +8,103억이고 프로그램은 -2조2,653억, 거래대금은 16조3,178억원입니다. 상승 228·하락 651이었습니다. 코스닥은 로봇(레인보우로보틱스 +7.98%)·결제(쿠콘 상한가)·의료AI가 끌어올려 2거래일 연속 상승했지만 상승 764·하락 904로 내린 종목이 더 많았습니다. 같은 날 밤 미장은 다우 -1.62%(5거래일 연속)·S&P500 -1.30%·나스닥 -0.87%·필라델피아 반도체 -0.52%로 2거래일 연속 하락했고, 다우와 나스닥은 올해 상승분을 모두 반납했습니다. 오늘은 ① 코스피 20일선 5,104.9 회복 여부 ② 두산 20일선 46,298원·KAI 99,000원 종가 ③ 외국인 순매수 전환이 관전 포인트입니다.";
    if (has("금리", "fomc", "연준")) return "연준은 12/9(현지) FOMC에서 기준금리를 4.00~4.25%로 올리고 점도표로 내년 두 차례 추가 인상을 시사했습니다. 12/15 나온 미 11월 PPI는 전월비 -0.1%로 예상에 맞았지만 근원 PPI가 +0.4%(예상 +0.2%)로 예상을 웃돌며 인상 횟수가 더 늘 수 있다는 우려를 키웠습니다. 무살렘 세인트루이스 연은 총재는 '내년 봄까지 몇 차례 인상이 필요하다', 윌리엄스 뉴욕 연은 총재는 '내년 추가 긴축이 적절할 것'이라고 말했고, 신현송 한국은행 총재도 물가가 목표(2%)에 수렴할 때까지 대응하겠다고 밝혔습니다. 미 10년물은 4.839%(-2.0bp), 30년물 5.243%이고 2년·10년 스프레드는 12.5bp로 6거래일 연속 축소(2년 만에 최저)됐습니다 — 은행 마진에는 불리하고 경기 둔화 신호로 읽히는 조합입니다. VIX는 25.40(+3.21%)입니다. 다음 분기점은 16일 미 소매판매, 17일 ECB·영란은행·러트닉 상원 증언, 18일 일본은행·마이크론 실적·미 선물옵션 동시만기입니다.";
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
