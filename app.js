(() => {
  "use strict";

  /* =========================================================
     constants & helpers
     ========================================================= */
  const STORAGE_KEY = "qingzhang.v1";
  const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

  const EXPENSE_CATS = [
    { key: "food", name: "餐饮", emoji: "🍜", color: "#c96045", bg: "#fbeae4" },
    { key: "transport", name: "交通", emoji: "🚇", color: "#437c8c", bg: "#e6eff1" },
    { key: "shopping", name: "购物", emoji: "🛍️", color: "#a8759b", bg: "#f4eaf1" },
    { key: "home", name: "居住", emoji: "🏠", color: "#7c8f55", bg: "#eef1e3" },
    { key: "fun", name: "娱乐", emoji: "🎬", color: "#c2923f", bg: "#f9f0dc" },
    { key: "health", name: "医疗", emoji: "💊", color: "#c06a78", bg: "#f8e8ea" },
    { key: "study", name: "学习", emoji: "📚", color: "#5676b6", bg: "#e9eef8" },
    { key: "social", name: "人情", emoji: "🎁", color: "#c98667", bg: "#faede6" },
    { key: "travel", name: "旅行", emoji: "✈️", color: "#3e8a79", bg: "#e4f2ee" },
    { key: "pet", name: "宠物", emoji: "🐈", color: "#9c7a5c", bg: "#f3ebe3" },
    { key: "other", name: "其他", emoji: "🧾", color: "#858c85", bg: "#edefea" }
  ];

  const INCOME_CATS = [
    { key: "salary", name: "工资", emoji: "💼", color: "#2f6b4f", bg: "#e3eee6" },
    { key: "bonus", name: "奖金", emoji: "🏆", color: "#c2923f", bg: "#f9f0dc" },
    { key: "invest", name: "理财", emoji: "📈", color: "#437c8c", bg: "#e6eff1" },
    { key: "parttime", name: "兼职", emoji: "💻", color: "#a8759b", bg: "#f4eaf1" },
    { key: "redpacket", name: "红包", emoji: "🧧", color: "#c96045", bg: "#fbeae4" },
    { key: "otherIncome", name: "其他", emoji: "✨", color: "#858c85", bg: "#edefea" }
  ];

  const ALL_CATS = [...EXPENSE_CATS, ...INCOME_CATS];
  const CAT_MAP = Object.fromEntries(ALL_CATS.map((c) => [c.key, c]));

  const ACCOUNTS = [
    { key: "wechat", name: "微信" },
    { key: "alipay", name: "支付宝" },
    { key: "bank", name: "银行卡" },
    { key: "cash", name: "现金" }
  ];
  const ACCOUNT_MAP = Object.fromEntries(ACCOUNTS.map((a) => [a.key, a]));

  const DEFAULT_SETTINGS = {
    budget: 6000,
    categoryBudgets: {
      food: 1600,
      transport: 400,
      shopping: 1000,
      fun: 600,
      home: 3000,
      study: 500
    }
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const pad2 = (n) => String(n).padStart(2, "0");
  const money = (n, digits = 2) =>
    Number(n || 0).toLocaleString("zh-CN", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });
  const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const todayISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  };
  const nowTime = () => {
    const d = new Date();
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  };
  const parseISO = (s) => {
    const [y, m, d] = String(s).split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  const dateISO = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const monthKeyOf = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  const monthKeyOfISO = (s) => String(s).slice(0, 7);
  const monthStart = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
  const shiftMonth = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
  const daysInMonth = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const sumBy = (list, fn) => list.reduce((acc, item) => acc + fn(item), 0);
  const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

  const sameMonth = (iso, d) => monthKeyOfISO(iso) === monthKeyOf(d);

  function monthLabel(d) {
    return `${d.getFullYear()}年${d.getMonth() + 1}月`;
  }

  function weekdayOf(iso) {
    return WEEKDAYS[parseISO(iso).getDay()];
  }

  function isTodayISO(iso) {
    return iso === todayISO();
  }

  function isYesterdayISO(iso) {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return iso === dateISO(d);
  }

  function changeText(current, previous) {
    if (!previous) return { text: "—", cls: "" };
    if (!current && !previous) return { text: "—", cls: "" };
    const pct = ((current - previous) / previous) * 100;
    if (Math.abs(pct) < 0.05) return { text: "持平", cls: "" };
    return {
      text: `${pct < 0 ? "↓" : "↑"} ${Math.abs(pct).toFixed(1)}%`,
      cls: pct < 0 ? "is-down" : "is-up"
    };
  }

  function compactMoney(v) {
    if (v >= 100000) return `${(v / 10000).toFixed(0)}万`;
    if (v >= 10000) return `${(v / 10000).toFixed(1)}万`;
    if (v >= 1000) return `${(v / 1000).toFixed(1)}k`;
    return String(Math.round(v));
  }

  function makeRng(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  /* =========================================================
     state & persistence
     ========================================================= */
  let state = {
    transactions: [],
    settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
    demo: true
  };

  let viewDate = monthStart(new Date());
  let activeTab = "home";
  let statsType = "expense";
  let query = "";
  let entry = null;
  let detailId = null;
  let budgetTarget = { mode: "total", cat: null };
  let pendingConfirm = null;
  let toastTimer = null;

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn("轻账：本地存储写入失败", err);
      toast("本地存储空间不足，数据未能保存");
    }
  }

  function normalizeTx(raw) {
    if (!raw || typeof raw !== "object") return null;
    const type = raw.type === "income" ? "income" : "expense";
    const amount = round2(Number(raw.amount));
    if (!Number.isFinite(amount) || amount <= 0) return null;
    let category = String(raw.category || "");
    if (!CAT_MAP[category] || !catsFor(type).some((c) => c.key === category)) {
      category = type === "income" ? "otherIncome" : "other";
    }
    let date = todayISO();
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw.date || "")) {
      const parsed = parseISO(raw.date);
      if (!Number.isNaN(parsed.getTime()) && dateISO(parsed) === raw.date) date = raw.date;
    }
    const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(raw.time || "") ? raw.time : "12:00";
    return {
      id: String(raw.id || uid()),
      type,
      amount,
      category,
      note: String(raw.note || "").slice(0, 60),
      date,
      time,
      account: ACCOUNT_MAP[raw.account] ? raw.account : "wechat",
      createdAt: Number(raw.createdAt) || Date.now()
    };
  }

  function load() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (_) {
      raw = null;
    }

    if (raw !== null) {
      try {
        const data = JSON.parse(raw);
        const txs = Array.isArray(data.transactions)
          ? data.transactions.map(normalizeTx).filter(Boolean)
          : [];
        const s = data.settings || {};
        state = {
          transactions: txs,
          settings: {
            budget: Math.max(0, Number(s.budget) || 0),
            categoryBudgets: { ...(s.categoryBudgets || {}) }
          },
          demo: Boolean(data.demo)
        };
        return;
      } catch (err) {
        console.warn("轻账：本地数据读取失败，将使用示例数据", err);
      }
    }

    state = {
      transactions: seedTransactions(),
      settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
      demo: true
    };
    persist();
  }

  /* ---------- demo data ---------- */
  function seedTransactions() {
    const now = new Date();
    const txs = [];
    let seq = 0;

    const templates = [
      { cat: "food", notes: ["早餐 豆浆油条", "公司楼下简餐", "燕麦拿铁", "晚餐 番茄牛腩", "水果店", "周末早午餐"], min: 8, max: 88 },
      { cat: "transport", notes: ["地铁通勤", "打车回家", "共享单车月卡"], min: 3, max: 46 },
      { cat: "shopping", notes: ["超市采购", "日用品补货", "换季袜子", "收纳盒"], min: 19, max: 238 },
      { cat: "fun", notes: ["电影票", "视频会员", "展览门票", "和朋友桌游"], min: 25, max: 168 },
      { cat: "health", notes: ["药店", "体检挂号", "维生素"], min: 18, max: 126 },
      { cat: "study", notes: ["新书", "线上课程", "笔记本"], min: 25, max: 199 },
      { cat: "social", notes: ["朋友生日礼物", "同事下午茶", "家庭聚餐"], min: 55, max: 320 },
      { cat: "travel", notes: ["周末短途", "高铁票", "民宿"], min: 86, max: 460 },
      { cat: "pet", notes: ["猫粮", "猫砂", "宠物驱虫"], min: 35, max: 188 },
      { cat: "other", notes: ["快递费", "修伞", "临时支出"], min: 5, max: 62 }
    ];

    for (let back = 5; back >= 0; back -= 1) {
      const base = new Date(now.getFullYear(), now.getMonth() - back, 1);
      const y = base.getFullYear();
      const m = base.getMonth();
      const dim = daysInMonth(base);
      const maxDay = back === 0 ? now.getDate() : dim;
      const rng = makeRng(y * 137 + m * 31 + 11);

      const add = (day, type, amount, category, note, account, time) => {
        const safeDay = Math.max(1, Math.min(maxDay, day));
        txs.push({
          id: `demo-${y}${pad2(m + 1)}-${pad2(safeDay)}-${seq++}`,
          type,
          amount: round2(amount),
          category,
          note,
          date: `${y}-${pad2(m + 1)}-${pad2(safeDay)}`,
          time: time || `${pad2(7 + Math.floor(rng() * 14))}:${pad2(Math.floor(rng() * 60))}`,
          account,
          createdAt: new Date(y, m, safeDay).getTime() + seq
        });
      };

      add(1, "expense", 2800, "home", "房租", "bank", "09:12");
      add(Math.min(6, maxDay), "expense", 78 + Math.round(rng() * 46), "home", "水电燃气", "alipay", "20:05");
      add(Math.min(15, maxDay), "expense", 59, "home", "手机话费", "alipay", "10:26");
      add(Math.min(10, maxDay), "income", 12800, "salary", "工资", "bank", "10:00");
      add(Math.min(18, maxDay), "income", round2(86 + rng() * 120), "invest", "基金收益", "alipay", "21:18");

      if (back % 2 === 0 && maxDay >= 22) {
        add(22, "income", 800, "parttime", "插画兼职", "wechat", "18:40");
      }
      if (back === 2) {
        add(Math.min(20, maxDay), "income", 2000, "bonus", "季度奖金", "bank", "15:30");
      }
      if (back === 0 && maxDay >= 8) {
        add(8, "income", 200, "redpacket", "朋友红包", "wechat", "12:18");
      }

      const picks = 17 + Math.floor(rng() * 5);
      for (let i = 0; i < picks; i += 1) {
        const t = templates[Math.floor(rng() * templates.length)];
        const day = 1 + Math.floor(rng() * maxDay);
        const amount = round2(t.min + rng() * (t.max - t.min));
        const note = t.notes[Math.floor(rng() * t.notes.length)];
        const account = ["wechat", "alipay", "wechat", "alipay", "bank", "cash"][Math.floor(rng() * 6)];
        add(day, "expense", amount, t.cat, note, account);
      }

      if (back === 0) {
        add(maxDay, "expense", 26, "food", "早餐 手冲咖啡", "wechat", "08:24");
        add(maxDay, "expense", 32.5, "food", "公司楼下简餐", "alipay", "12:16");
        add(maxDay, "expense", 6, "transport", "地铁通勤", "alipay", "18:42");
      }
    }

    return txs;
  }

  /* =========================================================
     derived data
     ========================================================= */
  function catsFor(type) {
    return type === "income" ? INCOME_CATS : EXPENSE_CATS;
  }

  function currentMonthTxs() {
    const key = monthKeyOf(viewDate);
    return state.transactions
      .filter((t) => monthKeyOfISO(t.date) === key)
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time) || b.createdAt - a.createdAt);
  }

  function totalsOf(txs) {
    const expense = sumBy(txs.filter((t) => t.type === "expense"), (t) => t.amount);
    const income = sumBy(txs.filter((t) => t.type === "income"), (t) => t.amount);
    return { expense: round2(expense), income: round2(income), balance: round2(income - expense) };
  }

  function categoryTotals(txs, type) {
    return catsFor(type)
      .map((cat) => ({
        ...cat,
        amount: round2(sumBy(txs.filter((t) => t.type === type && t.category === cat.key), (t) => t.amount)),
        count: txs.filter((t) => t.type === type && t.category === cat.key).length
      }))
      .filter((c) => c.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }

  function elapsedDays() {
    const today = new Date();
    if (monthKeyOf(viewDate) === monthKeyOf(today)) return today.getDate();
    if (viewDate < monthStart(today)) return daysInMonth(viewDate);
    return 1;
  }

  function isCurrentMonth() {
    return monthKeyOf(viewDate) === monthKeyOf(new Date());
  }

  /* =========================================================
     render: chrome / home
     ========================================================= */
  function renderChrome() {
    $$(".js-month-label").forEach((el) => {
      el.textContent = monthLabel(viewDate);
    });
    $("#backToCurrent").classList.toggle("is-hidden", isCurrentMonth());
    $$(".tab").forEach((tab) => {
      tab.classList.toggle("is-active", tab.dataset.tab === activeTab);
    });
  }

  function renderHome() {
    const txs = currentMonthTxs();
    const totals = totalsOf(txs);
    const budget = Number(state.settings.budget) || 0;
    const pct = budget > 0 ? (totals.expense / budget) * 100 : 0;
    const over = budget > 0 && totals.expense > budget;
    const [intPart, cents] = totals.expense.toFixed(2).split(".");
    const isNow = isCurrentMonth();
    const monthName = `${viewDate.getMonth() + 1}月`;
    const prevKey = monthKeyOf(shiftMonth(viewDate, -1));
    let prevList = state.transactions.filter((t) => monthKeyOfISO(t.date) === prevKey);
    if (isNow) {
      const cutoff = new Date().getDate();
      prevList = prevList.filter((t) => Number(t.date.slice(8, 10)) <= cutoff);
    }
    const prev = totalsOf(prevList);
    const change = changeText(totals.expense, prev.expense);
    const avg = elapsedDays() > 0 ? totals.expense / elapsedDays() : 0;

    $("#heroCard").innerHTML = `
      <div class="hero-top">
        <span class="hero-eyebrow">${isNow ? "本月支出" : `${monthName}支出`}</span>
        <button class="hero-chip" type="button" data-tab="budget">
          <svg><use href="#i-spark"/></svg>
          ${budget > 0 ? (over ? `已超支 ¥${money(totals.expense - budget, 0)}` : `预算已用 ${Math.round(pct)}%`) : "设置预算"}
        </button>
      </div>
      <div class="hero-amount">
        <span class="hero-currency">¥</span>
        <span class="hero-int">${Number(intPart).toLocaleString("zh-CN")}</span>
        <span class="hero-cents">.${cents}</span>
      </div>
      <div class="hero-bar ${over ? "is-over" : ""}">
        <i style="width:${budget > 0 ? Math.min(100, pct) : 0}%"></i>
      </div>
      <div class="hero-foot">
        <div class="hero-foot-cell is-income">
          <span>${isNow ? "本月收入" : `${monthName}收入`}</span>
          <strong>+¥${money(totals.income)}</strong>
        </div>
        <div class="hero-foot-cell">
          <span>${isNow ? "本月结余" : `${monthName}结余`}</span>
          <strong>${totals.balance < 0 ? "-" : ""}¥${money(Math.abs(totals.balance))}</strong>
        </div>
      </div>
    `;

    $("#insights").innerHTML = `
      <div class="insight">
        <span>日均支出</span>
        <strong>¥${money(avg, 0)}</strong>
      </div>
      <div class="insight">
        <span>${isNow ? "较上月同期" : "较上月"}</span>
        <strong class="${change.cls}">${change.text}</strong>
      </div>
      <div class="insight">
        <span>记账笔数</span>
        <strong>${txs.length} 笔</strong>
      </div>
    `;

    $("#listTitle").textContent = isNow ? "本月明细" : `${monthName}明细`;
    $("#listCount").textContent = query ? "搜索结果" : `${txs.length} 笔记录`;
    renderHomeList(txs);
  }

  function renderHomeList(allTxs) {
    const q = query.trim().toLowerCase();
    let list = allTxs;
    if (q) {
      list = allTxs.filter((t) => {
        const cat = CAT_MAP[t.category];
        return (
          t.note.toLowerCase().includes(q) ||
          (cat && cat.name.includes(q)) ||
          (ACCOUNT_MAP[t.account] && ACCOUNT_MAP[t.account].name.includes(q))
        );
      });
    }

    const container = $("#transactionList");
    const footer = $("#listFooter");

    if (!list.length) {
      footer.textContent = "";
      container.innerHTML = `
        <div class="empty">
          <div class="empty-art"><svg><use href="#${q ? "i-search" : "i-leaf"}"/></svg></div>
          <h3>${q ? "没有找到相关账单" : "这个月还没有账单"}</h3>
          <p>${q ? "换个关键词试试，或清空搜索查看全部。" : "从一杯咖啡开始，把每一笔都记得清楚一点。"}</p>
          ${
            q
              ? '<button class="btn ghost" type="button" data-action="clear-search">清空搜索</button>'
              : '<button class="btn primary" type="button" data-action="open-entry">记下第一笔</button>'
          }
        </div>
      `;
      return;
    }

    const groups = new Map();
    list.forEach((t) => {
      if (!groups.has(t.date)) groups.set(t.date, []);
      groups.get(t.date).push(t);
    });

    const dates = Array.from(groups.keys()).sort((a, b) => b.localeCompare(a));
    container.innerHTML = dates
      .map((date, idx) => {
        const dayTxs = groups.get(date);
        const t = totalsOf(dayTxs);
        const label = isTodayISO(date) ? "今天" : isYesterdayISO(date) ? "昨天" : `${parseISO(date).getMonth() + 1}月${parseISO(date).getDate()}日`;
        const sub =
          isTodayISO(date) || isYesterdayISO(date)
            ? `${parseISO(date).getMonth() + 1}月${parseISO(date).getDate()}日 · ${weekdayOf(date)}`
            : weekdayOf(date);
        return `
          <div class="day-group" style="animation-delay:${Math.min(idx * 35, 210)}ms">
            <div class="day-head">
              <div class="day-date"><b>${label}</b><span>${sub}</span></div>
              <div class="day-total">
                ${t.expense > 0 ? `支出 ¥${money(t.expense)}` : ""}
                ${t.income > 0 ? `<span class="income">收入 +¥${money(t.income)}</span>` : ""}
              </div>
            </div>
            <div class="tx-card">
              ${dayTxs
                .map((tx) => {
                  const cat = CAT_MAP[tx.category] || CAT_MAP.other;
                  return `
                    <button class="tx" type="button" data-action="open-detail" data-id="${tx.id}">
                      <span class="cat-icon" style="--cat-bg:${cat.bg}">${cat.emoji}</span>
                      <span class="tx-main">
                        <span class="tx-title">${escapeHTML(tx.note || cat.name)}</span>
                        <span class="tx-sub">${tx.time} · ${ACCOUNT_MAP[tx.account]?.name || "其他"}</span>
                      </span>
                      <span class="tx-amount ${tx.type === "income" ? "is-income" : ""}">¥${money(tx.amount)}</span>
                    </button>
                  `;
                })
                .join("")}
            </div>
          </div>
        `;
      })
      .join("");

    const shownExpense = sumBy(list.filter((t) => t.type === "expense"), (t) => t.amount);
    footer.textContent = q
      ? `找到 ${list.length} 笔 · 合计支出 ¥${money(shownExpense)}`
      : `已显示本月全部 ${list.length} 笔账单`;
  }

  function escapeHTML(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  /* =========================================================
     render: stats
     ========================================================= */
  function renderStats() {
    $$("#statsType button").forEach((b) => {
      const on = b.dataset.type === statsType;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    const txs = currentMonthTxs();
    const list = categoryTotals(txs, statsType);
    const total = round2(sumBy(list, (c) => c.amount));
    const count = txs.filter((t) => t.type === statsType).length;
    const typeName = statsType === "expense" ? "支出" : "收入";
    const box = $("#statsContent");

    let body = "";
    if (!list.length) {
      body = `
        <div class="empty">
          <div class="empty-art"><svg><use href="#i-chart"/></svg></div>
          <h3>这个月还没有${typeName}记录</h3>
          <p>记上几笔之后，这里会自动生成分类占比和趋势。</p>
          <button class="btn primary" type="button" data-action="open-entry">去记一笔</button>
        </div>
      `;
    } else {
      const circ = 2 * Math.PI * 54;
      let acc = 0;
      const segments = list
        .map((c) => {
          const frac = c.amount / total;
          const len = frac * circ;
          const gap = list.length > 1 ? Math.min(3, len * 0.18) : 0;
          const dash = Math.max(len - gap, 0.8);
          const offset = -acc * circ;
          acc += frac;
          return `<circle cx="70" cy="70" r="54" fill="none" stroke="${c.color}" stroke-width="15" stroke-dasharray="${dash.toFixed(2)} ${(circ - dash).toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"/>`;
        })
        .join("");

      body += `
        <section class="card donut-card">
          <div class="donut-wrap">
            <svg class="donut" viewBox="0 0 140 140" aria-hidden="true">
              <circle cx="70" cy="70" r="54" fill="none" stroke="#f0ece3" stroke-width="15"/>
              ${segments}
            </svg>
            <div class="donut-center">
              <span>${typeName}合计</span>
              <strong>¥${money(total, 0)}</strong>
              <small>${count} 笔</small>
            </div>
          </div>
          <div class="chart-caption">
            <span>日均 ¥${money(total / elapsedDays(), 0)}</span><i></i><span>共 ${list.length} 类</span>
          </div>
        </section>
        <section class="card">
          <div class="card-head"><h3>分类排行</h3><span>按${typeName}金额</span></div>
          <div class="rank-list">
            ${list
              .map(
                (c) => `
                <div class="rank-row">
                  <div class="rank-icon" style="--cat-bg:${c.bg}">${c.emoji}</div>
                  <div class="rank-main">
                    <div class="rank-top">
                      <span><span class="rank-name">${c.name}</span><span class="rank-pct">${((c.amount / total) * 100).toFixed(0)}%</span></span>
                    </div>
                    <div class="rank-bar"><i style="--cat-color:${c.color};width:${(c.amount / list[0].amount) * 100}%"></i></div>
                  </div>
                  <span class="rank-amount">¥${money(c.amount, 0)}</span>
                </div>
              `
              )
              .join("")}
          </div>
        </section>
      `;
    }

    const months = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = shiftMonth(viewDate, -i);
      const key = monthKeyOf(d);
      const mTxs = state.transactions.filter((t) => monthKeyOfISO(t.date) === key && t.type === statsType);
      months.push({
        label: `${d.getMonth() + 1}月`,
        amount: round2(sumBy(mTxs, (t) => t.amount)),
        current: key === monthKeyOf(viewDate)
      });
    }
    const max = Math.max(...months.map((m) => m.amount), 1);

    body += `
      <section class="card trend-card">
        <div class="card-head"><h3>近 6 个月${typeName}</h3><span>单位：元</span></div>
        <div class="trend">
          ${months
            .map(
              (m) => `
              <div class="trend-col ${m.current ? "is-current" : ""}" title="${m.label} ${typeName} ¥${money(m.amount)}">
                <span class="trend-val">${m.amount ? compactMoney(m.amount) : "0"}</span>
                <div class="trend-area"><div class="trend-bar" style="height:${m.amount ? Math.max(6, (m.amount / max) * 100) : 0}%"></div></div>
                <span class="trend-label">${m.label}</span>
              </div>
            `
            )
            .join("")}
        </div>
      </section>
    `;

    box.innerHTML = body;
  }

  /* =========================================================
     render: budget
     ========================================================= */
  function renderBudget() {
    const txs = currentMonthTxs();
    const totals = totalsOf(txs);
    const spent = totals.expense;
    const budget = round2(Number(state.settings.budget) || 0);
    const pct = budget > 0 ? (spent / budget) * 100 : 0;
    const remaining = round2(budget - spent);
    const over = budget > 0 && remaining < 0;
    const isNow = isCurrentMonth();
    const daysLeft = isNow ? Math.max(1, daysInMonth(viewDate) - new Date().getDate() + 1) : 0;
    const daily = daysLeft > 0 ? Math.max(0, remaining) / daysLeft : 0;
    const box = $("#budgetContent");

    let html = "";

    if (!budget) {
      html += `
        <div class="budget-empty">
          <div class="empty-art"><svg><use href="#i-wallet"/></svg></div>
          <h3>给这个月定个预算</h3>
          <p>设定一个舒服的上限，花钱时会更有数。<br>预算按自然月统计，随时可以调整。</p>
          <button class="btn primary" type="button" data-action="edit-budget">设置本月预算</button>
        </div>
        <div class="budget-metrics">
          <div><span>本月支出</span><strong>¥${money(spent, 0)}</strong></div>
          <div><span>预算剩余</span><strong>—</strong></div>
          <div><span>记账笔数</span><strong>${txs.length} 笔</strong></div>
        </div>
      `;
    } else {
      const circ = 2 * Math.PI * 58;
      const dash = Math.max(0, Math.min(100, pct) / 100) * circ;
      html += `
        <div class="budget-card">
          <div class="ring">
            <svg viewBox="0 0 132 132" aria-hidden="true">
              <circle cx="66" cy="66" r="58" fill="none" stroke="rgba(255,255,255,.13)" stroke-width="9"/>
              <circle cx="66" cy="66" r="58" fill="none" stroke="${over ? "#e6a08c" : "#d7e7d8"}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${circ - dash}"/>
            </svg>
            <div class="ring-center">
              <strong>${Math.round(pct)}%</strong>
              <span>已使用</span>
            </div>
          </div>
          <div class="budget-info">
            <span class="label">本月预算</span>
            <div class="total">¥${money(budget, 0)}</div>
            <div class="sub">
              已支出 <b>¥${money(spent, 0)}</b><br>
              ${over ? `已超出 <b>¥${money(Math.abs(remaining), 0)}</b>` : daysLeft > 0 ? `日均可用 <b>¥${money(daily, 0)}</b>` : `剩余 <b>¥${money(remaining, 0)}</b>`}
            </div>
            <button class="budget-edit" type="button" data-action="edit-budget">
              <svg><use href="#i-pencil"/></svg>调整预算
            </button>
          </div>
        </div>
        <div class="budget-metrics">
          <div><span>本月支出</span><strong>¥${money(spent, 0)}</strong></div>
          <div><span>${over ? "已超支" : "剩余预算"}</span><strong class="${over ? "is-warn" : ""}">¥${money(Math.abs(remaining), 0)}</strong></div>
          <div><span>预算进度</span><strong>${Math.round(pct)}%</strong></div>
        </div>
      `;
    }

    const cats = EXPENSE_CATS.map((cat) => {
      const catBudget = round2(Number(state.settings.categoryBudgets[cat.key]) || 0);
      const catSpent = round2(sumBy(txs.filter((t) => t.type === "expense" && t.category === cat.key), (t) => t.amount));
      return { ...cat, budget: catBudget, spent: catSpent };
    }).filter((c) => c.budget > 0);

    html += `
      <section class="card" style="margin-top:13px">
        <div class="card-head">
          <h3>分类预算</h3>
          <button class="text-btn" type="button" data-action="add-category-budget">+ 添加</button>
        </div>
        ${
          cats.length
            ? `<div class="cat-budget-list">
                ${cats
                  .map((c) => {
                    const cp = c.budget > 0 ? (c.spent / c.budget) * 100 : 0;
                    return `
                      <button class="cat-budget" type="button" data-action="edit-cat-budget" data-cat="${c.key}">
                        <span class="rank-icon" style="--cat-bg:${c.bg}">${c.emoji}</span>
                        <span class="cat-budget-main">
                          <span class="cat-budget-top">
                            <span class="cat-budget-name">${c.name}</span>
                            <span class="cat-budget-nums"><b>¥${money(c.spent, 0)}</b> / ¥${money(c.budget, 0)}</span>
                          </span>
                          <span class="cat-budget-bar"><i class="${cp > 100 ? "is-over" : ""}" style="width:${Math.min(100, cp)}%;background:${cp > 100 ? "" : c.color}"></i></span>
                        </span>
                        <svg><use href="#i-right"/></svg>
                      </button>
                    `;
                  })
                  .join("")}
              </div>`
            : `<p style="font-size:11.5px;line-height:1.75;color:var(--muted)">还没有分类预算。给餐饮、购物这些容易超支的分类单独设个上限，会更从容。</p>`
        }
      </section>
      <div class="tip-card">
        <svg><use href="#i-spark"/></svg>
        <span>${
          !budget
            ? "先设置一个本月预算，轻账会在每次记账后帮你计算剩余额度。"
            : over
              ? `这个月已经超出预算 ¥${money(Math.abs(remaining), 0)}。接下来可以优先用分类预算里还有余量的部分。`
              : isNow
                ? `按现在的节奏，本月还可花 ¥${money(Math.max(0, remaining), 0)}。每天大约 ¥${money(Math.max(0, remaining) / Math.max(1, daysLeft), 0)}，不用太克制。`
                : `这个月预算还剩 ¥${money(Math.max(0, remaining), 0)}，使用率 ${Math.round(pct)}%。回头看账，是为了下个月更从容。`
        }</span>
      </div>
    `;

    box.innerHTML = html;
  }

  /* =========================================================
     render: me
     ========================================================= */
  function renderMe() {
    const txs = state.transactions;
    const dates = new Set(txs.map((t) => t.date));
    const thisMonthCount = currentMonthTxs().length;
    const sortedDates = Array.from(dates).sort();
    const earliest = sortedDates[0] ? parseISO(sortedDates[0]) : null;
    const today = parseISO(todayISO());
    const days = earliest ? Math.max(1, Math.floor((today - earliest) / 86400000) + 1) : 0;

    $("#meContent").innerHTML = `
      <div class="profile-card">
        <div class="profile-top">
          <div class="profile-avatar"><svg><use href="#i-leaf"/></svg></div>
          <div>
            <div class="profile-name">轻账用户${state.demo ? ' <span class="demo-badge">示例数据</span>' : ""}</div>
            <div class="profile-since">${
              earliest
                ? `自 ${earliest.getFullYear()}年${earliest.getMonth() + 1}月 开始记账 · 已陪伴 ${days} 天`
                : "还没有开始记账，从今天记下第一笔吧"
            }</div>
          </div>
        </div>
        <div class="profile-stats">
          <div><strong>${txs.length}</strong><span>累计账单</span></div>
          <div><strong>${dates.size}</strong><span>记账天数</span></div>
          <div><strong>${thisMonthCount}</strong><span>本月笔数</span></div>
        </div>
      </div>

      <div class="menu-group">
        <div class="menu-label">数据管理</div>
        <div class="menu">
          <button class="menu-item" type="button" data-action="export-csv">
            <span class="menu-icon"><svg><use href="#i-download"/></svg></span>
            <span class="menu-text"><b>导出 CSV</b><small>Excel /  Numbers 可直接打开</small></span>
            <svg><use href="#i-right"/></svg>
          </button>
          <button class="menu-item" type="button" data-action="backup-json">
            <span class="menu-icon"><svg><use href="#i-download"/></svg></span>
            <span class="menu-text"><b>备份为 JSON</b><small>包含全部账单与预算，可恢复</small></span>
            <svg><use href="#i-right"/></svg>
          </button>
          <button class="menu-item" type="button" data-action="import-backup">
            <span class="menu-icon"><svg><use href="#i-upload"/></svg></span>
            <span class="menu-text"><b>导入备份</b><small>从 JSON 文件恢复账单</small></span>
            <svg><use href="#i-right"/></svg>
          </button>
        </div>
      </div>

      <div class="menu-group">
        <div class="menu-label">维护</div>
        <div class="menu">
          <button class="menu-item" type="button" data-action="reset-demo">
            <span class="menu-icon"><svg><use href="#i-spark"/></svg></span>
            <span class="menu-text"><b>恢复示例数据</b><small>生成近 6 个月的演示账单</small></span>
            <svg><use href="#i-right"/></svg>
          </button>
          <button class="menu-item is-danger" type="button" data-action="clear-all">
            <span class="menu-icon"><svg><use href="#i-trash"/></svg></span>
            <span class="menu-text"><b>清空所有账单</b><small>不可撤销，建议先备份</small></span>
            <svg><use href="#i-right"/></svg>
          </button>
        </div>
      </div>

      <p class="about-note">轻账 v1.0 · 本地优先<br>所有账单只保存在当前浏览器，不会上传到任何服务器。</p>
    `;
  }

  function renderAll() {
    renderChrome();
    renderHome();
    renderStats();
    renderBudget();
    renderMe();
  }

  /* =========================================================
     toast / sheets / modals
     ========================================================= */
  function toast(message) {
    const el = $("#toast");
    el.textContent = message;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2200);
  }

  function openSheet(sheet) {
    $("#backdrop").classList.add("is-visible");
    sheet.classList.add("is-open");
    sheet.setAttribute("aria-hidden", "false");
  }

  function closeSheets() {
    ["#entrySheet", "#detailSheet"].forEach((sel) => {
      const el = $(sel);
      el.classList.remove("is-open");
      el.setAttribute("aria-hidden", "true");
    });
    $("#backdrop").classList.remove("is-visible");
  }

  function openBudgetModal(mode, catKey) {
    budgetTarget = { mode, cat: catKey || null };
    const field = $("#budgetCatField");
    const catSelect = $("#budgetCat");
    const input = $("#budgetInput");

    catSelect.innerHTML = EXPENSE_CATS.map(
      (c) => `<option value="${c.key}">${c.emoji} ${c.name}</option>`
    ).join("");

    field.hidden = mode !== "add";

    if (mode === "total") {
      $("#budgetModalTitle").textContent = "设置本月预算";
      $("#budgetModalHint").textContent = "预算按自然月统计，可随时调整。填 0 可关闭预算提醒。";
      input.value = state.settings.budget ? state.settings.budget : "";
    } else if (mode === "add") {
      $("#budgetModalTitle").textContent = "添加分类预算";
      $("#budgetModalHint").textContent = "给容易超支的分类单独设上限，超支时会标红。";
      const unused = EXPENSE_CATS.find((c) => !(Number(state.settings.categoryBudgets[c.key]) > 0));
      catSelect.value = (unused || EXPENSE_CATS[0]).key;
      input.value = "";
    } else {
      const cat = CAT_MAP[catKey];
      $("#budgetModalTitle").textContent = `${cat ? cat.name : "分类"}预算`;
      const spent = round2(
        sumBy(
          currentMonthTxs().filter((t) => t.type === "expense" && t.category === catKey),
          (t) => t.amount
        )
      );
      $("#budgetModalHint").textContent = `本月已支出 ¥${money(spent)}。填 0 可移除这项预算。`;
      input.value = state.settings.categoryBudgets[catKey] || "";
    }

    $("#budgetModal").classList.add("is-visible");
    $("#budgetModal").setAttribute("aria-hidden", "false");
    setTimeout(() => {
      input.focus();
      input.select();
    }, 120);
  }

  function closeBudgetModal() {
    $("#budgetModal").classList.remove("is-visible");
    $("#budgetModal").setAttribute("aria-hidden", "true");
  }

  function saveBudget() {
    const raw = $("#budgetInput").value.trim();
    if (raw === "") {
      toast("请输入预算金额");
      return;
    }
    const value = round2(Number(raw));
    if (!Number.isFinite(value) || value < 0) {
      toast("请输入有效的金额");
      return;
    }

    if (budgetTarget.mode === "total") {
      state.settings.budget = value;
    } else {
      const cat = budgetTarget.mode === "add" ? $("#budgetCat").value : budgetTarget.cat;
      if (!cat) return;
      if (value === 0) delete state.settings.categoryBudgets[cat];
      else state.settings.categoryBudgets[cat] = value;
    }

    persist();
    closeBudgetModal();
    renderAll();
    toast(value > 0 ? "预算已更新" : "预算已清除");
  }

  function askConfirm({ title, text, okText = "确认删除", onConfirm }) {
    $("#confirmTitle").textContent = title;
    $("#confirmText").textContent = text;
    $("#confirmOk").textContent = okText;
    pendingConfirm = onConfirm;
    $("#confirmModal").classList.add("is-visible");
    $("#confirmModal").setAttribute("aria-hidden", "false");
  }

  function closeConfirm() {
    $("#confirmModal").classList.remove("is-visible");
    $("#confirmModal").setAttribute("aria-hidden", "true");
    pendingConfirm = null;
  }

  /* =========================================================
     entry sheet
     ========================================================= */
  function defaultEntryDate() {
    const today = new Date();
    if (isCurrentMonth()) return todayISO();
    if (viewDate < monthStart(today)) {
      const last = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0);
      return dateISO(last);
    }
    return todayISO();
  }

  function openEntry(tx = null) {
    closeSheets();
    detailId = null;

    const type = tx ? tx.type : "expense";
    entry = {
      mode: tx ? "edit" : "create",
      id: tx ? tx.id : null,
      type,
      amount: tx ? Number(tx.amount).toFixed(2) : "0",
      category: tx ? tx.category : catsFor(type)[0].key,
      date: tx ? tx.date : defaultEntryDate(),
      note: tx ? tx.note : "",
      account: tx ? tx.account : "wechat",
      time: tx ? tx.time : nowTime(),
      replaceOnDigit: Boolean(tx)
    };

    $("#entryDate").max = todayISO();
    $("#entryNote").value = entry.note;
    renderEntry();
    openSheet($("#entrySheet"));
  }

  function renderEntry() {
    $$("#entryType button").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.type === entry.type);
    });

    $("#catGrid").innerHTML = catsFor(entry.type)
      .map(
        (c) => `
        <button class="cat ${c.key === entry.category ? "is-active" : ""}" type="button" data-cat="${c.key}" style="--cat-color:${c.color};--cat-bg:${c.bg}">
          <span class="cat-emoji">${c.emoji}</span>
          <span>${c.name}</span>
        </button>
      `
      )
      .join("");

    $("#entryDate").value = entry.date;
    $("#entryAccount").value = entry.account;
    $("#entryNote").value = entry.note;
    $("#entryTitle").textContent = entry.mode === "edit" ? "编辑" : "记一笔";
    $("#catCount").textContent = `${catsFor(entry.type).length} 个分类`;

    const num = $("#amountNum");
    const shown = entry.amount === "0" ? "0.00" : entry.amount;
    num.textContent = shown;
    num.classList.toggle("is-placeholder", entry.amount === "0");
    num.classList.toggle("is-compact", shown.length > 10);
    $(".caret").classList.toggle("is-hidden", shown.length > 13);
  }

  function renderAmountOnly() {
    const num = $("#amountNum");
    const shown = entry.amount === "0" ? "0.00" : entry.amount;
    num.textContent = shown;
    num.classList.toggle("is-placeholder", entry.amount === "0");
    num.classList.toggle("is-compact", shown.length > 10);
    $(".caret").classList.toggle("is-hidden", shown.length > 13);
  }

  function appendAmount(digits) {
    if (entry.amount === "0") {
      entry.amount = digits === "00" ? "0" : digits;
      return;
    }
    const [intPart, dec] = entry.amount.split(".");
    if (dec !== undefined) {
      const room = 2 - dec.length;
      if (room <= 0) return;
      entry.amount += digits.slice(0, room);
    } else {
      if (intPart.length + digits.length > 7) return;
      entry.amount += digits;
    }
  }

  function pressKey(key) {
    if (key === "done") {
      saveEntry();
      return;
    }
    if (key === "back") {
      if (entry.replaceOnDigit) {
        entry.amount = "0";
        entry.replaceOnDigit = false;
      } else {
        entry.amount = entry.amount.slice(0, -1);
        if (!entry.amount) entry.amount = "0";
      }
      renderAmountOnly();
      return;
    }
    if (key === "clear") {
      entry.amount = "0";
      entry.replaceOnDigit = false;
      renderAmountOnly();
      return;
    }

    if (entry.replaceOnDigit && /^[0-9.]$/.test(key)) {
      entry.amount = "0";
      entry.replaceOnDigit = false;
    }

    if (key === ".") {
      if (!entry.amount.includes(".")) entry.amount += ".";
    } else if (key === "00") {
      appendAmount("00");
    } else if (/^\d$/.test(key)) {
      appendAmount(key);
    }
    renderAmountOnly();
  }

  function saveEntry() {
    if (!entry) return;
    const amount = round2(Number(entry.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      toast("请先输入金额");
      return;
    }
    const cat = CAT_MAP[entry.category];
    const date = entry.date || todayISO();
    const time = entry.mode === "edit" ? entry.time : nowTime();

    if (entry.mode === "edit") {
      const tx = state.transactions.find((t) => t.id === entry.id);
      if (!tx) {
        closeSheets();
        return;
      }
      Object.assign(tx, {
        type: entry.type,
        amount,
        category: entry.category,
        note: entry.note.trim(),
        date,
        account: entry.account
      });
    } else {
      state.transactions.push({
        id: uid(),
        type: entry.type,
        amount,
        category: entry.category,
        note: entry.note.trim(),
        date,
        time,
        account: entry.account,
        createdAt: Date.now()
      });
    }

    persist();
    viewDate = monthStart(parseISO(date));
    query = "";
    $("#searchInput").value = "";
    $("#searchBox").hidden = true;
    closeSheets();
    renderAll();
    switchTab("home");
    toast(entry.mode === "edit" ? "已更新这笔账单" : `已记一笔 · ${cat ? cat.name : ""} ¥${money(amount)}`);
    entry = null;
  }

  /* =========================================================
     detail / delete
     ========================================================= */
  function openDetail(id) {
    const tx = state.transactions.find((t) => t.id === id);
    if (!tx) return;
    detailId = id;
    const cat = CAT_MAP[tx.category] || CAT_MAP.other;
    const d = parseISO(tx.date);
    $("#detailContent").innerHTML = `
      <div class="detail-hero">
        <div class="detail-icon" style="--cat-bg:${cat.bg}">${cat.emoji}</div>
        <span class="detail-cat">${cat.name} · ${tx.type === "income" ? "收入" : "支出"}</span>
        <div class="detail-amount ${tx.type === "income" ? "is-income" : ""}">${tx.type === "income" ? "+" : "−"}¥${money(tx.amount)}</div>
        ${tx.note ? `<div class="detail-note">${escapeHTML(tx.note)}</div>` : ""}
      </div>
      <div class="detail-rows">
        <div class="detail-row"><span>日期</span><b>${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 · ${weekdayOf(tx.date)}</b></div>
        <div class="detail-row"><span>时间</span><b>${tx.time}</b></div>
        <div class="detail-row"><span>账户</span><b>${ACCOUNT_MAP[tx.account]?.name || "其他"}</b></div>
        <div class="detail-row"><span>分类</span><b>${cat.name}</b></div>
      </div>
      <div class="detail-actions">
        <button class="btn danger-ghost" type="button" data-action="detail-delete"><svg><use href="#i-trash"/></svg>删除</button>
        <button class="btn primary" type="button" data-action="detail-edit"><svg><use href="#i-pencil"/></svg>编辑这笔</button>
      </div>
    `;
    openSheet($("#detailSheet"));
  }

  function deleteDetail() {
    if (!detailId) return;
    const tx = state.transactions.find((t) => t.id === detailId);
    if (!tx) return;
    askConfirm({
      title: "删除这笔账单？",
      text: `${CAT_MAP[tx.category]?.name || ""} ¥${money(tx.amount)}，删除后无法恢复。`,
      okText: "删除",
      onConfirm: () => {
        state.transactions = state.transactions.filter((t) => t.id !== detailId);
        detailId = null;
        persist();
        closeSheets();
        renderAll();
        toast("已删除这笔账单");
      }
    });
  }

  /* =========================================================
     data actions
     ========================================================= */
  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  function exportCSV() {
    if (!state.transactions.length) {
      toast("还没有账单可以导出");
      return;
    }
    const rows = [["日期", "时间", "类型", "分类", "备注", "金额", "账户"]];
    const sorted = [...state.transactions].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    sorted.forEach((t) => {
      rows.push([
        t.date,
        t.time,
        t.type === "income" ? "收入" : "支出",
        CAT_MAP[t.category]?.name || "其他",
        t.note,
        t.amount.toFixed(2),
        ACCOUNT_MAP[t.account]?.name || "其他"
      ]);
    });
    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\r\n");
    downloadFile(`轻账-账单-${todayISO()}.csv`, "\ufeff" + csv, "text/csv;charset=utf-8");
    toast("CSV 已导出");
  }

  function backupJSON() {
    if (!state.transactions.length) {
      toast("还没有账单可以备份");
      return;
    }
    const payload = {
      app: "qingzhang",
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: state.settings,
      transactions: state.transactions
    };
    downloadFile(
      `轻账-备份-${todayISO()}.json`,
      JSON.stringify(payload, null, 2),
      "application/json;charset=utf-8"
    );
    toast("备份文件已生成");
  }

  async function importBackup(file) {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const rawList = Array.isArray(data) ? data : data && data.transactions;
      if (!Array.isArray(rawList)) throw new Error("invalid");
      const txs = rawList.map(normalizeTx).filter(Boolean);
      if (!txs.length) {
        toast("备份里没有可导入的账单");
        return;
      }
      state.transactions = txs;
      if (data && data.settings) {
        state.settings = {
          budget: Math.max(0, Number(data.settings.budget) || 0),
          categoryBudgets: { ...(data.settings.categoryBudgets || {}) }
        };
      }
      state.demo = false;
      persist();
      viewDate = monthStart(new Date());
      query = "";
      $("#searchInput").value = "";
      $("#searchBox").hidden = true;
      renderAll();
      toast(`已导入 ${txs.length} 笔账单`);
    } catch (err) {
      console.warn("轻账：备份导入失败", err);
      toast("备份文件无法识别，请选择轻账导出的 JSON");
    }
  }

  /* =========================================================
     events
     ========================================================= */
  function switchTab(name) {
    activeTab = name;
    $$(".view").forEach((v) => v.classList.toggle("is-active", v.id === `view-${name}`));
    renderChrome();
    if (name === "home") renderHome();
    if (name === "stats") renderStats();
    if (name === "budget") renderBudget();
    if (name === "me") renderMe();
    $("#views").scrollTop = 0;
  }

  function changeMonth(delta) {
    viewDate = shiftMonth(viewDate, delta);
    query = "";
    const search = $("#searchInput");
    if (search) search.value = "";
    $("#searchBox").hidden = true;
    renderAll();
    $("#views").scrollTop = 0;
  }

  function showSearch() {
    const box = $("#searchBox");
    box.hidden = false;
    const input = $("#searchInput");
    input.value = query;
    setTimeout(() => input.focus(), 40);
  }

  function hideSearch() {
    $("#searchBox").hidden = true;
    query = "";
    $("#searchInput").value = "";
    renderHome();
  }

  function initEvents() {
    document.addEventListener("click", (e) => {
      const tabBtn = e.target.closest("[data-tab]");
      if (tabBtn) {
        switchTab(tabBtn.dataset.tab);
        return;
      }

      const monthBtn = e.target.closest("[data-month]");
      if (monthBtn) {
        changeMonth(Number(monthBtn.dataset.month));
        return;
      }

      if (e.target.closest("#backToCurrent")) {
        viewDate = monthStart(new Date());
        query = "";
        $("#searchInput").value = "";
        $("#searchBox").hidden = true;
        renderAll();
        $("#views").scrollTop = 0;
        return;
      }

      if (e.target.closest("#addBtn")) {
        openEntry();
        return;
      }

      if (e.target.closest("#searchBtn")) {
        if ($("#searchBox").hidden) showSearch();
        else hideSearch();
        return;
      }

      if (e.target.closest("#clearSearch")) {
        query = "";
        $("#searchInput").value = "";
        $("#searchInput").focus();
        renderHome();
        return;
      }

      if (e.target.closest("#backdrop")) {
        closeSheets();
        return;
      }

      const actionEl = e.target.closest("[data-action]");
      if (!actionEl) return;
      const action = actionEl.dataset.action;

      if (action === "open-entry") {
        openEntry();
      } else if (action === "clear-search") {
        hideSearch();
      } else if (action === "open-detail") {
        openDetail(actionEl.dataset.id);
      } else if (action === "detail-edit") {
        const tx = state.transactions.find((t) => t.id === detailId);
        if (tx) openEntry(tx);
      } else if (action === "detail-delete") {
        deleteDetail();
      } else if (action === "edit-budget") {
        openBudgetModal("total");
      } else if (action === "add-category-budget") {
        openBudgetModal("add");
      } else if (action === "edit-cat-budget") {
        openBudgetModal("category", actionEl.dataset.cat);
      } else if (action === "export-csv") {
        exportCSV();
      } else if (action === "backup-json") {
        backupJSON();
      } else if (action === "import-backup") {
        $("#importFile").click();
      } else if (action === "reset-demo") {
        askConfirm({
          title: "恢复示例数据？",
          text: "当前账单会被近 6 个月的示例账单替换，预算设置也会恢复默认。",
          okText: "替换",
          onConfirm: () => {
            state.transactions = seedTransactions();
            state.settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
            state.demo = true;
            viewDate = monthStart(new Date());
            query = "";
            $("#searchInput").value = "";
            $("#searchBox").hidden = true;
            persist();
            renderAll();
            switchTab("home");
            toast("示例数据已恢复");
          }
        });
      } else if (action === "clear-all") {
        askConfirm({
          title: "清空所有账单？",
          text: "全部记账记录都会被删除，且无法撤销。建议先导出备份。",
          okText: "清空",
          onConfirm: () => {
            state.transactions = [];
            state.demo = false;
            query = "";
            $("#searchInput").value = "";
            $("#searchBox").hidden = true;
            persist();
            renderAll();
            switchTab("home");
            toast("所有账单已清空");
          }
        });
      }
    });

    $("#entryType").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-type]");
      if (!btn || !entry) return;
      entry.type = btn.dataset.type;
      if (!catsFor(entry.type).some((c) => c.key === entry.category)) {
        entry.category = catsFor(entry.type)[0].key;
      }
      renderEntry();
    });

    $("#statsType").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-type]");
      if (!btn) return;
      statsType = btn.dataset.type;
      $$("#statsType button").forEach((b) => {
        const on = b.dataset.type === statsType;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
      renderStats();
    });

    $("#catGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cat]");
      if (!btn || !entry) return;
      entry.category = btn.dataset.cat;
      renderEntry();
    });

    $("#keypad").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-key]");
      if (!btn || !entry) return;
      pressKey(btn.dataset.key);
    });

    $("#entryCancel").addEventListener("click", closeSheets);
    $("#detailClose").addEventListener("click", closeSheets);

    $("#entryDate").addEventListener("click", () => {
      const el = $("#entryDate");
      if (typeof el.showPicker === "function") {
        try {
          el.showPicker();
        } catch (_) {
          /* ignore */
        }
      }
    });

    $("#entryDate").addEventListener("change", (e) => {
      let value = e.target.value;
      if (!value) {
        e.target.value = entry ? entry.date : todayISO();
        return;
      }
      if (value > todayISO()) {
        value = todayISO();
        e.target.value = value;
        toast("不能选择未来的日期");
      }
      if (entry) entry.date = value;
    });

    $("#entryAccount").addEventListener("change", (e) => {
      if (entry) entry.account = e.target.value;
    });

    $("#entryNote").addEventListener("input", (e) => {
      if (entry) entry.note = e.target.value;
    });

    $("#searchInput").addEventListener("input", (e) => {
      query = e.target.value;
      renderHome();
    });

    $("#budgetCancel").addEventListener("click", closeBudgetModal);
    $("#budgetSave").addEventListener("click", saveBudget);
    $("#budgetInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") saveBudget();
    });
    $("#budgetModal").addEventListener("click", (e) => {
      if (e.target === $("#budgetModal")) closeBudgetModal();
    });

    $("#confirmCancel").addEventListener("click", closeConfirm);
    $("#confirmModal").addEventListener("click", (e) => {
      if (e.target === $("#confirmModal")) closeConfirm();
    });
    $("#confirmOk").addEventListener("click", () => {
      const fn = pendingConfirm;
      closeConfirm();
      if (typeof fn === "function") fn();
    });

    $("#importFile").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (file) await importBackup(file);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if ($("#confirmModal").classList.contains("is-visible")) closeConfirm();
        else if ($("#budgetModal").classList.contains("is-visible")) closeBudgetModal();
        else closeSheets();
      }
    });
  }

  /* =========================================================
     boot
     ========================================================= */
  load();
  renderAll();
  initEvents();
})();
