// dashboard.js - Dashboard com Preset Mês/Ano e Validação contra Orçamento Planejado

document.addEventListener('routeChanged', (e) => {
  const { path } = e.detail;
  if (path === '/') {
    initDashboard();
  }
});

let expensesChartInstance = null;

async function initDashboard() {
  const inpMonth = document.getElementById('dash-period-month');
  const btnPrev = document.getElementById('dash-prev-month');
  const btnNext = document.getElementById('dash-next-month');

  if (inpMonth) {
    inpMonth.value = appState.getActivePeriod();
    inpMonth.onchange = () => {
      if (inpMonth.value) {
        appState.setActivePeriod(inpMonth.value);
        loadDashboardData();
      }
    };
  }
  if (btnPrev) {
    btnPrev.onclick = () => {
      const next = appState.shiftIsoMonth(appState.getActivePeriod(), -1);
      appState.setActivePeriod(next);
      if (inpMonth) inpMonth.value = next;
      loadDashboardData();
    };
  }
  if (btnNext) {
    btnNext.onclick = () => {
      const next = appState.shiftIsoMonth(appState.getActivePeriod(), 1);
      appState.setActivePeriod(next);
      if (inpMonth) inpMonth.value = next;
      loadDashboardData();
    };
  }

  await loadDashboardData();
}

async function loadDashboardData() {
  const period = appState.getActivePeriod();
  let transactions = [];
  let planning = null;

  if (CONFIG.USE_MOCKS) {
    transactions = [
      { tipo: 'despesa', valor_total: 450, categoria: 'Alimentação' },
      { tipo: 'receita', valor_total: 5000, categoria: 'Salário' },
      { tipo: 'despesa', valor_total: 120, categoria: 'Moradia' },
      { tipo: 'despesa', valor_total: 300, categoria: 'Transporte' }
    ];
  } else {
    [transactions, planning] = await Promise.all([
      appState.fetchAuth(`/budget/transactions?period=${encodeURIComponent(period)}`).catch(() => []),
      appState.fetchPlanejamento({ period }).catch(() => null)
    ]);
  }

  let totalReceitas = 0;
  let totalDespesas = 0;
  const despesasPorCategoria = {};

  (transactions || []).forEach((t) => {
    const valor = parseFloat(t.valor_total) || 0;
    if (t.tipo === 'receita') {
      totalReceitas += valor;
    } else {
      totalDespesas += valor;
      const cat = t.categoria || 'Sem categoria';
      despesasPorCategoria[cat] = (despesasPorCategoria[cat] || 0) + valor;
    }
  });

  const resumo = planning?.resumo || null;
  const recExec = resumo ? Number(resumo.receita_executada || 0) : totalReceitas;
  const despExec = resumo ? Number(resumo.despesa_executada || 0) : totalDespesas;
  const recPlan = resumo ? Number(resumo.receita_planejada || 0) : 0;
  const despPlan = resumo ? Number(resumo.despesa_planejada || 0) : 0;
  const saldo = recExec - despExec;

  const fmt = (v) => Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const saldoEl = document.getElementById('dash-saldo');
  if (saldoEl) saldoEl.textContent = fmt(saldo);

  const despEl = document.getElementById('dash-despesas');
  if (despEl) despEl.textContent = fmt(despExec);

  const recSubEl = document.getElementById('dash-receita-sub');
  if (recSubEl) {
    recSubEl.textContent = recPlan > 0
      ? `Receitas: R$ ${fmt(recExec)} de R$ ${fmt(recPlan)} planejados`
      : `Receitas no período: R$ ${fmt(recExec)}`;
  }

  const tetoSubEl = document.getElementById('dash-teto-sub');
  const barEl = document.getElementById('dash-plan-bar');
  const statusEl = document.getElementById('dash-plan-status');
  const detailEl = document.getElementById('dash-plan-detail');

  const pctDesp = despPlan > 0 ? (despExec / despPlan) * 100 : (despExec > 0 ? 100 : 0);
  if (tetoSubEl) {
    tetoSubEl.textContent = despPlan > 0
      ? `Orçado para ${appState.formatIsoMonthLabel(period)}: R$ ${fmt(despPlan)} (${Math.round(pctDesp)}%)`
      : `Nenhum teto orçado para ${appState.formatIsoMonthLabel(period)}`;
  }
  if (barEl) {
    barEl.style.width = `${Math.min(100, Math.max(0, despPlan > 0 ? pctDesp : 0))}%`;
    barEl.style.background = despPlan <= 0
      ? 'var(--text-muted)'
      : (despExec > despPlan ? 'var(--error-color)' : (pctDesp >= 80 ? 'var(--warning-color)' : 'var(--success-color)'));
  }

  if (statusEl && detailEl) {
    if (despPlan <= 0 && recPlan <= 0) {
      statusEl.textContent = '⚪ Planejamento Pendente';
      statusEl.style.color = 'var(--text-muted)';
      detailEl.textContent = 'Acesse Orçamentos / Metas para definir limites deste mês.';
    } else if (despPlan > 0 && despExec > despPlan + 0.009) {
      statusEl.textContent = '🔴 Teto Estourado';
      statusEl.style.color = 'var(--error-color)';
      detailEl.textContent = `Excedeu o planejado em R$ ${fmt(despExec - despPlan)}.`;
    } else if (despPlan > recPlan + 0.009) {
      statusEl.textContent = '🟡 Déficit no Plano';
      statusEl.style.color = '#d97706';
      detailEl.textContent = `Saídas orçadas superam entradas previstas em R$ ${fmt(despPlan - recPlan)}.`;
    } else if (pctDesp >= 80) {
      statusEl.textContent = '🟡 Atenção ao Limite';
      statusEl.style.color = '#d97706';
      detailEl.textContent = `Disponível no teto do mês: R$ ${fmt(despPlan - despExec)}.`;
    } else {
      statusEl.textContent = '🟢 Dentro do Planejado';
      statusEl.style.color = 'var(--success-color)';
      detailEl.textContent = `Folga no teto: R$ ${fmt(despPlan - despExec)} · Margem prevista: R$ ${fmt(recPlan - despPlan)}.`;
    }
  }

  renderExpensesDoughnut(despesasPorCategoria);
}

document.addEventListener('themeChanged', () => {
  if (expensesChartInstance && (window.location.hash === '' || window.location.hash === '#/')) {
    loadDashboardData();
  }
});

function renderExpensesDoughnut(dadosAgrupados) {
  const ctx = document.getElementById('expensesChart');
  if (!ctx) return;

  if (expensesChartInstance) {
    expensesChartInstance.destroy();
    expensesChartInstance = null;
  }

  const entries = Object.entries(dadosAgrupados).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) return;

  const topEntries = entries.slice(0, 8);
  if (entries.length > 8) {
    const others = entries.slice(8).reduce((s, [, v]) => s + v, 0);
    topEntries.push(['Outras categorias', others]);
  }

  expensesChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: topEntries.map(([k]) => k),
      datasets: [{
        data: topEntries.map(([, v]) => Number(v.toFixed(2))),
        backgroundColor: ['#16845B', '#2563EB', '#A16207', '#0D261C', '#64748B', '#C2414B', '#153A2A', '#8b5cf6', '#0ea5e9'],
        borderWidth: 2,
        borderColor: getComputedStyle(document.documentElement).getPropertyValue('--surface-color').trim()
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: {
            color: getComputedStyle(document.documentElement).getPropertyValue('--text-color').trim(),
            font: { family: "'Inter', sans-serif" }
          }
        }
      },
      cutout: '70%'
    }
  });
}
