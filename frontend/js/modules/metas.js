// metas.js - Planilha Hierárquica de Planejamento Orçamentário, Validação por Período e Aba de Metas

const planningSheetState = {
  id_cc: '',
  saveScope: 'mes', // 'mes' | 'base'
  search: '',
  expandedCcs: new Set(),
  expandedGroups: new Set(),
  initializedExpansion: false,
  data: null,
  dirtyMap: new Map() // id_categoria -> { valor_limite, natureza }
};

document.addEventListener('routeChanged', (e) => {
  const { path } = e.detail;
  if (path === '/metas' && appState.hasModuleAccess('premium')) {
    initMetasView();
  }
});

function formatBRL(v) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v || 0));
}

async function initMetasView() {
  setupTabsMetas();
  await setupPlanningControls();
  await loadAndRenderPlanningAndGoals();
}

function setupTabsMetas() {
  const btns = document.querySelectorAll('.btn-tab[data-target^="tab-orc"], .btn-tab[data-target^="tab-metas"]');
  btns.forEach((btn) => {
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);

    newBtn.addEventListener('click', () => {
      document.querySelectorAll('.btn-tab[data-target^="tab-orc"], .btn-tab[data-target^="tab-metas"]').forEach((b) => {
        b.classList.remove('active');
        b.style.borderBottomColor = 'transparent';
        b.style.color = 'var(--text-muted)';
        b.style.fontWeight = '500';
      });
      const p1 = document.getElementById('tab-orc-mensal');
      const p2 = document.getElementById('tab-metas-longo');
      if (p1) p1.style.display = 'none';
      if (p2) p2.style.display = 'none';

      newBtn.classList.add('active');
      newBtn.style.borderBottomColor = 'var(--primary-color)';
      newBtn.style.color = 'var(--text-color)';
      newBtn.style.fontWeight = '600';
      const target = document.getElementById(newBtn.getAttribute('data-target'));
      if (target) target.style.display = 'block';
    });
  });
}

async function setupPlanningControls() {
  const inpMonth = document.getElementById('plan-period-month');
  const btnPrev = document.getElementById('plan-prev-month');
  const btnNext = document.getElementById('plan-next-month');
  const selCc = document.getElementById('plan-filter-cc');
  const selScope = document.getElementById('plan-save-scope');
  const btnCopyPrev = document.getElementById('btn-plan-copy-prev');
  const btnSave = document.getElementById('btn-plan-save');
  const inpSearch = document.getElementById('plan-sheet-search');
  const btnLvl1 = document.getElementById('btn-plan-lvl1');
  const btnLvl2 = document.getElementById('btn-plan-lvl2');
  const btnLvl3 = document.getElementById('btn-plan-lvl3');

  if (inpMonth) inpMonth.value = appState.getActivePeriod();
  if (selScope) selScope.value = planningSheetState.saveScope;
  if (inpSearch) inpSearch.value = planningSheetState.search;

  if (selCc && !CONFIG.USE_MOCKS) {
    try {
      const ccs = await appState.fetchCentrosCusto();
      selCc.innerHTML = '<option value="">Todos os Centros de Custo</option>';
      ccs.forEach((c) => {
        const opt = document.createElement('option');
        opt.value = c.id_cc || c.id;
        opt.textContent = `${c.centro_custo || c.nome}${c.is_padrao ? ' (Padrão)' : ''}`;
        selCc.appendChild(opt);
      });
      selCc.value = planningSheetState.id_cc;
    } catch (err) {
      console.warn('Erro ao popular centros de custo na planilha:', err);
    }
  }

  const guardUnsavedBeforeSwitch = () => {
    if (planningSheetState.dirtyMap.size > 0) {
      return window.confirm('Existem valores alterados não salvos na planilha. Deseja descartar as edições e trocar de período?');
    }
    return true;
  };

  inpMonth?.addEventListener('change', () => {
    if (!inpMonth.value) return;
    if (!guardUnsavedBeforeSwitch()) {
      inpMonth.value = appState.getActivePeriod();
      return;
    }
    planningSheetState.dirtyMap.clear();
    appState.setActivePeriod(inpMonth.value);
    loadAndRenderPlanningAndGoals();
  });

  btnPrev?.addEventListener('click', () => {
    if (!guardUnsavedBeforeSwitch()) return;
    planningSheetState.dirtyMap.clear();
    const next = appState.shiftIsoMonth(appState.getActivePeriod(), -1);
    appState.setActivePeriod(next);
    if (inpMonth) inpMonth.value = next;
    loadAndRenderPlanningAndGoals();
  });

  btnNext?.addEventListener('click', () => {
    if (!guardUnsavedBeforeSwitch()) return;
    planningSheetState.dirtyMap.clear();
    const next = appState.shiftIsoMonth(appState.getActivePeriod(), 1);
    appState.setActivePeriod(next);
    if (inpMonth) inpMonth.value = next;
    loadAndRenderPlanningAndGoals();
  });

  selCc?.addEventListener('change', () => {
    planningSheetState.id_cc = selCc.value;
    loadAndRenderPlanningAndGoals();
  });

  selScope?.addEventListener('change', () => {
    planningSheetState.saveScope = selScope.value;
    updateSaveButtonUI();
  });

  inpSearch?.addEventListener('input', () => {
    planningSheetState.search = inpSearch.value.trim().toLowerCase();
    renderPlanningSpreadsheet();
  });

  btnLvl1?.addEventListener('click', () => {
    planningSheetState.expandedCcs.clear();
    planningSheetState.expandedGroups.clear();
    renderPlanningSpreadsheet();
  });

  btnLvl2?.addEventListener('click', () => {
    (planningSheetState.data?.arvore || []).forEach((cc) => planningSheetState.expandedCcs.add(cc.id_cc));
    planningSheetState.expandedGroups.clear();
    renderPlanningSpreadsheet();
  });

  btnLvl3?.addEventListener('click', () => {
    (planningSheetState.data?.arvore || []).forEach((cc) => {
      planningSheetState.expandedCcs.add(cc.id_cc);
      (cc.grupos || []).forEach((g) => planningSheetState.expandedGroups.add(g.id_grupo));
    });
    renderPlanningSpreadsheet();
  });

  btnCopyPrev?.addEventListener('click', async () => {
    const destYm = appState.getActivePeriod();
    const prevYm = appState.shiftIsoMonth(destYm, -1);
    if (!window.confirm(`Copiar os valores planejados de ${appState.formatIsoMonthLabel(prevYm)} para ${appState.formatIsoMonthLabel(destYm)}?`)) {
      return;
    }
    btnCopyPrev.disabled = true;
    try {
      const res = await appState.copiarPlanejamento({ origem: prevYm, destino: destYm });
      planningSheetState.dirtyMap.clear();
      alert(res.message || 'Planejamento copiado com sucesso.');
      await loadAndRenderPlanningAndGoals();
    } catch (err) {
      alert('Aviso: ' + err.message);
    } finally {
      btnCopyPrev.disabled = false;
    }
  });

  btnSave?.addEventListener('click', async () => {
    if (planningSheetState.dirtyMap.size === 0) return;
    const escopo = planningSheetState.saveScope;
    const competencia = appState.getActivePeriod();
    const itens = [];
    for (const [id_categoria, edit] of planningSheetState.dirtyMap.entries()) {
      itens.push({
        id_categoria,
        valor_limite: edit.valor_limite,
        natureza: edit.natureza,
        ...(edit.limpar_ajuste_mes ? { limpar_ajuste_mes: true } : {})
      });
    }

    btnSave.disabled = true;
    btnSave.textContent = 'Salvando...';
    try {
      await appState.salvarPlanejamentoBatch({ escopo, competencia, itens });
      planningSheetState.dirtyMap.clear();
      await loadAndRenderPlanningAndGoals();
    } catch (err) {
      alert('Erro ao salvar planejamento: ' + err.message);
      updateSaveButtonUI();
    }
  });
}

function updateSaveButtonUI() {
  const btnSave = document.getElementById('btn-plan-save');
  const indicator = document.getElementById('plan-dirty-indicator');
  const count = planningSheetState.dirtyMap.size;
  const isBase = planningSheetState.saveScope === 'base';

  if (btnSave) {
    btnSave.disabled = count === 0 || !appState.canWriteData('budget');
    btnSave.textContent = count > 0
      ? `💾 Salvar ${count} ${count === 1 ? 'alteração' : 'alterações'} (${isBase ? 'Base Mensal' : appState.getActivePeriod()})`
      : '💾 Salvar Planejamento';
  }
  if (indicator) {
    indicator.textContent = count > 0
      ? `${count} categoria(s) editada(s) aguardando gravação`
      : 'Edite os valores direto na coluna Planejado (Enter avança linha)';
  }
}

async function loadAndRenderPlanningAndGoals() {
  const period = appState.getActivePeriod();
  const [planData, metas] = await Promise.all([
    appState.fetchPlanejamento({
      period,
      id_cc: planningSheetState.id_cc || undefined
    }).catch((err) => {
      console.error('Erro ao carregar planejamento:', err);
      return { periodo: { meses: [period] }, resumo: {}, alertas: [], arvore: [] };
    }),
    appState.fetchMetas().catch((err) => {
      console.error('Erro ao carregar metas:', err);
      return [];
    })
  ]);

  planningSheetState.data = planData;

  if (!planningSheetState.initializedExpansion && Array.isArray(planData.arvore)) {
    planData.arvore.forEach((cc) => {
      planningSheetState.expandedCcs.add(cc.id_cc);
      // Expande automaticamente grupos que já tenham orçamento ou movimentação, ou os 3 primeiros
      (cc.grupos || []).forEach((g, idx) => {
        if (idx < 3 || g.planejado > 0 || g.executado_total > 0) {
          planningSheetState.expandedGroups.add(g.id_grupo);
        }
      });
    });
    planningSheetState.initializedExpansion = true;
  }

  recomputeWorkingTotalsAndRenderKPIs();
  renderPlanningSpreadsheet();
  renderMetasSpreadsheet(metas, getEffectiveSummary().margem_planejada);
  updateSaveButtonUI();
}

function getEffectiveCategoryPlanned(cat) {
  if (planningSheetState.dirtyMap.has(cat.id_categoria)) {
    const d = planningSheetState.dirtyMap.get(cat.id_categoria);
    if (d.limpar_ajuste_mes) return Number(cat.valor_base || 0);
    return Number(d.valor_limite || 0);
  }
  return Number(cat.planejado || 0);
}

function evalExecStatus(natureza, planejado, executado) {
  const pct = planejado > 0 ? Number(((executado / planejado) * 100).toFixed(1)) : (executado > 0 ? 100 : 0);
  if (natureza === 'receita') {
    if (planejado <= 0 && executado <= 0) return { pct: 0, label: '—', cls: 'exec-pill-neutral' };
    if (planejado <= 0 && executado > 0) return { pct: 100, label: '🟢 Extra', cls: 'exec-pill-ok' };
    if (pct >= 100) return { pct, label: `🟢 ${Math.round(pct)}%`, cls: 'exec-pill-ok' };
    if (pct >= 70) return { pct, label: `🟡 ${Math.round(pct)}%`, cls: 'exec-pill-warn' };
    return { pct, label: `⚪ ${Math.round(pct)}%`, cls: 'exec-pill-neutral' };
  }
  if (planejado <= 0 && executado <= 0) return { pct: 0, label: '—', cls: 'exec-pill-neutral' };
  if (planejado <= 0 && executado > 0) return { pct: 100, label: '⚠️ S/ Orçam.', cls: 'exec-pill-warn' };
  if (executado > planejado + 0.009) return { pct, label: `🔴 ${Math.round(pct)}%`, cls: 'exec-pill-over' };
  if (pct >= 80) return { pct, label: `🟡 ${Math.round(pct)}%`, cls: 'exec-pill-warn' };
  return { pct, label: `🟢 ${Math.round(pct)}%`, cls: 'exec-pill-ok' };
}

function getEffectiveSummary() {
  const baseResumo = planningSheetState.data?.resumo || {};
  let recPlan = 0;
  let despPlan = 0;

  (planningSheetState.data?.arvore || []).forEach((cc) => {
    (cc.grupos || []).forEach((g) => {
      (g.categorias || []).forEach((c) => {
        const val = getEffectiveCategoryPlanned(c);
        if (c.natureza === 'receita') recPlan += val;
        else despPlan += val;
      });
    });
  });

  const recExec = Number(baseResumo.receita_executada || 0);
  const despExec = Number(baseResumo.despesa_executada || 0);
  return {
    receita_planejada: Number(recPlan.toFixed(2)),
    receita_executada: recExec,
    despesa_planejada: Number(despPlan.toFixed(2)),
    despesa_executada: despExec,
    margem_planejada: Number((recPlan - despPlan).toFixed(2)),
    folga_orcamentaria: Number((despPlan - despExec).toFixed(2)),
    pct_receita: recPlan > 0 ? (recExec / recPlan) * 100 : 0,
    pct_despesa: despPlan > 0 ? (despExec / despPlan) * 100 : (despExec > 0 ? 100 : 0)
  };
}

function recomputeWorkingTotalsAndRenderKPIs() {
  const s = getEffectiveSummary();
  const recRealEl = document.getElementById('plan-kpi-rec-real');
  const recPlanEl = document.getElementById('plan-kpi-rec-plan');
  const despRealEl = document.getElementById('plan-kpi-desp-real');
  const despPlanEl = document.getElementById('plan-kpi-desp-plan');
  const despBarEl = document.getElementById('plan-kpi-desp-bar');
  const valPlanEl = document.getElementById('plan-kpi-val-plan');
  const margemPlanEl = document.getElementById('plan-kpi-margem-plan');
  const valExecEl = document.getElementById('plan-kpi-val-exec');
  const folgaExecEl = document.getElementById('plan-kpi-folga-exec');
  const alertsBanner = document.getElementById('plan-alerts-banner');

  if (!recRealEl) return;

  recRealEl.textContent = formatBRL(s.receita_executada);
  recPlanEl.textContent = `Planejado: ${formatBRL(s.receita_planejada)}${s.receita_planejada > 0 ? ` (${Math.round(s.pct_receita)}%)` : ''}`;

  despRealEl.textContent = formatBRL(s.despesa_executada);
  despPlanEl.textContent = `Teto planejado: ${formatBRL(s.despesa_planejada)}`;
  if (despBarEl) {
    despBarEl.style.width = `${Math.min(100, Math.max(0, s.pct_despesa))}%`;
    despBarEl.style.background = s.despesa_planejada <= 0
      ? 'var(--text-muted)'
      : (s.despesa_executada > s.despesa_planejada ? 'var(--error-color)' : (s.pct_despesa >= 80 ? 'var(--warning-color)' : 'var(--success-color)'));
  }

  // 1. Validação do Planejamento (Consistência Prévia)
  if (s.receita_planejada === 0 && s.despesa_planejada === 0) {
    valPlanEl.textContent = '⚪ Planejamento em branco';
    valPlanEl.style.color = 'var(--text-muted)';
    margemPlanEl.textContent = 'Preencha receitas e limites na planilha abaixo.';
  } else if (s.despesa_planejada > s.receita_planejada + 0.009) {
    valPlanEl.textContent = '🔴 Déficit no Planejamento';
    valPlanEl.style.color = 'var(--error-color)';
    margemPlanEl.textContent = `Gastos orçados excedem receitas em ${formatBRL(s.despesa_planejada - s.receita_planejada)}`;
  } else {
    valPlanEl.textContent = '🟢 Planejamento Equilibrado';
    valPlanEl.style.color = 'var(--success-color)';
    margemPlanEl.textContent = `Margem livre prevista: + ${formatBRL(s.margem_planejada)}`;
  }

  // 2. Validação da Execução do Período
  if (s.despesa_planejada <= 0 && s.despesa_executada > 0) {
    valExecEl.textContent = '⚠️ Gastos sem Orçamento';
    valExecEl.style.color = 'var(--warning-color)';
    folgaExecEl.textContent = `${formatBRL(s.despesa_executada)} executados sem teto definido.`;
  } else if (s.despesa_planejada <= 0) {
    valExecEl.textContent = '⚪ Sem movimento';
    valExecEl.style.color = 'var(--text-muted)';
    folgaExecEl.textContent = 'Defina o teto das categorias para monitorar.';
  } else if (s.despesa_executada > s.despesa_planejada + 0.009) {
    valExecEl.textContent = `🔴 Estourado (${Math.round(s.pct_despesa)}%)`;
    valExecEl.style.color = 'var(--error-color)';
    folgaExecEl.textContent = `Excedeu o teto em ${formatBRL(Math.abs(s.folga_orcamentaria))}`;
  } else if (s.pct_despesa >= 80) {
    valExecEl.textContent = `🟡 Atenção (${Math.round(s.pct_despesa)}% do teto)`;
    valExecEl.style.color = '#d97706';
    folgaExecEl.textContent = `Restam ${formatBRL(s.folga_orcamentaria)} no orçamento`;
  } else {
    valExecEl.textContent = `🟢 Dentro do Plano (${Math.round(s.pct_despesa)}%)`;
    valExecEl.style.color = 'var(--success-color)';
    folgaExecEl.textContent = `Disponível no teto: ${formatBRL(s.folga_orcamentaria)}`;
  }

  // Banner de alertas de desvios por categoria
  if (alertsBanner) {
    const dynamicAlerts = [];
    (planningSheetState.data?.arvore || []).forEach((cc) => {
      (cc.grupos || []).forEach((g) => {
        if (g.natureza !== 'despesa') return;
        (g.categorias || []).forEach((c) => {
          const plan = getEffectiveCategoryPlanned(c);
          const exec = Number(c.executado_total || 0);
          if (plan > 0 && exec > plan + 0.009) {
            dynamicAlerts.push(`🔴 ${c.nome_categoria}: orçado ${formatBRL(plan)} vs executado ${formatBRL(exec)} (+${formatBRL(exec - plan)})`);
          } else if (plan === 0 && exec > 0) {
            dynamicAlerts.push(`⚠️ ${c.nome_categoria}: gasto de ${formatBRL(exec)} sem orçamento planejado`);
          }
        });
      });
    });

    if (dynamicAlerts.length > 0) {
      alertsBanner.style.display = 'block';
      alertsBanner.textContent = `Desvios no período (${appState.formatIsoMonthLabel(appState.getActivePeriod())}): ${dynamicAlerts.slice(0, 4).join(' · ')}${dynamicAlerts.length > 4 ? ` (+${dynamicAlerts.length - 4} outras)` : ''}`;
    } else {
      alertsBanner.style.display = 'none';
    }
  }
}

function renderPlanningSpreadsheet() {
  const tbody = document.getElementById('plan-sheet-body');
  if (!tbody) return;
  tbody.replaceChildren();

  const tree = planningSheetState.data?.arvore || [];
  if (tree.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">Nenhuma estrutura de categorias encontrada.</td></tr>';
    return;
  }

  const term = planningSheetState.search;
  const canWrite = appState.canWriteData('budget');
  const frag = document.createDocumentFragment();

  tree.forEach((cc) => {
    // Filtra grupos/categorias pelo termo de busca
    const visibleGroups = [];
    let ccRecPlan = 0, ccRecExec = 0, ccDespPlan = 0, ccDespExec = 0;

    (cc.grupos || []).forEach((g) => {
      let gPlan = 0;
      const gExec = Number(g.executado_total || 0);
      const matchingCats = [];

      (g.categorias || []).forEach((c) => {
        const effPlan = getEffectiveCategoryPlanned(c);
        gPlan += effPlan;
        const catMatches = !term ||
          c.nome_categoria.toLowerCase().includes(term) ||
          g.grupo.toLowerCase().includes(term) ||
          cc.centro_custo.toLowerCase().includes(term);
        if (catMatches) matchingCats.push(c);
      });

      if (g.natureza === 'receita') {
        ccRecPlan += gPlan;
        ccRecExec += gExec;
      } else {
        ccDespPlan += gPlan;
        ccDespExec += gExec;
      }

      if (!term || matchingCats.length > 0) {
        visibleGroups.push({ group: g, gPlan, gExec, matchingCats });
      }
    });

    if (term && visibleGroups.length === 0) return;

    const ccExpanded = term ? true : planningSheetState.expandedCcs.has(cc.id_cc);

    // Linha Nível 1: Centro de Custo
    const trCc = document.createElement('tr');
    trCc.className = 'sheet-row-cc';
    trCc.dataset.ccRow = cc.id_cc;

    const tdCcTree = document.createElement('td');
    const divCcTree = document.createElement('div');
    divCcTree.className = 'sheet-cell-tree';
    const btnCcToggle = document.createElement('button');
    btnCcToggle.type = 'button';
    btnCcToggle.className = 'sheet-toggle-btn';
    btnCcToggle.textContent = ccExpanded ? '▾' : '▸';
    btnCcToggle.addEventListener('click', () => {
      if (planningSheetState.expandedCcs.has(cc.id_cc)) planningSheetState.expandedCcs.delete(cc.id_cc);
      else planningSheetState.expandedCcs.add(cc.id_cc);
      renderPlanningSpreadsheet();
    });
    const spanCcName = document.createElement('span');
    spanCcName.textContent = `🏢 ${cc.centro_custo}`;
    divCcTree.append(btnCcToggle, spanCcName);
    if (cc.is_padrao) {
      const pill = document.createElement('span');
      pill.className = 'sheet-level-pill sheet-level-cc';
      pill.textContent = 'Padrão';
      divCcTree.appendChild(pill);
    }
    tdCcTree.appendChild(divCcTree);

    const tdCcRef = document.createElement('td');
    tdCcRef.innerHTML = '<span class="sheet-level-pill sheet-level-cc">Teto Saídas</span>';

    const tdCcPlan = document.createElement('td');
    tdCcPlan.style.textAlign = 'right';
    tdCcPlan.dataset.ccPlan = cc.id_cc;
    tdCcPlan.textContent = formatBRL(ccDespPlan);

    const tdCcExec = document.createElement('td');
    tdCcExec.style.textAlign = 'right';
    tdCcExec.textContent = formatBRL(ccDespExec);

    const tdCcDiff = document.createElement('td');
    tdCcDiff.style.textAlign = 'right';
    tdCcDiff.dataset.ccDiff = cc.id_cc;
    const ccFolga = ccDespPlan - ccDespExec;
    tdCcDiff.textContent = `${ccFolga >= 0 ? '+ ' : '- '}${formatBRL(Math.abs(ccFolga))}`;
    tdCcDiff.style.color = ccFolga >= 0 ? 'var(--success-color)' : 'var(--error-color)';

    const tdCcStatus = document.createElement('td');
    tdCcStatus.style.textAlign = 'center';
    tdCcStatus.dataset.ccStatus = cc.id_cc;
    const ccSt = evalExecStatus('despesa', ccDespPlan, ccDespExec);
    tdCcStatus.innerHTML = `<span class="exec-pill ${ccSt.cls}">${ccSt.label}</span>`;

    trCc.append(tdCcTree, tdCcRef, tdCcPlan, tdCcExec, tdCcDiff, tdCcStatus);
    frag.appendChild(trCc);

    if (!ccExpanded) return;

    // Linhas Nível 2: Grupos
    visibleGroups.forEach(({ group: g, gPlan, gExec, matchingCats }) => {
      const grpExpanded = term ? true : planningSheetState.expandedGroups.has(g.id_grupo);
      const trGrp = document.createElement('tr');
      trGrp.className = 'sheet-row-grupo';
      trGrp.dataset.grpRow = g.id_grupo;

      const tdGrpTree = document.createElement('td');
      const divGrp = document.createElement('div');
      divGrp.className = 'sheet-cell-tree sheet-indent-grupo';
      const btnGrpToggle = document.createElement('button');
      btnGrpToggle.type = 'button';
      btnGrpToggle.className = 'sheet-toggle-btn';
      btnGrpToggle.textContent = grpExpanded ? '▾' : '▸';
      btnGrpToggle.addEventListener('click', () => {
        if (planningSheetState.expandedGroups.has(g.id_grupo)) planningSheetState.expandedGroups.delete(g.id_grupo);
        else planningSheetState.expandedGroups.add(g.id_grupo);
        renderPlanningSpreadsheet();
      });
      const grpLabel = document.createElement('span');
      grpLabel.textContent = `📂 ${g.grupo}`;
      const natPill = document.createElement('span');
      natPill.className = `sheet-level-pill ${g.natureza === 'receita' ? 'sheet-level-cc' : 'sheet-level-grupo'}`;
      natPill.textContent = g.natureza === 'receita' ? 'Receita' : 'Despesa';
      divGrp.append(btnGrpToggle, grpLabel, natPill);
      tdGrpTree.appendChild(divGrp);

      const tdGrpRef = document.createElement('td');
      tdGrpRef.className = 'text-muted';
      tdGrpRef.style.fontSize = '0.78rem';
      tdGrpRef.textContent = `${(g.categorias || []).length} categ.`;

      const tdGrpPlan = document.createElement('td');
      tdGrpPlan.style.textAlign = 'right';
      tdGrpPlan.dataset.grpPlan = g.id_grupo;
      tdGrpPlan.textContent = formatBRL(gPlan);

      const tdGrpExec = document.createElement('td');
      tdGrpExec.style.textAlign = 'right';
      tdGrpExec.textContent = formatBRL(gExec);

      const tdGrpDiff = document.createElement('td');
      tdGrpDiff.style.textAlign = 'right';
      tdGrpDiff.dataset.grpDiff = g.id_grupo;
      const gDiff = g.natureza === 'receita' ? (gExec - gPlan) : (gPlan - gExec);
      tdGrpDiff.textContent = `${gDiff >= 0 ? '+ ' : '- '}${formatBRL(Math.abs(gDiff))}`;
      tdGrpDiff.style.color = gDiff >= 0 ? 'var(--success-color)' : 'var(--error-color)';

      const tdGrpSt = document.createElement('td');
      tdGrpSt.style.textAlign = 'center';
      tdGrpSt.dataset.grpStatus = g.id_grupo;
      const gSt = evalExecStatus(g.natureza, gPlan, gExec);
      tdGrpSt.innerHTML = `<span class="exec-pill ${gSt.cls}">${gSt.label}</span>`;

      trGrp.append(tdGrpTree, tdGrpRef, tdGrpPlan, tdGrpExec, tdGrpDiff, tdGrpSt);
      frag.appendChild(trGrp);

      if (!grpExpanded) return;

      // Linhas Nível 3: Categorias (Célula Editável Inline!)
      matchingCats.forEach((cat) => {
        const trCat = document.createElement('tr');
        trCat.className = 'sheet-row-categoria';

        const tdCatTree = document.createElement('td');
        const divCat = document.createElement('div');
        divCat.className = 'sheet-cell-tree sheet-indent-cat';
        const guide = document.createElement('span');
        guide.className = 'sheet-tree-guide';
        guide.textContent = '├─';
        const catName = document.createElement('span');
        catName.textContent = cat.nome_categoria;
        divCat.append(guide, catName);
        tdCatTree.appendChild(divCat);

        const tdCatRef = document.createElement('td');
        tdCatRef.style.fontSize = '0.75rem';
        const isDirty = planningSheetState.dirtyMap.has(cat.id_categoria);
        if (isDirty) {
          tdCatRef.innerHTML = '<span class="exec-pill exec-pill-warn">Editado</span>';
        } else if (cat.origem_planejamento === 'mes') {
          const wrapRef = document.createElement('div');
          wrapRef.style.cssText = 'display:flex;align-items:center;gap:0.25rem;';
          const pill = document.createElement('span');
          pill.className = 'sheet-level-pill sheet-level-grupo';
          pill.textContent = 'Ajuste Mês';
          wrapRef.appendChild(pill);
          if (canWrite && cat.valor_base > 0) {
            const btnReset = document.createElement('button');
            btnReset.type = 'button';
            btnReset.className = 'sheet-toggle-btn';
            btnReset.style.cssText = 'width:20px;height:20px;min-height:20px;font-size:0.7rem;';
            btnReset.title = `Voltar a herdar Base Mensal (${formatBRL(cat.valor_base)})`;
            btnReset.textContent = '↺';
            btnReset.addEventListener('click', () => {
              planningSheetState.dirtyMap.set(cat.id_categoria, {
                valor_limite: cat.valor_base,
                natureza: cat.natureza,
                limpar_ajuste_mes: true
              });
              recomputeWorkingTotalsAndRenderKPIs();
              renderPlanningSpreadsheet();
              updateSaveButtonUI();
            });
            wrapRef.appendChild(btnReset);
          }
          tdCatRef.appendChild(wrapRef);
        } else if (cat.origem_planejamento === 'base') {
          tdCatRef.innerHTML = '<span class="sheet-level-pill sheet-level-cat" title="Herdado automaticamente do Orçamento Base Mensal">Base Mensal</span>';
        } else {
          tdCatRef.innerHTML = '<span class="text-muted">—</span>';
        }

        const effPlan = getEffectiveCategoryPlanned(cat);
        const execVal = Number(cat.executado_total || 0);

        const tdCatPlan = document.createElement('td');
        tdCatPlan.style.textAlign = 'right';
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.step = '0.01';
        inp.min = '0';
        inp.className = `planning-sheet-input${isDirty ? ' is-dirty' : ''}`;
        inp.value = effPlan > 0 || isDirty ? effPlan.toFixed(2) : '';
        inp.placeholder = '0,00';
        inp.disabled = !canWrite;
        inp.setAttribute('aria-label', `Planejado para ${cat.nome_categoria}`);

        const tdCatDiff = document.createElement('td');
        tdCatDiff.style.textAlign = 'right';
        const tdCatSt = document.createElement('td');
        tdCatSt.style.textAlign = 'center';

        const updateCatRowVisuals = (currentPlan) => {
          const cDiff = cat.natureza === 'receita' ? (execVal - currentPlan) : (currentPlan - execVal);
          tdCatDiff.textContent = currentPlan === 0 && execVal === 0
            ? '—'
            : `${cDiff >= 0 ? '+ ' : '- '}${formatBRL(Math.abs(cDiff))}`;
          tdCatDiff.style.color = currentPlan === 0 && execVal === 0
            ? 'var(--text-muted)'
            : (cDiff >= 0 ? 'var(--success-color)' : 'var(--error-color)');
          const st = evalExecStatus(cat.natureza, currentPlan, execVal);
          tdCatSt.innerHTML = `<span class="exec-pill ${st.cls}">${st.label}</span>`;
        };
        updateCatRowVisuals(effPlan);

        inp.addEventListener('input', () => {
          const parsed = Math.max(0, parseFloat(inp.value || '0') || 0);
          planningSheetState.dirtyMap.set(cat.id_categoria, {
            valor_limite: Number(parsed.toFixed(2)),
            natureza: cat.natureza
          });
          inp.classList.add('is-dirty');
          tdCatRef.innerHTML = '<span class="exec-pill exec-pill-warn">Editado</span>';
          updateCatRowVisuals(parsed);
          refreshParentSubtotalsInDOM(cc, g);
          recomputeWorkingTotalsAndRenderKPIs();
          updateSaveButtonUI();
        });

        inp.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') {
            ev.preventDefault();
            const allInputs = [...tbody.querySelectorAll('.planning-sheet-input:not(:disabled)')];
            const idx = allInputs.indexOf(inp);
            if (idx >= 0 && idx + 1 < allInputs.length) {
              allInputs[idx + 1].focus();
              allInputs[idx + 1].select();
            }
          }
        });

        tdCatPlan.appendChild(inp);

        const tdCatExec = document.createElement('td');
        tdCatExec.style.textAlign = 'right';
        tdCatExec.textContent = formatBRL(execVal);
        if (cat.executado_pendente > 0) {
          const sub = document.createElement('small');
          sub.className = 'text-muted';
          sub.style.display = 'block';
          sub.style.fontSize = '0.7rem';
          sub.textContent = `Pend/Fat: ${formatBRL(cat.executado_pendente)}`;
          tdCatExec.appendChild(sub);
        }

        trCat.append(tdCatTree, tdCatRef, tdCatPlan, tdCatExec, tdCatDiff, tdCatSt);
        frag.appendChild(trCat);
      });
    });
  });

  tbody.appendChild(frag);
}

function refreshParentSubtotalsInDOM(cc, group) {
  const gPlan = (group.categorias || []).reduce((s, c) => s + getEffectiveCategoryPlanned(c), 0);
  const gExec = Number(group.executado_total || 0);
  const gDiff = group.natureza === 'receita' ? (gExec - gPlan) : (gPlan - gExec);
  const gSt = evalExecStatus(group.natureza, gPlan, gExec);

  const grpPlanCell = document.querySelector(`[data-grp-plan="${group.id_grupo}"]`);
  const grpDiffCell = document.querySelector(`[data-grp-diff="${group.id_grupo}"]`);
  const grpStCell = document.querySelector(`[data-grp-status="${group.id_grupo}"]`);
  if (grpPlanCell) grpPlanCell.textContent = formatBRL(gPlan);
  if (grpDiffCell) {
    grpDiffCell.textContent = `${gDiff >= 0 ? '+ ' : '- '}${formatBRL(Math.abs(gDiff))}`;
    grpDiffCell.style.color = gDiff >= 0 ? 'var(--success-color)' : 'var(--error-color)';
  }
  if (grpStCell) grpStCell.innerHTML = `<span class="exec-pill ${gSt.cls}">${gSt.label}</span>`;

  let ccDespPlan = 0;
  let ccDespExec = 0;
  (cc.grupos || []).forEach((g) => {
    if (g.natureza !== 'despesa') return;
    ccDespPlan += (g.categorias || []).reduce((s, c) => s + getEffectiveCategoryPlanned(c), 0);
    ccDespExec += Number(g.executado_total || 0);
  });
  const ccFolga = ccDespPlan - ccDespExec;
  const ccSt = evalExecStatus('despesa', ccDespPlan, ccDespExec);
  const ccPlanCell = document.querySelector(`[data-cc-plan="${cc.id_cc}"]`);
  const ccDiffCell = document.querySelector(`[data-cc-diff="${cc.id_cc}"]`);
  const ccStCell = document.querySelector(`[data-cc-status="${cc.id_cc}"]`);
  if (ccPlanCell) ccPlanCell.textContent = formatBRL(ccDespPlan);
  if (ccDiffCell) {
    ccDiffCell.textContent = `${ccFolga >= 0 ? '+ ' : '- '}${formatBRL(Math.abs(ccFolga))}`;
    ccDiffCell.style.color = ccFolga >= 0 ? 'var(--success-color)' : 'var(--error-color)';
  }
  if (ccStCell) ccStCell.innerHTML = `<span class="exec-pill ${ccSt.cls}">${ccSt.label}</span>`;
}

// --- ABA 2: PLANILHA DE METAS E OBJETIVOS ---
function computeMonthsRemaining(targetDateStr) {
  if (!targetDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(targetDateStr)) return null;
  const now = new Date();
  const [ty, tm] = targetDateStr.split('-').map(Number);
  const diff = (ty - now.getFullYear()) * 12 + (tm - (now.getMonth() + 1));
  return Math.max(1, diff);
}

function renderMetasSpreadsheet(metas, margemLivrePlanejada) {
  const tbody = document.getElementById('lista-metas-sheet');
  const summaryEl = document.getElementById('metas-summary-banner');
  if (!tbody) return;
  tbody.replaceChildren();

  let totalAlvo = 0;
  let totalAtual = 0;
  let esforcoMensalTotal = 0;

  metas.forEach((m) => {
    totalAlvo += Number(m.alvo || 0);
    totalAtual += Number(m.atual || 0);
    if (m.status_meta === 'em_andamento' && m.atual < m.alvo) {
      const mRest = computeMonthsRemaining(m.data_alvo);
      if (mRest) esforcoMensalTotal += (m.alvo - m.atual) / mRest;
    }
  });

  if (summaryEl) {
    if (metas.length === 0) {
      summaryEl.textContent = 'Nenhuma meta cadastrada ainda. Crie objetivos (Reserva de Emergência, Viagens, Aquisições) e valide se cabem na margem do orçamento mensal.';
    } else {
      const pctGeral = totalAlvo > 0 ? Math.round((totalAtual / totalAlvo) * 100) : 0;
      let margemNote = '';
      if (esforcoMensalTotal > 0) {
        margemNote = margemLivrePlanejada >= esforcoMensalTotal
          ? ` · 🟢 Esforço mensal sugerido (${formatBRL(esforcoMensalTotal)}/mês) cabe na margem livre planejada (${formatBRL(margemLivrePlanejada)})`
          : ` · 🟡 Esforço mensal sugerido (${formatBRL(esforcoMensalTotal)}/mês) supera a margem livre planejada atual (${formatBRL(margemLivrePlanejada)})`;
      }
      summaryEl.textContent = `${metas.length} meta(s) · Acumulado: ${formatBRL(totalAtual)} de ${formatBRL(totalAlvo)} (${pctGeral}%)${margemNote}`;
    }
  }

  if (metas.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Clique em "+ Nova Meta" para iniciar seu primeiro objetivo financeiro.</td></tr>';
    return;
  }

  const frag = document.createDocumentFragment();
  metas.forEach((m) => {
    const tr = document.createElement('tr');
    const pct = m.alvo > 0 ? Math.min(100, (m.atual / m.alvo) * 100) : 0;
    const isDone = m.status_meta === 'concluida' || pct >= 100;
    const isPaused = m.status_meta === 'pausada';

    const tdNome = document.createElement('td');
    const titleStrong = document.createElement('strong');
    titleStrong.textContent = `${isDone ? '🎉' : (isPaused ? '⏸️' : '🎯')} ${m.nome}`;
    tdNome.appendChild(titleStrong);
    if (m.categoria_vinculada || m.observacao) {
      const sub = document.createElement('small');
      sub.className = 'text-muted';
      sub.style.display = 'block';
      sub.textContent = [m.categoria_vinculada ? `📂 ${m.categoria_vinculada}` : '', m.observacao || ''].filter(Boolean).join(' · ');
      tdNome.appendChild(sub);
    }

    const tdAlvo = document.createElement('td');
    tdAlvo.style.textAlign = 'right';
    tdAlvo.textContent = formatBRL(m.alvo);

    const tdAtual = document.createElement('td');
    tdAtual.style.textAlign = 'right';
    tdAtual.style.fontWeight = '600';
    tdAtual.style.color = isDone ? 'var(--success-color)' : 'var(--text-color)';
    tdAtual.textContent = formatBRL(m.atual);

    const tdPrazo = document.createElement('td');
    tdPrazo.textContent = m.data_alvo
      ? new Date(`${m.data_alvo}T00:00:00Z`).toLocaleDateString('pt-BR', { timeZone: 'UTC' })
      : 'Sem prazo';

    const tdEsforco = document.createElement('td');
    tdEsforco.style.textAlign = 'right';
    if (isDone) {
      tdEsforco.innerHTML = '<span class="exec-pill exec-pill-ok">Concluída</span>';
    } else if (isPaused) {
      tdEsforco.innerHTML = '<span class="exec-pill exec-pill-neutral">Pausada</span>';
    } else {
      const mRest = computeMonthsRemaining(m.data_alvo);
      const falta = Math.max(0, m.alvo - m.atual);
      tdEsforco.textContent = mRest ? `${formatBRL(falta / mRest)} / mês` : `Faltam ${formatBRL(falta)}`;
    }

    const tdProg = document.createElement('td');
    const progLabel = document.createElement('div');
    progLabel.style.cssText = 'display:flex;justify-content:space-between;font-size:0.76rem;font-weight:600;';
    progLabel.innerHTML = `<span>${pct.toFixed(1)}%</span>`;
    const track = document.createElement('div');
    track.className = 'mini-progress-track';
    const fill = document.createElement('div');
    fill.className = 'mini-progress-fill';
    fill.style.width = `${pct}%`;
    fill.style.background = isDone ? 'var(--success-color)' : 'var(--primary-color)';
    track.appendChild(fill);
    tdProg.append(progLabel, track);

    const tdActions = document.createElement('td');
    tdActions.className = 'sheet-actions';

    const btnAporte = document.createElement('button');
    btnAporte.type = 'button';
    btnAporte.className = 'btn btn-outline sheet-btn-inline';
    btnAporte.dataset.action = 'aportar-meta';
    btnAporte.dataset.id = m.id;
    btnAporte.title = 'Registrar aporte ou resgate';
    btnAporte.textContent = '+ Aporte';

    const btnEdit = document.createElement('button');
    btnEdit.type = 'button';
    btnEdit.className = 'btn btn-outline sheet-btn-inline';
    btnEdit.dataset.action = 'editar-meta';
    btnEdit.dataset.id = m.id;
    btnEdit.title = 'Editar meta';
    btnEdit.textContent = '✏️';

    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'btn btn-outline sheet-btn-inline';
    btnDel.style.color = 'var(--error-color)';
    btnDel.dataset.action = 'excluir-meta';
    btnDel.dataset.id = m.id;
    btnDel.title = 'Excluir meta';
    btnDel.textContent = '🗑️';

    tdActions.append(btnAporte, btnEdit, btnDel);
    tr.append(tdNome, tdAlvo, tdAtual, tdPrazo, tdEsforco, tdProg, tdActions);
    frag.appendChild(tr);
  });

  tbody.appendChild(frag);
}
