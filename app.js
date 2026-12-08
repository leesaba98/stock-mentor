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
    '<li class="src">출처: 한국거래소 정규장 종가(12/08) · 지수는 네이버 금융 fchart · 종목 종가는 KRX(Yahoo)·Ensemble ML agilkg·언론 마감시황·네이버 실시간 closePrice로 교차 확인(네이버 fchart·integration은 넥스트레이드 애프터마켓 반영) · 프리마켓은 네이버 NXT 실체결(12/09 08:19) · 한국경제·연합뉴스·머니투데이·아주경제·이투데이(12/08 국장 마감시황·수급) · 연합뉴스·뉴스핌·파이낸셜뉴스·마켓타임스·Reuters(12/08 미장·반도체·FOMC) · CBC Globe(두산 정규장·원전주) · 한국신용신문(美 NRC 롱모트 허가)·뉴스웨이(두산 SMR 투자·채용)·NEI(KEXIM 7,000억) · 뉴데일리·더구루·세계일보·이데일리(K-DEX 2026·필리핀 FA-50) · 연합뉴스·전자신문·데이터투자뉴스(삼성전자 모덱서스 인수 확정)</li>';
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
    if (has("손절")) return "손절 원칙 요약(12/08 종가 기준) — 두산에너빌리티: 종가 49,700원으로 20일선 45,545원 위(+9.1%)이고 12/08 저가 47,700원을 지켰습니다. 47,700 아래 종가면 46,800원(11/30 종가)까지 열리고, 종가 45,545 아래면 '주의'로 낮춥니다. 38,000(52주 최저) 아래면 '매도(정리)'입니다. / 한국항공우주: 종가 108,700원으로 60일선 111,910원을 회복하지 못했습니다. 111,910 위 종가 회복이 1차 확인이고, 105,000(12/08 저가) → 104,665(20일선) 아래 종가면 축소 검토, 99,000(축소선) 아래면 축소 재개, 93,000(52주 최저) 아래면 손절입니다. 기준은 장중 터치가 아니라 종가이고, 두 종목 모두 60일선(두산 61,768원·KAI 111,910원) 아래라 추세 전환은 아직입니다.";
    if (has("두산", "원전", "에너빌")) return "두산에너빌리티는 12/08 49,700원(+150, +0.30%)으로 마감했습니다(시 48,550·고 49,750·저 47,700·거래량 1,836,817주). 장중 47,700원(-3.73%)까지 밀렸다가 회복했지만 50,000원선은 넘지 못했고, 20시 애프터마켓은 49,650원(+0.20%)이었습니다. 5일선 50,430원 아래(-1.4%), 20일선 45,545원 위(+9.1%), 60일선 61,768원 아래(-19.5%)입니다. 12/08 수급은 외국인 -280,502주(약 139억)·기관 -168,769주(약 84억)로 둘 다 매도였고 기관은 3거래일 연속 매도, 5거래일은 외국인 -1,266,735주(-610.2억)·기관 -415,360주(-190.1억)입니다. 12/09 08:19 NXT 프리마켓은 49,900원(+0.40%, 고 50,300, 거래량 16만9,687주)입니다. 47,700원(12/08 저가)과 45,545원(20일선)이 기준이고, 50,430원(5일선)을 회복하고 51,200원(12/07 고가)을 넘어야 54,700원(12/03 종가)을 말할 수 있습니다. 같은 날 한국전력 +3.48%·한전기술 +1.84%가 오른 것과 달리 원전주 안에서 소외된 점은 부담입니다. 12/10~11 체코 산업통상부 장관 방한과 두코바니 원전 이행 점검 협의체가 다음 재료입니다. 자세한 진단은 '내 종목 진단' 탭에 있습니다.";
    if (has("항공", "방산", "kai", "케이에이")) return "한국항공우주는 12/08 108,700원(+500, +0.46%)으로 마감했습니다(시 107,200·고 108,800·저 105,000·거래량 207,785주). 60일선 111,910원을 회복하지 못했고(-2.9%), 20일선 104,665원 위(+3.9%)에는 있습니다. 12/08에는 외국인 +14,050주(2거래일 연속 매수)·기관 -23,772주였고, 5거래일 기관 +74,668주(+84.8억), 20거래일 누적으로는 외국인 -280.0억·기관 +542.4억입니다. 12/09 08:19 프리마켓은 110,100원(+1.29%, 고 110,300, 거래량 3,248주)으로 60일선에 근접했습니다. 재료는 12/8~11 K-DEX 2026(자폭드론 'K-루카스' 최초 공개, 무인기 4종·다목적 공격헬기 형상), 필리핀 FA-50 2차 12기 초도 2대 2027년 제작·2028년 인도(3차 12기 검토), 국방부 내년 항공기 예산 6조3,360억원(+32.1%)입니다. 다만 SIPRI 세계 100대 방산기업 순위가 71위→81위로 내려앉았고 1~3분기 누적 수주는 연간 목표의 21.2%입니다. 종가 111,910원(60일선) 회복과 115,700원 돌파 여부가 기준입니다.";
    if (has("삼성", "모덱서스", "하만")) return "삼성전자는 12/08 187,000원(+0.81%)으로 장중 고가에 마감했습니다(저 180,300·거래량 11,471,097주). 20일선 190,625원까지 -1.9%, 60일선 223,492원까지 -16.3%입니다. 가장 큰 뉴스는 12/9 08:03 확정 공시입니다 — 미국 데이터센터 냉각·공조(HVAC) 업체 모덱서스 솔루션스 지분 100%(5,320만2,139주)를 144억6,000만 달러(약 19조200억원)에 현금 취득합니다. 2017년 하만(80억달러)을 넘는 역대 최대 M&A이고, 연결 자산총액의 3.4% 규모이며 2027년 3분기 종결 예정입니다. 12/7 거래소 조회공시에는 '미확정'으로 답했던 건이 오늘 확정된 것입니다. AI 데이터센터 냉각 사업으로 확장한다는 점은 중기 긍정 재료지만, 19조원 현금 지출에 따른 주주환원 여력 축소와 대규모 M&A 소화 부담은 지켜볼 부분입니다. 오늘 08:19 프리마켓은 185,700원(-0.70%)으로 아직 소화 전입니다. 추천 트래커 기준가 206,000원 대비 -9.22%입니다.";
    if (has("엔비디아", "젠슨", "nvda")) return "엔비디아는 12/08(현지) -0.77%로 129.86달러에 마감하며 5거래일 연속 하락했습니다. 직전 4거래일 낙폭이 16%를 넘었습니다. 10-Q 분기보고서 제출을 연기하며 내부통제에서 중대한 취약점을 확인했다고 밝혔고 연장 시한이 12/9이며, 젠슨 황 CEO는 12/10 하원 정보위원회 비공개 청문회에 출석합니다. 미 법무부는 싱가포르 클라우드 메가스피드를 통해 엔비디아 서버를 중국으로 우회 반출하려 한 혐의로 중국인 사업가를 지목했습니다(엔비디아는 기소 대상 아님). 같은 날 AMD -2.27%, 마이크론 -1.93%였고 필라델피아 반도체지수는 8,933.82(-0.65%)로 3거래일 연속 하락, 3일 낙폭 -10.7%입니다. 다만 SK하이닉스 ADR은 +2.45% 올랐습니다.";
    if (has("환율", "달러")) return "원/달러는 12/08 서울 외환시장에서 1,320.2원(+5.8원)에 마감했습니다. 1,313원으로 출발해 오전 1,311.7원까지 내렸다가, FOMC 경계감과 외국인 1조원 순매도가 겹쳐 1,320원대까지 올랐습니다. 달러인덱스는 104.68, 원/엔은 822.42원(+4.76)입니다. 12/09 FOMC에서 25bp 인상이 94.9% 반영돼 있고 점도표·워시 의장 기자회견이 관건입니다. 원화가 약세로 돌아선 만큼 JPM 같은 달러 자산의 원화 환산 수익에는 유리해졌습니다.";
    if (has("사도", "매수", "살까", "추가", "물타")) return "오늘 신호등은 '경계(caution)'입니다. 12/08 코스피는 -2.11% 출발을 뒤집고 5,328.41(+2.00%)로 반등했지만, 외국인은 1조65억원을 순매도했고 반도체지수는 3일째(3일 -10.7%) 밀렸습니다. 두산에너빌리티(49,700원)와 한국항공우주(108,700원)는 각각 20일선 45,545원·104,665원 위라 보유는 유지하되, 새로 사는 것은 미루십시오 — ① 오늘 밤 FOMC 결과(한국시간 12/10 새벽 4시, 25bp 인상 94.9%)와 점도표 ② 12/10 오전 브로드컴 실적·엔비디아 10-Q ③ 12/10 미 CPI ④ 두산은 외국인·기관 동반 매도에 60일선 61,768원까지 -19.5%, KAI는 60일선 111,910원 회복 실패 ⑤ 원전·시총 상위에서 두산이 소외. 47,700원(두산)·105,000원(KAI)이 종가로 지켜지고 외국인 순매수가 이어지는지 확인한 뒤 소량으로 검토하십시오.";
    if (has("사자", "주식 사자", "코인", "비트코인")) return "암호화폐는 이 앱이 다루는 범위가 아니고 변동성이 매우 큽니다. 오늘 증시 신호등은 '경계' — 12/08 코스피는 5,328.41(+2.00%)로 반등했지만 외국인 -1조65억 순매도였고, 미장은 나스닥 +0.84%로 올랐어도 필라델피아 반도체 -0.65%(3일 -10.7%)였습니다. 두산 49,700원(+0.30%)·KAI 108,700원(+0.46%)은 반등에 못 미쳤고, 오늘 밤 FOMC와 12/10 CPI가 남아 있어 반등이 나와도 확인 전 추격은 위험이 큽니다.";
    if (has("코스피", "시장", "증시", "장세")) return "코스피 5,328.41(+2.00%, 12/08), 코스닥 729.53(+3.15%)입니다. 코스피는 5,113.64(-2.11%)로 출발해 장 초반 5,105.98까지 밀렸다가 상승 전환했고, 오후 들어 오름폭을 키워 장중 고점(5,328.41)을 종가로 확정했습니다. 저점 대비 +222.43포인트입니다. 수급은 기관 +3,083억·기타법인 +9,142억 vs 외국인 -1조65억·개인 -2,175억이고, 기타법인 매수의 핵심은 SK하이닉스 자사주 매입 확대(일 35만→70만주)입니다. 간밤 미장은 다우 +0.63%·나스닥 +0.84%·반도체 -0.65%로 지수는 반등, 반도체는 약세였습니다. 오늘은 ① 5,328 돌파 유지 ② 오늘 밤 FOMC 결과와 점도표 ③ 브로드컴 실적·12/10 CPI ④ 외국인 순매수 전환이 관전 포인트입니다.";
    if (has("금리", "fomc", "연준")) return "미 10년물은 12/08 5.004%로 5%대를 유지했고 2년물은 4.83%로 올랐습니다. 연준은 12/8~9 FOMC를 열고 12/9(수) 오후 2시, 한국시간 12/10 오전 4시에 결과를 발표합니다. 금리선물은 25bp 인상 94.9%, 50bp 5.1%를 반영하고 있고, 인상 시 기준금리는 3.75~4.00%에서 4.00~4.25%가 됩니다. 케빈 워시 의장 취임 후 두 번째 인상입니다. 시장의 관심은 금리 결정 자체보다 2027년 점도표와 30분 뒤 워시 의장 기자회견입니다. 12/10 오후 10시 30분에는 미 11월 CPI가 나옵니다.";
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
