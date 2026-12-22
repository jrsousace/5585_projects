// relatorios.js - Relatórios Dinâmicos cruzando Realizado vs. Orçamento Planejado por Período

document.addEventListener('routeChanged', (e) => {
  const { path } = e.detail;
  if (path.startsWith('/relatorios/') && appState.hasModuleAccess('premium')) {
    setupRelatorioFilterControls(path);
    initRelatorioView(path);
  }
});

let relatorioChartInstance = null;

function fmtBRLRel(v) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v || 0));
}

function setupRelatorioFilterControls(path) {
  const selPeriodo = document.getElementById('rel-filtro-periodo');
  const inpMes = document.getElementById('rel-filtro-mes');
  const btnAtualizar = document.getElementById('btn-rel-atualizar');

  if (inpMes && !inpMes.value) {
    inpMes.value = appState.getActivePeriod();
  }

  const syncMonthInputVisibility = () => {
    if (!inpMes || !selPeriodo) return;
    inpMes.style.display = selPeriodo.value === 'month' ? 'inline-block' : 'none';
  };
  syncMonthInputVisibility();

  if (selPeriodo) {
    selPeriodo.onchange = () => {
      syncMonthInputVisibility();
      initRelatorioView(window.location.hash.replace('#', '') || path);
    };
  }
  if (inpMes) {
    inpMes.onchange = () => {
      if (inpMes.value) appState.setActivePeriod(inpMes.value);
      initRelatorioView(window.location.hash.replace('#', '') || path);
    };
  }
  if (btnAtualizar) {
    btnAtualizar.onclick = () => {
      initRelatorioView(window.location.hash.replace('#', '') || path);
    };
  }
}

function resolvePlanningPeriodArgs(periodo, selectedMonth) {
  const refYm = /^\d{4}-(0[1-9]|1[0-2])$/.test(selectedMonth || '') ? selectedMonth : appState.getActivePeriod();
  if (periodo === 'month') {
    return { period: refYm };
  }
  if (periodo === 'ytd') {
    const year = refYm.slice(0, 4);
    return { start: `${year}-01`, end: refYm };
  }
  if (periodo === '12m') {
    const startYm = appState.shiftIsoMonth(refYm, -11);
    return { start: startYm, end: refYm };
  }
  return { period: 'all' };
}

async function initRelatorioView(path) {
  const titleEl = document.getElementById('rel-title');
  const descEl = document.getElementById('rel-desc');
  const thead = document.getElementById('rel-table-head');
  const tbody = document.getElementById('rel-table-body');
  if (!titleEl || !thead || !tbody) return;

  thead.innerHTML = '';
  tbody.innerHTML = '';
  if (relatorioChartInstance) {
    relatorioChartInstance.destroy();
    relatorioChartInstance = null;
  }

  const periodo = document.getElementById('rel-filtro-periodo')?.value || 'month';
  const selectedMonth = document.getElementById('rel-filtro-mes')?.value || appState.getActivePeriod();
  const planArgs = resolvePlanningPeriodArgs(periodo, selectedMonth);

  // --- ROTA 1: FLUXO DE CAIXA (COMPARADO COM PLANEJAMENTO) ---
  if (path === '/relatorios/fluxo') {
    titleEl.textContent = 'Fluxo de Caixa vs. Planejamento';
    descEl.textContent = 'Comparativo de entradas e saídas realizadas frente ao orçamento planejado do período.';

    thead.innerHTML = `
      <tr>
        <th>Competência</th>
        <th style="text-align:right;">Receitas (Real / Orçado)</th>
        <th style="text-align:right;">Despesas (Real / Orçado)</th>
        <th style="text-align:right;">Resultado Realizado</th>
        <th style="text-align:center;">Validação Teto</th>
      </tr>
    `;

    if (CONFIG.USE_MOCKS) {
      renderRelChart('bar', ['Out/2026', 'Nov/2026', 'Dez/2026'], [
        { label: 'Receitas', data: [5200, 5200, 5800], backgroundColor: '#16845B' },
        { label: 'Despesas', data: [4600, 4900, 4500], backgroundColor: '#C2414B' }
      ]);
      return;
    }

    const [allTx, planOverview] = await Promise.all([
      appState.fetchAuth('/budget/transactions').catch(() => []),
      appState.fetchPlanejamento(planArgs).catch(() => null)
    ]);

    const monthsList = planOverview?.periodo?.meses?.length
      ? planOverview.periodo.meses
      : [selectedMonth];
    const monthsSet = new Set(monthsList);

    // Busca planejamento individual por mês quando houver até 12 meses para precisão exata mês a mês
    const perMonthPlan = new Map();
    if (monthsList.length === 1 && planOverview) {
      perMonthPlan.set(monthsList[0], planOverview.resumo);
    } else if (monthsList.length <= 12) {
      const monthPlans = await Promise.all(
        monthsList.map((ym) => appState.fetchPlanejamento({ period: ym }).catch(() => null))
      );
      monthsList.forEach((ym, idx) => {
        if (monthPlans[idx]?.resumo) perMonthPlan.set(ym, monthPlans[idx].resumo);
      });
    }

    const txByMonth = new Map();
    (allTx || []).forEach((t) => {
      const ym = String(t.competencia || t.data_vencimento || '').slice(0, 7);
      if (!monthsSet.has(ym)) return;
      if (!txByMonth.has(ym)) txByMonth.set(ym, { rec: 0, desp: 0 });
      const b = txByMonth.get(ym);
      if (t.tipo === 'receita') b.rec += Number(t.valor_total || 0);
      else b.desp += Number(t.valor_total || 0);
    });

    const chartLabels = [];
    const chartRec = [];
    const chartDesp = [];
    const chartDespPlan = [];

    monthsList.forEach((ym) => {
      const mPlan = perMonthPlan.get(ym);
      const mTx = txByMonth.get(ym) || { rec: 0, desp: 0 };
      const recReal = mPlan ? Number(mPlan.receita_executada || 0) : mTx.rec;
      const despReal = mPlan ? Number(mPlan.despesa_executada || 0) : mTx.desp;
      const recOrc = mPlan ? Number(mPlan.receita_planejada || 0) : 0;
      const despOrc = mPlan ? Number(mPlan.despesa_planejada || 0) : 0;
      const res = recReal - despReal;

      chartLabels.push(ym);
      chartRec.push(Number(recReal.toFixed(2)));
      chartDesp.push(Number(despReal.toFixed(2)));
      chartDespPlan.push(Number(despOrc.toFixed(2)));

      let badgeHtml = '<span class="exec-pill exec-pill-neutral">Sem teto</span>';
      if (despOrc > 0) {
        const pct = (despReal / despOrc) * 100;
        if (despReal > despOrc + 0.009) badgeHtml = `<span class="exec-pill exec-pill-over">🔴 ${Math.round(pct)}%</span>`;
        else if (pct >= 80) badgeHtml = `<span class="exec-pill exec-pill-warn">🟡 ${Math.round(pct)}%</span>`;
        else badgeHtml = `<span class="exec-pill exec-pill-ok">🟢 ${Math.round(pct)}%</span>`;
      } else if (despReal > 0) {
        badgeHtml = '<span class="exec-pill exec-pill-warn">⚠️ S/ Orçam.</span>';
      }

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${appState.formatIsoMonthLabel(ym)}</strong></td>
        <td style="text-align:right; color: var(--success-color);">
          ${fmtBRLRel(recReal)}
          <small class="text-muted" style="display:block;">Orçado: ${fmtBRLRel(recOrc)}</small>
        </td>
        <td style="text-align:right; color: var(--error-color);">
          ${fmtBRLRel(despReal)}
          <small class="text-muted" style="display:block;">Teto: ${fmtBRLRel(despOrc)}</small>
        </td>
        <td style="text-align:right; font-weight: 700; color: ${res >= 0 ? 'var(--success-color)' : 'var(--error-color)'};">
          ${res >= 0 ? '+ ' : '- '}${fmtBRLRel(Math.abs(res))}
        </td>
        <td style="text-align:center;">${badgeHtml}</td>
      `;
      tbody.appendChild(tr);
    });

    renderRelChart('bar', chartLabels, [
      { label: 'Receita Realizada', data: chartRec, backgroundColor: '#16845B' },
      { label: 'Despesa Executada', data: chartDesp, backgroundColor: '#C2414B' },
      { label: 'Teto Planejado', data: chartDespPlan, backgroundColor: '#64748B' }
    ]);
  }

  // --- ROTA 2: ANÁLISE DE DESPESAS vs. ORÇAMENTO PLANEJADO ---
  else if (path === '/relatorios/despesas') {
    titleEl.textContent = 'Análise de Despesas vs. Orçamento Planejado';
    descEl.textContent = 'Execução por categoria confrontada com a referência planejada para o período filtrado.';

    thead.innerHTML = `
      <tr>
        <th>Grupo / Categoria</th>
        <th style="text-align:right;">Orçado no Período</th>
        <th style="text-align:right;">Executado</th>
        <th style="text-align:right;">Folga / Excesso</th>
        <th style="text-align:center;">Status</th>
      </tr>
    `;

    const planOverview = await appState.fetchPlanejamento(planArgs).catch(() => null);
    const catRows = [];
    (planOverview?.arvore || []).forEach((cc) => {
      (cc.grupos || []).forEach((g) => {
        if (g.natureza !== 'despesa') return;
        (g.categorias || []).forEach((c) => {
          if (c.planejado > 0 || c.executado_total > 0) {
            catRows.push({
              grupo: g.grupo,
              categoria: c.nome_categoria,
              planejado: Number(c.planejado || 0),
              executado: Number(c.executado_total || 0),
              folga: Number(c.desvio_saldo || 0),
              pct: Number(c.percentual || 0),
              status: c.status_execucao
            });
          }
        });
      });
    });

    if ((planOverview?.resumo?.sem_categoria?.despesa || 0) > 0) {
      const semCatVal = Number(planOverview.resumo.sem_categoria.despesa);
      catRows.push({
        grupo: 'Não Classificado',
        categoria: 'Lançamentos sem categoria',
        planejado: 0,
        executado: semCatVal,
        folga: -semCatVal,
        pct: 100,
        status: 'sem_orcamento'
      });
    }

    catRows.sort((a, b) => (b.executado - a.executado) || (b.planejado - a.planejado));

    if (catRows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Nenhuma despesa planejada ou executada no período selecionado.</td></tr>';
      return;
    }

    catRows.forEach((d) => {
      let pill = '<span class="exec-pill exec-pill-ok">🟢 Dentro</span>';
      if (d.status === 'estourado') pill = `<span class="exec-pill exec-pill-over">🔴 ${Math.round(d.pct)}%</span>`;
      else if (d.status === 'atencao') pill = `<span class="exec-pill exec-pill-warn">🟡 ${Math.round(d.pct)}%</span>`;
      else if (d.status === 'sem_orcamento') pill = '<span class="exec-pill exec-pill-warn">⚠️ S/ Orçam.</span>';
      else if (d.planejado > 0) pill = `<span class="exec-pill exec-pill-ok">🟢 ${Math.round(d.pct)}%</span>`;

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>
          <strong>${d.categoria}</strong>
          <small class="text-muted" style="display:block;">${d.grupo}</small>
        </td>
        <td style="text-align:right;">${fmtBRLRel(d.planejado)}</td>
        <td style="text-align:right; color: var(--error-color); font-weight: 600;">${fmtBRLRel(d.executado)}</td>
        <td style="text-align:right; color: ${d.folga >= 0 ? 'var(--success-color)' : 'var(--error-color)'};">
          ${d.folga >= 0 ? '+ ' : '- '}${fmtBRLRel(Math.abs(d.folga))}
        </td>
        <td style="text-align:center;">${pill}</td>
      `;
      tbody.appendChild(tr);
    });

    const topChart = catRows.slice(0, 10);
    renderRelChart('bar', topChart.map((d) => d.categoria.slice(0, 22)), [
      { label: 'Orçado', data: topChart.map((d) => d.planejado), backgroundColor: '#64748B' },
      { label: 'Executado', data: topChart.map((d) => d.executado), backgroundColor: '#C2414B' }
    ]);
  }

  // --- ROTA 3: EVOLUÇÃO PATRIMONIAL (CONTAS + INVESTIMENTOS - FATURAS ABERTAS) ---
  else if (path === '/relatorios/patrimonio') {
    titleEl.textContent = 'Posição e Evolução Patrimonial';
    descEl.textContent = 'Consolidação de saldos em contas, carteira de investimentos e faturas de cartão em aberto.';

    thead.innerHTML = `<tr><th>Componente Patrimonial</th><th style="text-align:right;">Ativos</th><th style="text-align:right;">Passivos (Faturas/Pendentes)</th><th style="text-align:right;">Saldo Líquido</th></tr>`;

    const [contas, cartoes, invs] = await Promise.all([
      appState.fetchContas().catch(() => []),
      appState.fetchCartoes().catch(() => []),
      appState.fetchInvestimentos().catch(() => [])
    ]);

    const saldoContas = (contas || []).reduce((s, c) => s + Math.max(0, Number(c.saldo_atual || 0)), 0);
    const totalInvestido = (invs || []).reduce((s, i) => s + Number(i.valor_investido || 0), 0);
    const passivoCartoes = (cartoes || []).reduce((s, k) => s + Number(k.fatura_credito_aberta || 0), 0);
    const plTotal = saldoContas + totalInvestido - passivoCartoes;

    const rows = [
      { label: 'Contas Bancárias & Dinheiro Físico', ativo: saldoContas, passivo: 0 },
      { label: 'Carteira de Investimentos', ativo: totalInvestido, passivo: 0 },
      { label: 'Faturas de Cartão de Crédito em Aberto', ativo: 0, passivo: passivoCartoes }
    ];

    rows.forEach((r) => {
      const liq = r.ativo - r.passivo;
      tbody.innerHTML += `
        <tr>
          <td><strong>${r.label}</strong></td>
          <td style="text-align:right; color: var(--success-color);">${fmtBRLRel(r.ativo)}</td>
          <td style="text-align:right; color: var(--error-color);">${fmtBRLRel(r.passivo)}</td>
          <td style="text-align:right; font-weight:600; color:${liq >= 0 ? 'var(--primary-color)' : 'var(--error-color)'};">${fmtBRLRel(liq)}</td>
        </tr>
      `;
    });
    tbody.innerHTML += `
      <tr class="sheet-row-cc">
        <td><strong>PATRIMÔNIO LÍQUIDO CONSOLIDADO</strong></td>
        <td style="text-align:right;">${fmtBRLRel(saldoContas + totalInvestido)}</td>
        <td style="text-align:right;">${fmtBRLRel(passivoCartoes)}</td>
        <td style="text-align:right; color: var(--primary-color);">${fmtBRLRel(plTotal)}</td>
      </tr>
    `;

    renderRelChart('bar', ['Disponibilidades', 'Investimentos', 'Faturas Abertas', 'Patrimônio Líquido'], [{
      label: 'Posição Atual (R$)',
      data: [saldoContas, totalInvestido, passivoCartoes, plTotal],
      backgroundColor: ['#16845B', '#2563EB', '#C2414B', '#0D261C']
    }]);
  }

  // --- ROTA 4: PERFORMANCE DE INVESTIMENTOS ---
  else if (path === '/relatorios/performance') {
    titleEl.textContent = 'Alocação da Carteira de Investimentos';
    descEl.textContent = 'Distribuição dos ativos cadastrados por indexador e classe.';

    thead.innerHTML = `<tr><th>Ativo</th><th>Indexador / Taxa</th><th style="text-align:right;">Valor Aplicado</th><th style="text-align:right;">% da Carteira</th></tr>`;

    const invs = await appState.fetchInvestimentos().catch(() => []);
    const total = (invs || []).reduce((s, i) => s + Number(i.valor_investido || 0), 0);

    if (!invs || invs.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Nenhum investimento cadastrado na carteira.</td></tr>';
      return;
    }

    invs.forEach((i) => {
      const val = Number(i.valor_investido || 0);
      const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
      tbody.innerHTML += `
        <tr>
          <td><strong>${i.ativo}</strong></td>
          <td class="text-muted">${i.indexador || '—'}${i.taxa_contratada ? ` (${i.taxa_contratada}%)` : ''}</td>
          <td style="text-align:right; color: var(--success-color); font-weight:600;">${fmtBRLRel(val)}</td>
          <td style="text-align:right;">${pct}%</td>
        </tr>
      `;
    });

    renderRelChart('doughnut', invs.map((i) => i.ativo), [{
      data: invs.map((i) => Number(i.valor_investido || 0)),
      backgroundColor: ['#16845B', '#2563EB', '#A16207', '#8b5cf6', '#C2414B', '#0ea5e9'],
      borderWidth: 2,
      borderColor: getComputedStyle(document.documentElement).getPropertyValue('--surface-color').trim()
    }]);
  }
}

function renderRelChart(type, labels, datasets) {
  const ctx = document.getElementById('relatorioChart');
  if (!ctx) return;

  const textColor = getComputedStyle(document.documentElement).getPropertyValue('--text-color').trim();

  relatorioChartInstance = new Chart(ctx, {
    type,
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: type === 'doughnut' ? 'right' : 'top',
          labels: { color: textColor, font: { family: "'Inter', sans-serif" } }
        }
      },
      scales: type === 'doughnut' ? {} : {
        x: { ticks: { color: textColor } },
        y: { ticks: { color: textColor } }
      },
      cutout: type === 'doughnut' ? '65%' : undefined
    }
  });
}

document.addEventListener('themeChanged', () => {
  if (relatorioChartInstance) {
    const path = window.location.hash.replace('#', '');
    if (path.startsWith('/relatorios/')) {
      initRelatorioView(path);
    }
  }
});
