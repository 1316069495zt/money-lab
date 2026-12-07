(function () {
  const DATA = window.LAB_DATA;
  const STORAGE_KEY = "money_first_principles_notebook_v1";
  const THEME_KEY = "money_lab_theme_v1";

  // State
  let state = {
    formula: { traffic: 1200, conv: 2.5, price: 99, leverage: 1.8, activePreset: "" },
    decayStage: "stage1",
    combinator: {
      skill: "ai_web",
      audience: "ecom",
      format: "tool"
    },
    generatedBlueprints: [],
    caseFilter: "全部",
    caseSearch: "",
    radarPlatform: "xianyu",
    radarKeyword: "跨境电商",
    validatorTitle: "",
    validatorScores: {},
    notebook: []
  };

  DATA.validatorDims.forEach((d) => {
    state.validatorScores[d.id] = d.defaultVal;
  });

  // Load persisted theme & notebook
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    }
    const savedNotes = localStorage.getItem(STORAGE_KEY);
    if (savedNotes) {
      state.notebook = JSON.parse(savedNotes);
    } else {
      state.notebook = JSON.parse(JSON.stringify(DATA.initialNotebook));
    }
  } catch (e) {
    state.notebook = JSON.parse(JSON.stringify(DATA.initialNotebook));
  }

  function saveNotebook() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.notebook));
    } catch (e) {}
    updateNotebookBadge();
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }

  function formatMoney(num) {
    return "¥" + Math.round(num).toLocaleString("zh-CN");
  }

  // ================= 1. FORMULA SANDBOX =================
  function renderFormulaPresets() {
    const wrap = document.getElementById("presetPills");
    wrap.innerHTML = DATA.presets
      .map(
        (p) =>
          `<button class="pill-btn ${state.formula.activePreset === p.id ? "active" : ""}" data-preset="${p.id}">${p.name}</button>`
      )
      .join("");
    wrap.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = DATA.presets.find((x) => x.id === btn.dataset.preset);
        if (!preset) return;
        state.formula = {
          traffic: preset.traffic,
          conv: preset.conv,
          price: preset.price,
          leverage: preset.leverage,
          activePreset: preset.id
        };
        syncFormulaInputs();
        updateFormulaResult(preset.note);
        renderFormulaPresets();
      });
    });
  }

  function syncFormulaInputs() {
    document.getElementById("slTraffic").value = state.formula.traffic;
    document.getElementById("slConv").value = state.formula.conv;
    document.getElementById("slPrice").value = state.formula.price;
    document.getElementById("slLeverage").value = state.formula.leverage;
  }

  function updateFormulaResult(customNote) {
    const { traffic, conv, price, leverage } = state.formula;
    const customers = traffic * (conv / 100);
    const monthly = customers * price * leverage;
    const yearly = monthly * 12;

    document.getElementById("valTraffic").textContent = `${traffic.toLocaleString()} 人/月`;
    document.getElementById("valConv").textContent = `${conv.toFixed(1)}%`;
    document.getElementById("valPrice").textContent = `¥${price}`;
    document.getElementById("valLeverage").textContent = `${leverage.toFixed(1)}x`;
    document.getElementById("monthlyOut").textContent = formatMoney(monthly);
    document.getElementById("yearlyOut").textContent = `折合年化约 ${formatMoney(yearly)} · 月均成交约 ${Math.max(1, Math.round(customers))} 单`;

    let diag = customNote || "";
    if (!diag) {
      if (traffic < 400 && price < 150) {
        diag = "💡 第一性原理诊断：当前『流量低 + 客单价低』双低。新手最容易犯的错是在没流量时卖 9.9 元的东西——请先把客单价提到 ¥199+（做重度痛点代办），哪怕每月只成交 10 单也能先活下来！";
      } else if (conv < 1.2) {
        diag = "💡 第一性原理诊断：『信任转化率』偏低。不要急着发更多帖子引流，先补齐 3 张前后对比强烈的交付样板图或提供低门槛试用，转化率翻倍等同于流量翻倍！";
      } else if (leverage <= 1.2 && monthly > 5000) {
        diag = "💡 第一性原理诊断：你已经验证了真需求，但困在『手停口停』的时间陷阱里。下一步请把交付过程里 70% 的重复动作写成脚本或 SOP 模板，拉高杠杆系数！";
      } else {
        diag = "💡 第一性原理诊断：四个乘数结构均衡！记住：先跑通『1 个精准渠道 × 1 个具体痛点 = 第 1 笔 ¥100』，再逐项放大乘数。";
      }
    }
    document.getElementById("formulaDiag").textContent = diag;
  }

  function initFormulaListeners() {
    const bind = (id, key) => {
      document.getElementById(id).addEventListener("input", (e) => {
        state.formula[key] = parseFloat(e.target.value);
        state.formula.activePreset = "";
        renderFormulaPresets();
        updateFormulaResult();
      });
    };
    bind("slTraffic", "traffic");
    bind("slConv", "conv");
    bind("slPrice", "price");
    bind("slLeverage", "leverage");
  }

  // ================= 2. ARBITRAGE DECAY SWITCHER =================
  function renderDecaySection() {
    const tabsEl = document.getElementById("decayTabs");
    const detailEl = document.getElementById("decayDetail");
    tabsEl.innerHTML = DATA.decayStages
      .map(
        (s) =>
          `<button class="stage-tab ${state.decayStage === s.id ? "active" : ""}" data-stage="${s.id}">${s.tab}</button>`
      )
      .join("");

    const cur = DATA.decayStages.find((s) => s.id === state.decayStage) || DATA.decayStages[0];
    detailEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
        <strong style="font-size:15px;">${cur.tab}</strong>
        <span class="arch-tag ${cur.id === "stage3" ? "tag-vermilion" : cur.id === "stage1" ? "tag-emerald" : "tag-ochre"}">${cur.badge}</span>
      </div>
      <p>${cur.summary}</p>
      <div><strong>真实利润水位：</strong>${cur.profit}</div>
      <div><strong>市场识别信号：</strong>${cur.signal}</div>
      <div style="margin-top:4px;font-weight:700;color:var(--ink);">${cur.action}</div>
    `;

    tabsEl.querySelectorAll("[data-stage]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.decayStage = btn.dataset.stage;
        renderDecaySection();
      });
    });
  }

  // ================= 3. IDEA COMBINATOR ENGINE =================
  const SPECIFIC_ANGLES = {
    "ai_web|ecom": {
      name: "跨境卖家专属『多站点尺码表换算 + 毛利汇损实时计算器』单页工具",
      deliverable: "一个点开即用的清爽工具页：粘贴国内 1688 厘米/克重参数，一键换算欧美英制并生成合规白底尺码图与各站点真实净利。",
      first100: [
        "花半天用 AI 写出单页原型，内置亚马逊美站/欧站常见佣金率与单位换算。",
        "在小红书/知无不言发一篇《做了个免费小页面，10秒把1688厘米尺码转成美标高清白底图》实测动图。",
        "基础单张免费，批量导出/保存店铺品牌水印版解锁码收 ¥29.9（卖出 4 份即破百元闭环）。"
      ]
    },
    "ai_web|local_biz": {
      name: "社区精品店『高颜值可交互电子价目表 + 预约拼单页』轻定制",
      deliverable: "帮美甲店、独立摄影师、私房烘焙做一个手机点开极快、带筛选报价预算计算器的精致 H5 菜单/作品集页。",
      first100: [
        "提前做好 1 套『日式美甲款式计价器』和 1 套『私房蛋糕尺寸定制预览页』样板。",
        "在小红书搜同城新开业工作室，挑 10 家还在发模糊图片价目表的店主，发去专属预览链接。",
        "首单体验价 ¥168 包改好店名图片上线，跑通第 1 单即超百元。"
      ]
    },
    "ai_web|creators": {
      name: "知识博主专用『金句动态卡片 + 交互式数据图表』生成器",
      deliverable: "输入一段枯燥对比数据或播客金句，一键导出高清 SVG/PNG 杂志风信息图或可嵌入网页的动态图表。",
      first100: [
        "先挑 3 位财经/科技腰部博主的最新长文，用你的工具帮他们做成惊艳的杂志感一图流。",
        "评论区或私信发给博主无偿使用，同时在闲鱼/小红书挂『商业汇报/科普动态SVG信息图定制 ¥99/张』。",
        "等定制满 5 单后，把高频样式开放成 ¥19.9 自助网页工具。"
      ]
    },
    "automation|office": {
      name: "月底财务/行政『多表异构 Excel 对账清洗 + 标书格式一键校准』脚本代办",
      deliverable: "针对表头不一致的几十张分店报表/考勤表/对账单，写专属 Python/VBA 一键合并核对工具。",
      first100: [
        "录制一段 25 秒对比视频：左边 40 张杂乱表格点击运行，3 秒生成带异常高亮的总表。",
        "闲鱼上架『Excel 复杂跨表合并/自动化脚本定制，先看演示再拍，¥60 起』。",
        "接下前 2 个小单即可破百元，并把通用清洗模块沉淀成你自己的代码库。"
      ]
    }
  };

  function buildBlueprint(skillId, audId, fmtId) {
    const skill = DATA.skills.find((s) => s.id === skillId);
    const aud = DATA.audiences.find((a) => a.id === audId);
    const fmt = DATA.formats.find((f) => f.id === fmtId);
    const special = SPECIFIC_ANGLES[`${skillId}|${audId}`];

    const title = special
      ? `${special.name}（${fmt.label.split("（")[0]}版）`
      : `面向【${aud.label}】的${skill.label} × ${fmt.label.split("（")[0]}`;

    const deliverable = special
      ? special.deliverable
      : `利用你「${skill.core}」的优势，专门针对${aud.label}最头疼的「${aud.pain.split("、")[0]}」问题，交付一套即拿即用的${fmt.label.split("（")[0]}。`;

    const steps = special
      ? special.first100
      : [
          `去【${aud.where.split("、")[0]}】搜最近 7 天大家抱怨最多的 3 个具体细节，挑 1 个最窄的切口做出 1 份真实前后对比样板（绝不空手聊）。`,
          `按「${fmt.priceRange}」的新手破冰下限标价，在闲鱼与小红书同步发实测过程图（标题直接写清帮谁省了多少时间）。`,
          `前 3 位客户哪怕手动辅助也要超预期交付，拿到真实好评截图后提价 50%，并把重复步骤固化成「${fmt.leverage}」。`
        ];

    return {
      id: `bp_${skillId}_${audId}_${fmtId}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      title,
      skillLabel: skill.label,
      audLabel: aud.label,
      fmtLabel: fmt.label,
      priceRange: fmt.priceRange,
      pain: aud.pain,
      where: aud.where,
      deliverable,
      leverage: fmt.leverage,
      steps
    };
  }

  function renderCombinatorSelectors() {
    const renderGroup = (elId, items, stateKey) => {
      const el = document.getElementById(elId);
      el.innerHTML = items
        .map(
          (item) =>
            `<button class="choice-chip ${state.combinator[stateKey] === item.id ? "selected" : ""}" data-id="${item.id}">${item.label}</button>`
        )
        .join("");
      el.querySelectorAll("[data-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.combinator[stateKey] = btn.dataset.id;
          renderCombinatorSelectors();
          generateCurrentSelection();
        });
      });
    };

    renderGroup("skillChips", DATA.skills, "skill");
    renderGroup("audChips", DATA.audiences, "audience");
    renderGroup("fmtChips", DATA.formats, "format");
  }

  function generateCurrentSelection() {
    const primary = buildBlueprint(state.combinator.skill, state.combinator.audience, state.combinator.format);
    // Also offer 1 complementary adjacent leverage angle so user can compare fast-cash vs high-leverage!
    const altFmt = state.combinator.format === "service" ? "tool" : "service";
    const secondary = buildBlueprint(state.combinator.skill, state.combinator.audience, altFmt);
    state.generatedBlueprints = [primary, secondary];
    renderBlueprints();
  }

  function rollRandomIdeas() {
    const rSkill = DATA.skills[Math.floor(Math.random() * DATA.skills.length)].id;
    const rAud = DATA.audiences[Math.floor(Math.random() * DATA.audiences.length)].id;
    const rFmt = DATA.formats[Math.floor(Math.random() * DATA.formats.length)].id;
    state.combinator = { skill: rSkill, audience: rAud, format: rFmt };
    renderCombinatorSelectors();
    generateCurrentSelection();
    showToast("🎲 已为你随机碰撞出一组新切口！");
  }

  function renderBlueprints() {
    const container = document.getElementById("blueprintResults");
    container.innerHTML = state.generatedBlueprints
      .map(
        (bp, idx) => `
      <article class="blueprint-card">
        <div class="blueprint-top">
          <span class="arch-tag ${idx === 0 ? "tag-vermilion" : "tag-emerald"}">
            ${idx === 0 ? "当前选中组合 · 主方案" : "进阶对照 · 互补形态"}
          </span>
          <span class="case-price">${bp.priceRange}</span>
        </div>
        <h3 class="blueprint-title">${bp.title}</h3>
        <div class="blueprint-kv">
          <div><strong>🎯 真实痛点锚定：</strong>${bp.pain}</div>
          <div><strong>📦 具体交付什么：</strong>${bp.deliverable}</div>
          <div><strong>🔍 去哪找首批付费人：</strong>${bp.where}</div>
          <div><strong>⚙️ 放大杠杆路径：</strong>${bp.leverage}</div>
        </div>
        <div class="mvp-steps">
          <strong>⚡ 48 小时赚到首笔 ¥100 最小闭环：</strong>
          <ol>
            ${bp.steps.map((s) => `<li>${s}</li>`).join("")}
          </ol>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:auto;padding-top:6px;">
          <button class="btn btn-primary btn-sm" data-save-bp="${idx}">★ 存入我的实验本</button>
          <button class="btn btn-secondary btn-sm" data-score-bp="${idx}">⚖️ 送去试金石打分</button>
        </div>
      </article>
    `
      )
      .join("");

    container.querySelectorAll("[data-save-bp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const bp = state.generatedBlueprints[parseInt(btn.dataset.saveBp, 10)];
        addIdeaToNotebook(bp.title, "灵感碰撞机", `获客阵地：${bp.where}\n首单动作：${bp.steps[0]}`);
      });
    });

    container.querySelectorAll("[data-score-bp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const bp = state.generatedBlueprints[parseInt(btn.dataset.scoreBp, 10)];
        document.getElementById("validatorIdeaInput").value = bp.title;
        state.validatorTitle = bp.title;
        document.getElementById("sec-validator").scrollIntoView({ behavior: "smooth" });
        showToast("已填入点子试金石，请根据实际情况微调打分！");
      });
    });
  }

  // ================= 4. CASE SKELETON LIBRARY =================
  function renderCaseLibrary() {
    const allTags = ["全部", "零成本起步", "技术/AI加杠杆", "高客单服务", "信息差套利", "被动复购数字资产", "适合内向者"];
    const tagWrap = document.getElementById("caseFilterTags");
    tagWrap.innerHTML = allTags
      .map(
        (t) =>
          `<button class="pill-btn ${state.caseFilter === t ? "active" : ""}" data-tag="${t}">${t}</button>`
      )
      .join("");

    tagWrap.querySelectorAll("[data-tag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.caseFilter = btn.dataset.tag;
        renderCaseLibrary();
      });
    });

    const kw = state.caseSearch.trim().toLowerCase();
    const filtered = DATA.cases.filter((c) => {
      const matchTag = state.caseFilter === "全部" || c.tags.includes(state.caseFilter);
      const matchKw =
        !kw ||
        c.title.toLowerCase().includes(kw) ||
        c.who.toLowerCase().includes(kw) ||
        c.pain.toLowerCase().includes(kw) ||
        c.channel.toLowerCase().includes(kw);
      return matchTag && matchKw;
    });

    const grid = document.getElementById("casesGrid");
    if (filtered.length === 0) {
      grid.innerHTML = `<div class="panel-card" style="grid-column:1/-1;text-align:center;color:var(--ink-muted);">没有找到匹配的拆解案例，试试清空搜索词或切换标签。</div>`;
      return;
    }

    grid.innerHTML = filtered
      .map(
        (c) => `
      <article class="case-card">
        <div class="case-header">
          <span class="arch-tag tag-navy">${c.category}</span>
          <span class="case-price">${c.price}</span>
        </div>
        <h3 class="case-title">${c.title}</h3>
        <ul class="skeleton-list">
          <li><span>【谁在掏钱】</span>${c.who}</li>
          <li><span>【真痛点源头】</span>${c.pain}</li>
          <li><span>【精准获客口】</span>${c.channel}</li>
          <li><span>【杠杆放大器】</span>${c.leverage}</li>
          <li><span>【首单测试法】</span>${c.mvp}</li>
        </ul>
        <div class="case-footer">
          <div style="display:flex;gap:4px;flex-wrap:wrap;">
            ${c.tags.map((t) => `<span style="font-size:11px;color:var(--ink-muted);">#${t}</span>`).join(" ")}
          </div>
          <button class="btn btn-secondary btn-sm" data-save-case="${c.id}">+ 收入实验本</button>
        </div>
      </article>
    `
      )
      .join("");

    grid.querySelectorAll("[data-save-case]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = DATA.cases.find((x) => x.id === btn.dataset.saveCase);
        if (item) {
          addIdeaToNotebook(item.title, "骨架拆解库", `首单测试法：${item.mvp}\n流量入口：${item.channel}`);
        }
      });
    });
  }

  // ================= 5. PAIN-POINT SIGNAL RADAR =================
  function renderRadar() {
    const tabsEl = document.getElementById("radarPlatformTabs");
    tabsEl.innerHTML = DATA.radarPlatforms
      .map(
        (p) =>
          `<button class="pill-btn ${state.radarPlatform === p.id ? "active" : ""}" data-plat="${p.id}">${p.name.split("（")[0]}</button>`
      )
      .join("");

    tabsEl.querySelectorAll("[data-plat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.radarPlatform = btn.dataset.plat;
        renderRadar();
      });
    });

    const cur = DATA.radarPlatforms.find((p) => p.id === state.radarPlatform) || DATA.radarPlatforms[0];
    document.getElementById("radarTip").textContent = `📌 ${cur.name}挖掘心法：${cur.tip}`;

    const kw = state.radarKeyword.trim() || "行业关键词";
    const listEl = document.getElementById("radarQueries");
    listEl.innerHTML = cur.templates
      .map((tpl) => {
        const q = tpl.replace("{kw}", kw);
        return `
        <div class="query-row">
          <span class="query-code">${q}</span>
          <button class="btn btn-secondary btn-sm" data-copy="${q.replace(/"/g, "&quot;")}">复制搜索词</button>
        </div>
      `;
      })
      .join("");

    listEl.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const text = btn.dataset.copy;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => showToast(`已复制：「${text}」`));
        } else {
          showToast(`搜索词：${text}`);
        }
      });
    });
  }

  // ================= 6. 7D FIRST-PRINCIPLES VALIDATOR =================
  function renderValidator() {
    const container = document.getElementById("validatorSliders");
    container.innerHTML = DATA.validatorDims
      .map(
        (d) => `
      <div style="margin-bottom:10px;">
        <div class="dim-row">
          <span style="font-weight:700;">${d.name.split("（")[0]}</span>
          <input type="range" min="1" max="10" step="1" value="${state.validatorScores[d.id]}" data-vdim="${d.id}" />
          <span class="slider-val" id="vval_${d.id}" style="text-align:right;font-weight:700;">${state.validatorScores[d.id]}/10</span>
        </div>
        <div style="font-size:11.5px;color:var(--ink-muted);">${d.hint}</div>
      </div>
    `
      )
      .join("");

    container.querySelectorAll("[data-vdim]").forEach((inp) => {
      inp.addEventListener("input", (e) => {
        const id = inp.dataset.vdim;
        state.validatorScores[id] = parseInt(e.target.value, 10);
        document.getElementById(`vval_${id}`).textContent = `${state.validatorScores[id]}/10`;
        updateValidatorVerdict();
      });
    });

    updateValidatorVerdict();
  }

  function updateValidatorVerdict() {
    let weightedSum = 0;
    let totalWeight = 0;
    DATA.validatorDims.forEach((d) => {
      weightedSum += state.validatorScores[d.id] * d.weight;
      totalWeight += 10 * d.weight;
    });

    const compliance = state.validatorScores.compliance;
    let finalScore = Math.round((weightedSum / totalWeight) * 100);
    const scoreEl = document.getElementById("validatorScoreOut");
    const verdictEl = document.getElementById("validatorVerdict");

    if (compliance <= 4) {
      scoreEl.textContent = "一票否决";
      scoreEl.style.color = "var(--vermilion)";
      verdictEl.innerHTML = `<strong>⛔ 合规红线预警：</strong>涉及越权抓取隐私、灰黑产或违规套利的事情，短期看似来钱快，实则不仅面临法律风险，且<strong>永远无法积累个人品牌、复购与公开杠杆</strong>。真正的赚钱高手只做能坦荡写在阳光下复利十年的事。`;
      return;
    }

    scoreEl.textContent = `${finalScore} 分`;
    if (finalScore >= 76) {
      scoreEl.style.color = "var(--emerald)";
      verdictEl.innerHTML = `<strong>🟢 高潜黄金小切口（强烈建议本周末测单）：</strong>痛点真实、已有付费习惯且能快速验证！千万别再花两周“准备学习”，今天下午就做出 1 张样板图去闲鱼/小红书挂出你的第一个报价。`;
    } else if (finalScore >= 58) {
      scoreEl.style.color = "var(--ochre)";
      verdictEl.innerHTML = `<strong>🟡 中等可行（需收窄切口后再启动）：</strong>检查一下得分低于 6 分的单项——如果是『获客不明』，先去雷达区搜 20 个潜在客户在哪；如果是『48h难验证』，把做软件改成先人工代办 3 单。`;
    } else {
      scoreEl.style.color = "var(--vermilion)";
      verdictEl.innerHTML = `<strong>🔴 伪需求或卖铲子红海警告：</strong>大概率是自己脑补出来的“痒点”，或者已经是全网营销号教烂了的分母项目。建议果断换切口，用上方的『灵感碰撞机』重新寻找有人正在喊疼的具体场景。`;
    }
  }

  // ================= 7. LAB NOTEBOOK (LOCALSTORAGE) =================
  function addIdeaToNotebook(title, source, notes) {
    const clean = (title || "").trim();
    if (!clean) {
      showToast("请先输入点子名称！");
      return;
    }
    state.notebook.unshift({
      id: "exp_" + Date.now(),
      title: clean,
      status: "idea",
      source: source || "手动记录",
      notes: notes || "下一步最小动作：花 2 小时做 1 个真实样板，发出去看有没有陌生人问价。"
    });
    saveNotebook();
    renderNotebook();
    showToast("★ 已加入你的『¥100 闭环实验本』！");
  }

  function updateNotebookBadge() {
    const badge = document.getElementById("notebookCount");
    if (badge) badge.textContent = state.notebook.length;
  }

  function renderNotebook() {
    updateNotebookBadge();
    const grid = document.getElementById("notebookGrid");
    if (state.notebook.length === 0) {
      grid.innerHTML = `<div class="panel-card" style="grid-column:1/-1;text-align:center;color:var(--ink-muted);">实验本还是空的，快从上方『灵感碰撞机』或『骨架拆解库』挑几个切口加进来吧！</div>`;
      return;
    }

    grid.innerHTML = state.notebook
      .map(
        (item) => `
      <div class="note-card" data-status="${item.status}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span class="arch-tag tag-ochre">${item.source}</span>
          <select class="note-status-select" data-status-id="${item.id}">
            <option value="idea" ${item.status === "idea" ? "selected" : ""}>💡 待验证灵感</option>
            <option value="testing" ${item.status === "testing" ? "selected" : ""}>🚀 48h 挂单实测中</option>
            <option value="validated" ${item.status === "validated" ? "selected" : ""}>💰 已跑通首笔 ¥100+</option>
            <option value="archived" ${item.status === "archived" ? "selected" : ""}>📁 已复盘归档</option>
          </select>
        </div>
        <h4 style="font-family:var(--font-serif);font-size:16.5px;line-height:1.35;">${item.title}</h4>
        <textarea class="note-textarea" data-note-id="${item.id}" placeholder="记录你的获客测试反馈、询单话术或踩坑复盘...">${item.notes || ""}</textarea>
        <div style="display:flex;justify-content:flex-end;">
          <button class="pill-btn" data-del-id="${item.id}">删除记录</button>
        </div>
      </div>
    `
      )
      .join("");

    grid.querySelectorAll("[data-status-id]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const target = state.notebook.find((x) => x.id === sel.dataset.statusId);
        if (target) {
          target.status = sel.value;
          saveNotebook();
          renderNotebook();
          if (sel.value === "validated") {
            showToast("🎉 恭喜跑通陌生人付费闭环！接下来思考怎么加杠杆放大！");
          }
        }
      });
    });

    grid.querySelectorAll("[data-note-id]").forEach((ta) => {
      ta.addEventListener("input", () => {
        const target = state.notebook.find((x) => x.id === ta.dataset.noteId);
        if (target) {
          target.notes = ta.value;
          saveNotebook();
        }
      });
    });

    grid.querySelectorAll("[data-del-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.notebook = state.notebook.filter((x) => x.id !== btn.dataset.delId);
        saveNotebook();
        renderNotebook();
      });
    });
  }

  function exportNotebookMarkdown() {
    const statusMap = {
      idea: "待验证灵感",
      testing: "48h 挂单实测中",
      validated: "已跑通首笔 ¥100+",
      archived: "已复盘归档"
    };
    const lines = [
      "# 赚钱第一性原理 · 我的 ¥100 最小闭环实验本",
      "",
      `> 导出日期：${new Date().toLocaleDateString("zh-CN")}`,
      "> 底层公理：在别人已经在付费的地方，更便宜/更快/更省心地解决一个具体的真麻烦。",
      ""
    ];
    state.notebook.forEach((item, i) => {
      lines.push(`## ${i + 1}. ${item.title}`);
      lines.push(`- **当前进度**：${statusMap[item.status] || item.status}`);
      lines.push(`- **灵感来源**：${item.source}`);
      lines.push(`- **实验与复盘笔记**：\n  ${(item.notes || "").replace(/\n/g, "\n  ")}`);
      lines.push("");
    });
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "赚钱第一性原理-实验本.md";
    a.click();
    URL.revokeObjectURL(url);
    showToast("📄 已导出 Markdown 实验报告！");
  }

  // ================= INIT =================
  document.addEventListener("DOMContentLoaded", () => {
    // Theme toggle
    document.getElementById("themeToggle").addEventListener("click", () => {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      if (isDark) {
        document.documentElement.removeAttribute("data-theme");
        try { localStorage.setItem(THEME_KEY, "light"); } catch (e) {}
      } else {
        document.documentElement.setAttribute("data-theme", "dark");
        try { localStorage.setItem(THEME_KEY, "dark"); } catch (e) {}
      }
    });

    // Formula init
    renderFormulaPresets();
    syncFormulaInputs();
    updateFormulaResult();
    initFormulaListeners();

    // Decay section
    renderDecaySection();

    // Combinator
    renderCombinatorSelectors();
    generateCurrentSelection();
    document.getElementById("btnRollRandom").addEventListener("click", rollRandomIdeas);

    // Case library
    renderCaseLibrary();
    document.getElementById("caseSearchInput").addEventListener("input", (e) => {
      state.caseSearch = e.target.value;
      renderCaseLibrary();
    });

    // Radar
    renderRadar();
    document.getElementById("radarKwInput").addEventListener("input", (e) => {
      state.radarKeyword = e.target.value;
      renderRadar();
    });

    // Validator
    renderValidator();
    document.getElementById("btnSaveValidated").addEventListener("click", () => {
      const val = document.getElementById("validatorIdeaInput").value.trim() || "未命名评估点子";
      const scoreText = document.getElementById("validatorScoreOut").textContent;
      addIdeaToNotebook(val, `试金石评估(${scoreText})`, "已完成 7 维第一性原理打分，准备设计 48 小时最小测试样板。");
    });

    // Notebook
    renderNotebook();
    document.getElementById("btnAddCustomNote").addEventListener("click", () => {
      const inp = document.getElementById("customNoteInput");
      if (!inp.value.trim()) {
        showToast("请先输入你想测试的赚钱想法！");
        return;
      }
      addIdeaToNotebook(inp.value.trim(), "自研灵感", "");
      inp.value = "";
    });
    document.getElementById("btnExportMd").addEventListener("click", exportNotebookMarkdown);
  });
})();
