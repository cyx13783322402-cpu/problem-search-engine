/* 本地离线工作台交互脚本（零外部网络请求） */

const STATUS_LABELS = {
  computable: ['可计算', 'ok'],
  missing_quantity: ['待补物理量', 'warn'],
  missing_condition: ['待确认条件', 'warn'],
  ambiguous_variable: ['变量有歧义', 'warn'],
  condition_conflict: ['条件冲突', 'err'],
  out_of_domain: ['超出定义域', 'err'],
  invalid_expression: ['表达式无效', 'err'],
  read_only: ['仅查阅', 'ref'],
};

let currentOverrides = {
  extraKnownValues: {},
  mediumOverrides: {},
  slotBindings: {},
};

function renderTexSafe(el, tex, fallbackText) {
  if (tex && window.katex && typeof window.katex.render === 'function') {
    try {
      window.katex.render(tex, el, { displayMode: true, throwOnError: true });
      return;
    } catch (_err) {
      // 回退为可读纯文本
    }
  }
  el.textContent = fallbackText;
}

async function loadHealth() {
  const bar = document.getElementById('health-bar');
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    const modeTag = data.branchMode === 'multi-step-chaining' ? ` · 多步链式推导(≤${data.maxChainDepth}步)` : '';
    bar.textContent = `SQLite ${data.sqliteVersion} · Schema v${data.schemaVersion} · FTS5: 可用 · 已发布条目: ${data.publishedCount} 条${modeTag} · 本地地址: ${data.bindHost}`;
  } catch (err) {
    bar.textContent = `状态获取失败: ${err.message}`;
  }
}

function renderFacts(queryFacts) {
  const box = document.getElementById('facts-box');
  box.innerHTML = '';
  const targets = queryFacts.targetKindIds.length > 0 ? queryFacts.targetKindIds.join(', ') : '未显式指定';
  const header = document.createElement('div');
  header.innerHTML = `<strong>目标量：</strong>${targets} &nbsp;|&nbsp; <strong>概念词：</strong>${queryFacts.conceptTerms.slice(0, 6).join('、') || '无'}`;
  box.appendChild(header);

  const valFacts = queryFacts.facts.filter((f) => !f.isTarget);
  if (valFacts.length > 0) {
    const row = document.createElement('div');
    row.style.marginTop = '4px';
    for (const f of valFacts) {
      const chip = document.createElement('span');
      chip.className = 'fact-chip';
      const med = f.referenceMedium ? ` [${f.referenceMedium}]` : '';
      const obj = f.objectLabel ? ` (${f.objectLabel})` : '';
      const neg = f.negated ? ' [已否定]' : '';
      chip.textContent = `${f.span?.rawText ?? f.numericValue}${med}${obj}${neg}`;
      row.appendChild(chip);
    }
    box.appendChild(row);
  }
}

function renderChainResults(chainResults) {
  const container = document.getElementById('chain-results');
  if (!container) return;
  container.innerHTML = '';
  if (!Array.isArray(chainResults) || chainResults.length === 0) {
    return;
  }

  for (const ch of chainResults) {
    const card = document.createElement('div');
    card.className = 'card chain-card';

    const header = document.createElement('div');
    header.className = 'cand-header';
    const title = document.createElement('div');
    title.className = 'cand-title';
    title.textContent = `多步自动链式推导（${ch.totalSteps} 步）→ 求 ${ch.targetSymbol}`;
    const badge = document.createElement('span');
    badge.className = 'status-pill chain-pill';
    badge.textContent = `已自动串联 ${ch.totalSteps} 个公式`;
    header.append(title, badge);
    card.appendChild(header);

    const flow = document.createElement('div');
    flow.className = 'muted-text';
    flow.style.marginBottom = '8px';
    flow.textContent = `推导链：${ch.flowSummary}`;
    card.appendChild(flow);

    const ans = document.createElement('div');
    ans.className = 'answer-box';
    ans.textContent = `${ch.targetSymbol} ≈ ${ch.finalAnswer.formattedValue} ${ch.finalAnswer.unitSymbol}（未舍入：${ch.finalAnswer.rawValue}）`;
    card.appendChild(ans);

    const texGrid = document.createElement('div');
    texGrid.className = 'chain-tex-list';
    for (const st of ch.stepChain) {
      const item = document.createElement('div');
      item.className = 'chain-step-formula';
      const lbl = document.createElement('div');
      lbl.className = 'muted-text';
      lbl.textContent = `第 ${st.stepIndex} 步 · ${st.title} ⇒ ${st.producedSymbol} ≈ ${st.producedFormatted} ${st.producedUnit}`;
      const texEl = document.createElement('div');
      texEl.className = 'formula-preview';
      renderTexSafe(texEl, st.displayTex, st.displayText);
      item.append(lbl, texEl);
      texGrid.appendChild(item);
    }
    card.appendChild(texGrid);

    const stepsBox = document.createElement('div');
    stepsBox.className = 'steps-box';
    const stepsHeader = document.createElement('div');
    stepsHeader.className = 'steps-header';
    const stepsTitle = document.createElement('strong');
    stepsTitle.textContent = '多步联合标准解题过程（可直接抄写）';
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.textContent = '复制联合过程';
    copyBtn.addEventListener('click', () => {
      const plain = ch.combinedSteps.join('\n');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(plain).then(() => {
          copyBtn.textContent = '已复制';
          setTimeout(() => { copyBtn.textContent = '复制联合过程'; }, 1500);
        });
      }
    });
    stepsHeader.append(stepsTitle, copyBtn);
    stepsBox.appendChild(stepsHeader);
    for (const s of ch.combinedSteps) {
      const line = document.createElement('div');
      line.className = 'step-line';
      line.textContent = s;
      stepsBox.appendChild(line);
    }
    card.appendChild(stepsBox);

    container.appendChild(card);
  }
}

function renderExamResult(data) {
  renderFacts(data.queryFacts);
  renderChainResults(data.chainResults);

  const banner = document.getElementById('exam-banner');
  banner.className = 'hidden';
  if (!data.hasReliableMatch) {
    banner.className = 'warn-box';
    banner.textContent = '无可靠匹配：未命中专属公式名或足够独立证据。以下展开低证据条目供参考查阅：';
  }

  const list = document.getElementById('exam-candidates');
  list.innerHTML = '';

  for (const result of data.statsResults ?? []) {
    const card = document.createElement('div');
    card.className = 'card';
    const title = document.createElement('div');
    title.className = 'cand-title';
    title.textContent = result.title;
    card.appendChild(title);
    if (result.verdict) {
      const box = document.createElement('div');
      box.className = result.passed === true ? 'answer-box' : result.passed === false ? 'err-box' : 'warn-box';
      box.textContent = `判定：${result.verdict}`;
      card.appendChild(box);
    }
    for (const step of result.steps) {
      const line = document.createElement('div');
      line.className = 'step-line';
      line.textContent = step;
      card.appendChild(line);
    }
    list.appendChild(card);
  }

  if ((!data.results || data.results.length === 0) && !data.statsResults?.length && !data.chainResults?.length) {
    const empty = document.createElement('div');
    empty.className = 'card';
    empty.textContent = '无匹配公式，请补充求解目标或检查关键词。';
    list.appendChild(empty);
  }

  const visibleResults = data.results.flatMap((item) => {
    const shownSymbols = new Set([item.solveResult.targetSymbol]);
    const additional = [];
    for (const solveResult of item.solveResult.additionalResults ?? []) {
      if (shownSymbols.has(solveResult.targetSymbol)) continue;
      shownSymbols.add(solveResult.targetSymbol);
      const shownInChain = data.chainResults?.some((chain) =>
        chain.targetSymbol === solveResult.targetSymbol &&
        chain.finalAnswer.unitId === solveResult.numericResult?.unitId &&
        chain.finalAnswer.rawValue === solveResult.numericResult?.rawValue,
      );
      if (!shownInChain) additional.push({ ...item, solveResult });
    }
    return [item, ...additional];
  });
  for (const item of visibleResults) {
    const { candidate: c, solveResult: sr, revision: rev } = item;
    const card = document.createElement('div');
    card.className = 'card';

    const header = document.createElement('div');
    header.className = 'cand-header';
    const title = document.createElement('div');
    title.className = 'cand-title';
    title.textContent = `${c.title} · ${c.subject}`;

    const rightPills = document.createElement('div');
    rightPills.style.display = 'flex';
    rightPills.style.gap = '6px';
    const scorePill = document.createElement('span');
    scorePill.className = 'score-pill';
    scorePill.textContent = `匹配分 ${c.score} (目标${c.scoreBreakdown.targetScore}/概念${c.scoreBreakdown.conceptScore}/输入${c.scoreBreakdown.inputScore}/情境${c.scoreBreakdown.contextScore})`;
    const [sLabel, sCls] = STATUS_LABELS[sr.status] ?? [sr.status, 'warn'];
    const stPill = document.createElement('span');
    stPill.className = `status-pill ${sCls}`;
    stPill.textContent = sLabel;
    rightPills.append(scorePill, stPill);
    header.append(title, rightPills);
    card.appendChild(header);

    const texBox = document.createElement('div');
    texBox.className = 'formula-preview';
    renderTexSafe(texBox, sr.selectedExpression ? '' : c.displayTex, sr.selectedExpression ?? c.displayText);
    card.appendChild(texBox);

    if (c.matchedEvidences.length > 0) {
      const ev = document.createElement('div');
      ev.className = 'muted-text';
      ev.textContent = `匹配依据：${c.matchedEvidences.map((e) => e.description).join('；')}`;
      card.appendChild(ev);
    }

    if (sr.status === 'computable' && sr.numericResult) {
      const ans = document.createElement('div');
      ans.className = 'answer-box';
      ans.textContent = `${sr.targetSymbol} ≈ ${sr.numericResult.formattedValue} ${sr.numericResult.unitSymbol}（未舍入：${sr.numericResult.rawValue}）`;
      card.appendChild(ans);
    } else if (sr.status === 'read_only') {
      const rb = document.createElement('div');
      rb.className = 'ref-box';
      rb.textContent = sr.notes;
      card.appendChild(rb);
      if (rev.source) {
        const source = document.createElement('div');
        source.className = 'muted-text';
        source.textContent = `出处：${rev.source}`;
        card.appendChild(source);
      }
    }

    if (sr.domainErrors.length > 0) {
      const eb = document.createElement('div');
      eb.className = 'err-box';
      eb.textContent = sr.domainErrors.join('；');
      card.appendChild(eb);
    }

    if (sr.missingPaths.length > 0) {
      const mpTitle = document.createElement('div');
      mpTitle.className = 'warn-box';
      mpTitle.textContent = '补全以下任一路径即可计算（路径间为“或”关系）：';
      card.appendChild(mpTitle);

      sr.missingPaths.forEach((p, idx) => {
        const mp = document.createElement('div');
        mp.className = 'missing-path-card';
        const pt = document.createElement('div');
        pt.innerHTML = `<strong>路径 ${idx + 1}：</strong>${p.title}`;
        mp.appendChild(pt);

        for (const req of p.requirements) {
          const row = document.createElement('div');
          row.className = 'inline-fill-row';
          const lbl = document.createElement('span');
          lbl.textContent = req.promptText;
          row.appendChild(lbl);

          if (req.type === 'condition' && req.choices) {
            for (const ch of req.choices) {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.textContent = ch.label;
              btn.addEventListener('click', () => {
                if (ch.value === 'vacuum' || ch.value === 'medium') {
                  document.getElementById('override-medium').value = ch.value;
                  currentOverrides.mediumOverrides['slot-lambda0'] = ch.value;
                }
                runExamQuery();
              });
              row.appendChild(btn);
            }
          } else if (req.type === 'ambiguous_slot' && req.slotId && req.choices) {
            for (const ch of req.choices) {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.textContent = `绑定为：${ch.label}`;
              btn.addEventListener('click', () => {
                currentOverrides.slotBindings[req.slotId] = ch.value;
                runExamQuery();
              });
              row.appendChild(btn);
            }
          } else if (req.type === 'quantity' && req.slotId) {
            const slotDef = rev.slots.find((s) => s.slotId === req.slotId);
            const valInput = document.createElement('input');
            valInput.type = 'number';
            valInput.step = 'any';
            valInput.placeholder = `数值 (${slotDef?.canonicalUnitId ?? ''})`;
            const unitInput = document.createElement('input');
            unitInput.type = 'text';
            unitInput.value = slotDef?.canonicalUnitId ?? '1';
            unitInput.style.width = '80px';
            const applyBtn = document.createElement('button');
            applyBtn.type = 'button';
            applyBtn.textContent = '代入并重算';
            applyBtn.addEventListener('click', () => {
              const num = Number(valInput.value);
              if (!Number.isFinite(num)) return;
              currentOverrides.extraKnownValues[req.slotId] = {
                value: num,
                unitId: unitInput.value.trim() || '1',
              };
              runExamQuery();
            });
            row.append(valInput, unitInput, applyBtn);
          }
          mp.appendChild(row);
        }
        card.appendChild(mp);
      });
    }

    if (sr.bindings.length > 0) {
      const table = document.createElement('table');
      table.className = 'bindings-table';
      table.innerHTML = '<thead><tr><th>变量</th><th>题干/来源</th><th>换算 SI 值</th></tr></thead>';
      const tb = document.createElement('tbody');
      for (const b of sr.bindings) {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${b.displaySymbol}</td><td></td><td></td>`;
        tr.children[1].textContent = b.rawText ?? '-';
        tr.children[2].textContent = b.canonicalValue !== null ? `${b.canonicalValue} ${b.canonicalUnitId}` : '-';
        tb.appendChild(tr);
      }
      table.appendChild(tb);
      card.appendChild(table);
    }

    if (sr.steps.length > 0) {
      const stepsBox = document.createElement('div');
      stepsBox.className = 'steps-box';
      const stepsHeader = document.createElement('div');
      stepsHeader.className = 'steps-header';
      const stepsTitle = document.createElement('strong');
      stepsTitle.textContent = '标准解题过程（可直接抄写）';
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.textContent = '复制过程';
      copyBtn.addEventListener('click', () => {
        const plain = sr.steps.join('\n');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(plain).then(() => {
            copyBtn.textContent = '已复制';
            setTimeout(() => { copyBtn.textContent = '复制过程'; }, 1500);
          });
        }
      });
      stepsHeader.append(stepsTitle, copyBtn);
      stepsBox.appendChild(stepsHeader);
      for (const s of sr.steps) {
        const line = document.createElement('div');
        line.className = 'step-line';
        line.textContent = s;
        stepsBox.appendChild(line);
      }
      card.appendChild(stepsBox);
    }

    if (sr.status !== 'read_only' && sr.notes) {
      const nt = document.createElement('div');
      nt.className = 'muted-text';
      nt.style.marginTop = '6px';
      nt.textContent = `注意事项：${sr.notes}`;
      card.appendChild(nt);
    }

    list.appendChild(card);
  }

  const exSec = document.getElementById('excluded-section');
  const exList = document.getElementById('excluded-list');
  exList.innerHTML = '';
  if (data.excludedCandidates && data.excludedCandidates.length > 0) {
    exSec.classList.remove('hidden');
    for (const ex of data.excludedCandidates) {
      const d = document.createElement('div');
      d.className = 'err-box';
      d.textContent = `【${ex.title}】已排除：${ex.exclusionReasons.join('；')}`;
      exList.appendChild(d);
    }
  } else {
    exSec.classList.add('hidden');
  }
}

async function runExamQuery() {
  const text = document.getElementById('exam-input').value;
  const med = document.getElementById('override-medium').value;
  const overrides = {
    extraKnownValues: currentOverrides.extraKnownValues,
    mediumOverrides: { ...currentOverrides.mediumOverrides },
    slotBindings: { ...currentOverrides.slotBindings },
  };
  if (med) {
    overrides.mediumOverrides['slot-lambda0'] = med;
    overrides.mediumOverrides['slot-med-lambda'] = med;
  }

  const res = await fetch('/api/exam/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, overrides }),
  });
  const data = await res.json();
  renderExamResult(data);
}

// ---------- 1-on-1 拟合器 ----------

function drawLidtPlot(res) {
  const canvas = document.getElementById('lidt-canvas');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const padL = 55;
  const padR = 25;
  const padT = 20;
  const padB = 42;
  const W = canvas.width - padL - padR;
  const H = canvas.height - padT - padB;

  const xs = res.usedPoints.map((p) => p.fluence);
  const minX = Math.min(res.thresholdFluence, ...xs) * 0.92;
  const maxX = Math.max(...xs) * 1.05;
  const toX = (x) => padL + ((x - minX) / (maxX - minX)) * W;
  const toY = (pRatio) => padT + (1 - Math.max(-0.05, Math.min(1.05, pRatio))) * H;

  // 坐标轴
  ctx.strokeStyle = '#9aa5b5';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, padT + H);
  ctx.lineTo(padL + W, padT + H);
  ctx.stroke();

  ctx.fillStyle = '#4a5568';
  ctx.font = '12px sans-serif';
  ctx.fillText('100%', 12, toY(1) + 4);
  ctx.fillText('50%', 16, toY(0.5) + 4);
  ctx.fillText('0%', 22, toY(0) + 4);
  ctx.fillText(`H_th = ${res.thresholdFluence.toFixed(2)}`, toX(res.thresholdFluence) - 35, padT + H + 28);
  ctx.fillText('能量密度 H (J/cm²)', padL + W / 2 - 55, padT + H + 34);

  // 拟合直线（从零概率阈值画到最大点）
  const yAtMax = res.interceptA + res.slopeB * maxX;
  ctx.strokeStyle = '#1a5cd7';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(toX(res.thresholdFluence), toY(0));
  ctx.lineTo(toX(maxX), toY(yAtMax));
  ctx.stroke();

  // 零概率外推交点
  ctx.fillStyle = '#b3261e';
  ctx.beginPath();
  ctx.arc(toX(res.thresholdFluence), toY(0), 5, 0, Math.PI * 2);
  ctx.fill();

  // 实验数据点
  ctx.fillStyle = '#137333';
  for (const pt of res.usedPoints) {
    ctx.beginPath();
    ctx.arc(toX(pt.fluence), toY(pt.probabilityRatio), 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

async function runLidtFit() {
  const raw = document.getElementById('lidt-input').value;
  const excludeSaturated = document.getElementById('lidt-exclude-sat').checked;
  const points = [];
  for (const line of raw.split(/\r?\n/)) {
    const parts = line.trim().split(/[\s,;，；]+/).filter(Boolean);
    if (parts.length >= 2) {
      points.push({ fluence: Number(parts[0]), probability: Number(parts[1]) });
    }
  }

  const res = await fetch('/api/lidt/fit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ points, excludeSaturated }),
  });
  const data = await res.json();
  const out = document.getElementById('lidt-result');
  out.innerHTML = '';
  if (!data.ok) {
    out.innerHTML = `<div class="err-box">${data.message}</div>`;
    return;
  }
  const ans = document.createElement('div');
  ans.className = 'answer-box';
  ans.textContent = `零损伤概率激光损伤阈值 H_th ≈ ${data.thresholdFluence.toFixed(4)} J/cm²（R² = ${data.rSquared.toFixed(4)}）`;
  out.appendChild(ans);
  for (const step of data.steps) {
    const p = document.createElement('div');
    p.textContent = step;
    out.appendChild(p);
  }
  drawLidtPlot(data);
}

async function runScratchEvaluate() {
  const shape = document.getElementById('scratch-shape').value;
  const widthMm = Number(document.getElementById('scratch-width').value);
  const heightMm = Number(document.getElementById('scratch-height').value);
  const specPitsGrade = Number(document.getElementById('scratch-spec-s').value);
  const specScratchGrade = Number(document.getElementById('scratch-spec-b').value);

  const pits = [];
  for (const line of document.getElementById('scratch-pits').value.split(/\r?\n/)) {
    const parts = line.trim().split(/[\s,;，；]+/).filter(Boolean);
    if (parts.length >= 2) {
      pits.push({ count: Number(parts[0]), diameterMm: Number(parts[1]) });
    }
  }
  const scratches = [];
  for (const line of document.getElementById('scratch-lines').value.split(/\r?\n/)) {
    const parts = line.trim().split(/[\s,;，；]+/).filter(Boolean);
    if (parts.length >= 2) {
      scratches.push({
        count: Number(parts[0]),
        lengthMm: Number(parts[1]),
        grade: parts.length >= 3 ? Number(parts[2]) : undefined,
      });
    }
  }

  const res = await fetch('/api/scratch/evaluate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      shape,
      widthMm,
      heightMm,
      specPitsGrade,
      specScratchGrade,
      pits,
      scratches,
    }),
  });
  const data = await res.json();
  const out = document.getElementById('scratch-result');
  out.innerHTML = '';
  if (!data.ok) {
    out.innerHTML = `<div class="err-box">${data.message}</div>`;
    return;
  }
  const ans = document.createElement('div');
  ans.className = data.passed ? 'answer-box' : 'err-box';
  ans.textContent = `判定：${data.verdict}｜等效直径 D = ${data.equivalentDiameterMm} mm｜划痕累计 ${data.measuredTotalScratchLengthMm} mm (D/4 上限 ${data.allowedMaxScratchLengthMm} mm)`;
  out.appendChild(ans);
  for (const step of data.steps) {
    const p = document.createElement('div');
    p.textContent = step;
    out.appendChild(p);
  }
}

// ---------- 公式库管理 ----------

async function refreshLibrary() {
  const res = await fetch('/api/library/formulas');
  const data = await res.json();
  document.getElementById('lib-count').textContent = String(data.formulas.length);
  const list = document.getElementById('lib-list');
  list.innerHTML = '';

  for (const item of data.formulas) {
    const f = item.formula;
    const rev = item.draftRevision ?? item.publishedRevision;
    if (!rev) continue;
    const row = document.createElement('div');
    row.className = 'lib-item';

    const info = document.createElement('div');
    info.innerHTML = `<strong>${rev.title}</strong> (${rev.subject}) · 状态: <code>${f.status}</code> · <code>${rev.displayText}</code>`;
    const acts = document.createElement('div');
    acts.style.display = 'flex';
    acts.style.gap = '6px';

    if (item.draftRevision) {
      const pubBtn = document.createElement('button');
      pubBtn.textContent = '发布草稿';
      pubBtn.addEventListener('click', async () => {
        await fetch('/api/library/publish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ formulaId: f.formulaId, revisionId: item.draftRevision.revisionId }),
        });
        refreshLibrary();
        loadHealth();
      });
      acts.appendChild(pubBtn);
    }

    if (f.status === 'published') {
      const archBtn = document.createElement('button');
      archBtn.textContent = '归档';
      archBtn.addEventListener('click', async () => {
        await fetch('/api/library/archive', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ formulaId: f.formulaId }),
        });
        refreshLibrary();
        loadHealth();
      });
      acts.appendChild(archBtn);
    } else if (f.status === 'archived') {
      const restBtn = document.createElement('button');
      restBtn.textContent = '恢复';
      restBtn.addEventListener('click', async () => {
        await fetch('/api/library/restore', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ formulaId: f.formulaId }),
        });
        refreshLibrary();
        loadHealth();
      });
      acts.appendChild(restBtn);
    }

    row.append(info, acts);
    list.appendChild(row);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadHealth();
  runExamQuery();
  runLidtFit();
  refreshLibrary();

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      const tabId = `tab-${btn.getAttribute('data-tab')}`;
      document.getElementById(tabId).classList.add('active');
    });
  });

  document.getElementById('exam-run-btn').addEventListener('click', () => {
    currentOverrides = { extraKnownValues: {}, mediumOverrides: {}, slotBindings: {} };
    runExamQuery();
  });

  document.getElementById('exam-clear-btn').addEventListener('click', () => {
    document.getElementById('exam-input').value = '';
    document.getElementById('override-medium').value = '';
    currentOverrides = { extraKnownValues: {}, mediumOverrides: {}, slotBindings: {} };
    runExamQuery();
  });

  document.getElementById('override-medium').addEventListener('change', runExamQuery);

  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('exam-input').value = btn.getAttribute('data-prompt') ?? '';
      document.getElementById('override-medium').value = '';
      currentOverrides = { extraKnownValues: {}, mediumOverrides: {}, slotBindings: {} };
      runExamQuery();
    });
  });

  document.getElementById('lidt-fit-btn').addEventListener('click', runLidtFit);
  document.getElementById('scratch-eval-btn').addEventListener('click', runScratchEvaluate);

  document.getElementById('draft-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formulaId = document.getElementById('draft-id').value.trim();
    const rev = {
      revisionId: `rev-${formulaId}-${Date.now()}`,
      formulaId,
      versionNumber: 1,
      status: 'draft',
      title: document.getElementById('draft-title').value.trim(),
      subject: document.getElementById('draft-subject').value.trim(),
      displayTex: document.getElementById('draft-tex').value.trim(),
      displayText: document.getElementById('draft-text').value.trim(),
      readOnlyReference: true,
      keywords: document.getElementById('draft-keywords').value.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
      notes: document.getElementById('draft-notes').value.trim(),
      source: '本机手动录入',
      slots: [],
      solveForms: [],
      conditions: [],
      examples: [],
    };
    await fetch('/api/library/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rev),
    });
    refreshLibrary();
  });

  document.getElementById('lib-refresh-btn').addEventListener('click', refreshLibrary);

  document.getElementById('import-file-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const pack = JSON.parse(text);
    const res = await fetch('/api/library/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pack, decisions: [], dryRun: false }),
    });
    const report = await res.json();
    document.getElementById('import-report').textContent =
      `导入结果：committed=${report.committed}，新增=${report.insertedCount}，跳过=${report.skippedCount}，冲突=${report.conflicts.length}，错误=${report.errors.length}`;
    refreshLibrary();
    loadHealth();
  });
});
