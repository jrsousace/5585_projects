// budget.js - Módulo de Transações com OCR, Filtro Preset Mês/Ano e Referência do Orçamento Planejado

const txViewState = {
  mode: 'month', // 'month' | 'year' | 'all'
  id_cc: '',
  tipo: '',
  status: '',
  search: '',
  allTransactions: [],
  planning: null
};

document.addEventListener('routeChanged', (e) => {
  const { path } = e.detail;
  if (path === '/transacoes' && appState.hasModuleAccess('budget')) {
    initBudgetModule();
  }
});

function fmtMoneyBRL(val) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(val || 0));
}

async function initBudgetModule() {
  const selMode = document.getElementById('tx-period-mode');
  const inpMonth = document.getElementById('tx-period-month');
  const btnPrev = document.getElementById('tx-prev-month');
  const btnNext = document.getElementById('tx-next-month');
  const selCc = document.getElementById('tx-filter-cc');
  const selTipo = document.getElementById('tx-filter-tipo');
  const selStatus = document.getElementById('tx-filter-status');
  const inpSearch = document.getElementById('tx-search-input');

  if (inpMonth) inpMonth.value = appState.getActivePeriod();
  if (selMode) selMode.value = txViewState.mode;
  if (selTipo) selTipo.value = txViewState.tipo;
  if (selStatus) selStatus.value = txViewState.status;
  if (inpSearch) inpSearch.value = txViewState.search;

  // Popula filtro de Centros de Custo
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
      selCc.value = txViewState.id_cc;
    } catch (err) {
      console.warn('Não foi possível carregar centros de custo no filtro:', err);
    }
  }

  const syncMonthNavVisibility = () => {
    const wrap = document.getElementById('tx-month-nav-wrap');
    if (wrap && selMode) {
      wrap.style.display = selMode.value === 'all' ? 'none' : 'inline-flex';
    }
  };
  syncMonthNavVisibility();

  selMode?.addEventListener('change', () => {
    txViewState.mode = selMode.value;
    syncMonthNavVisibility();
    reloadTransactionsAndReference();
  });

  inpMonth?.addEventListener('change', () => {
    if (inpMonth.value) {
      appState.setActivePeriod(inpMonth.value);
      reloadTransactionsAndReference();
    }
  });

  btnPrev?.addEventListener('click', () => {
    const next = appState.shiftIsoMonth(appState.getActivePeriod(), -1);
    appState.setActivePeriod(next);
    if (inpMonth) inpMonth.value = next;
    reloadTransactionsAndReference();
  });

  btnNext?.addEventListener('click', () => {
    const next = appState.shiftIsoMonth(appState.getActivePeriod(), 1);
    appState.setActivePeriod(next);
    if (inpMonth) inpMonth.value = next;
    reloadTransactionsAndReference();
  });

  selCc?.addEventListener('change', () => {
    txViewState.id_cc = selCc.value;
    reloadTransactionsAndReference();
  });

  selTipo?.addEventListener('change', () => {
    txViewState.tipo = selTipo.value;
    applyClientFiltersAndRender();
  });

  selStatus?.addEventListener('change', () => {
    txViewState.status = selStatus.value;
    applyClientFiltersAndRender();
  });

  inpSearch?.addEventListener('input', () => {
    txViewState.search = inpSearch.value.trim().toLowerCase();
    applyClientFiltersAndRender();
  });

  await reloadTransactionsAndReference();
}

async function reloadTransactionsAndReference() {
  const ym = appState.getActivePeriod();
  let periodParam = ym;
  if (txViewState.mode === 'year') periodParam = ym.slice(0, 4);
  else if (txViewState.mode === 'all') periodParam = 'all';

  if (CONFIG.USE_MOCKS) {
    txViewState.allTransactions = await mockFetchTransactions();
    txViewState.planning = null;
  } else {
    const qs = new URLSearchParams();
    if (periodParam !== 'all') qs.set('period', periodParam);
    if (txViewState.id_cc) qs.set('id_cc', txViewState.id_cc);
    const txUrl = qs.toString() ? `/budget/transactions?${qs.toString()}` : '/budget/transactions';

    const [transactions, planning] = await Promise.all([
      appState.fetchAuth(txUrl).catch((err) => {
        console.error('Erro ao carregar transações:', err);
        return [];
      }),
      appState.fetchPlanejamento({ period: periodParam, id_cc: txViewState.id_cc || undefined }).catch((err) => {
        console.warn('Erro ao carregar referência de planejamento:', err);
        return null;
      })
    ]);
    txViewState.allTransactions = Array.isArray(transactions) ? transactions : [];
    txViewState.planning = planning;
  }

  appState.budget.transactions = txViewState.allTransactions;
  renderBudgetReferenceStrip(txViewState.planning, txViewState.allTransactions);
  applyClientFiltersAndRender();
}

function renderBudgetReferenceStrip(planning, transactions) {
  const recExecEl = document.getElementById('tx-ref-rec-exec');
  const recPlanEl = document.getElementById('tx-ref-rec-plan');
  const recBadgeEl = document.getElementById('tx-ref-rec-badge');
  const despExecEl = document.getElementById('tx-ref-desp-exec');
  const despPlanEl = document.getElementById('tx-ref-desp-plan');
  const despBadgeEl = document.getElementById('tx-ref-desp-badge');
  const despBarEl = document.getElementById('tx-ref-desp-bar');
  const resEl = document.getElementById('tx-ref-resultado');
  const folgaEl = document.getElementById('tx-ref-folga');
  if (!recExecEl) return;

  const fallbackRec = transactions.filter((t) => t.tipo === 'receita').reduce((s, t) => s + Number(t.valor_total || 0), 0);
  const fallbackDesp = transactions.filter((t) => t.tipo !== 'receita').reduce((s, t) => s + Number(t.valor_total || 0), 0);

  const resumo = planning?.resumo || {
    receita_planejada: 0,
    receita_executada: fallbackRec,
    percentual_execucao_receita: 0,
    despesa_planejada: 0,
    despesa_executada: fallbackDesp,
    percentual_execucao_despesa: 0,
    resultado_executado: fallbackRec - fallbackDesp,
    folga_orcamentaria: -fallbackDesp,
    validacao_execucao: 'sem_movimento'
  };

  recExecEl.textContent = fmtMoneyBRL(resumo.receita_executada);
  recPlanEl.textContent = `Planejado no período: ${fmtMoneyBRL(resumo.receita_planejada)}`;
  if (recBadgeEl) {
    if (resumo.receita_planejada > 0) {
      recBadgeEl.textContent = `${Math.round(resumo.percentual_execucao_receita)}%`;
      recBadgeEl.className = `exec-pill ${resumo.percentual_execucao_receita >= 100 ? 'exec-pill-ok' : 'exec-pill-neutral'}`;
    } else {
      recBadgeEl.textContent = 'Sem meta';
      recBadgeEl.className = 'exec-pill exec-pill-neutral';
    }
  }

  despExecEl.textContent = fmtMoneyBRL(resumo.despesa_executada);
  despPlanEl.textContent = `Teto planejado: ${fmtMoneyBRL(resumo.despesa_planejada)}`;

  const pctDesp = Number(resumo.percentual_execucao_despesa || 0);
  if (despBarEl) {
    despBarEl.style.width = `${Math.min(100, Math.max(0, resumo.despesa_planejada > 0 ? pctDesp : (resumo.despesa_executada > 0 ? 100 : 0)))}%`;
    despBarEl.style.background = resumo.despesa_planejada === 0
      ? 'var(--text-muted)'
      : (pctDesp > 100 ? 'var(--error-color)' : (pctDesp >= 80 ? 'var(--warning-color)' : 'var(--success-color)'));
  }

  if (despBadgeEl) {
    if (resumo.despesa_planejada <= 0 && resumo.despesa_executada > 0) {
      despBadgeEl.textContent = '⚠️ Sem orçamento';
      despBadgeEl.className = 'exec-pill exec-pill-warn';
    } else if (resumo.despesa_planejada <= 0) {
      despBadgeEl.textContent = 'Não orçado';
      despBadgeEl.className = 'exec-pill exec-pill-neutral';
    } else if (pctDesp > 100) {
      despBadgeEl.textContent = `🔴 ${Math.round(pctDesp)}% (Estourado)`;
      despBadgeEl.className = 'exec-pill exec-pill-over';
    } else if (pctDesp >= 80) {
      despBadgeEl.textContent = `🟡 ${Math.round(pctDesp)}% (Atenção)`;
      despBadgeEl.className = 'exec-pill exec-pill-warn';
    } else {
      despBadgeEl.textContent = `🟢 ${Math.round(pctDesp)}% (Dentro)`;
      despBadgeEl.className = 'exec-pill exec-pill-ok';
    }
  }

  const resultado = Number(resumo.resultado_executado || 0);
  resEl.textContent = `${resultado >= 0 ? '+ ' : '- '}${fmtMoneyBRL(Math.abs(resultado))}`;
  resEl.style.color = resultado >= 0 ? 'var(--success-color)' : 'var(--error-color)';

  if (resumo.despesa_planejada > 0) {
    const folga = Number(resumo.folga_orcamentaria || 0);
    folgaEl.textContent = folga >= 0
      ? `Disponível no teto do período: ${fmtMoneyBRL(folga)}`
      : `Excesso sobre o teto planejado: ${fmtMoneyBRL(Math.abs(folga))}`;
  } else {
    folgaEl.textContent = 'Defina limites em Orçamentos / Metas para validar desvios.';
  }
}

function applyClientFiltersAndRender() {
  const filtered = txViewState.allTransactions.filter((t) => {
    if (txViewState.tipo && t.tipo !== txViewState.tipo) return false;
    if (txViewState.status) {
      const st = t.transacao_status || 'pago';
      if (txViewState.status === 'pendente' && st !== 'pendente' && st !== 'atrasado') return false;
      if (txViewState.status === 'pago' && st !== 'pago') return false;
    }
    if (txViewState.search) {
      const hay = `${t.descricao || ''} ${t.categoria || ''} ${t.nome_grupo || ''} ${t.nome_conta || ''} ${t.nome_cartao || ''} ${t.documento_emissor || ''}`.toLowerCase();
      if (!hay.includes(txViewState.search)) return false;
    }
    return true;
  });

  renderTransactionsTable(filtered);
}

function renderTransactionsTable(transactions) {
  const tbody = document.getElementById('lista-transacoes');
  if (!tbody) return;

  tbody.innerHTML = '';

  if (transactions.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">Nenhuma transação encontrada para o período/filtro selecionado.</td></tr>';
    return;
  }

  const fragment = document.createDocumentFragment();

  transactions.forEach((t) => {
    const tr = document.createElement('tr');
    const date = new Date(t.data_vencimento).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
    const value = fmtMoneyBRL(t.valor_total);
    const valueColor = t.tipo === 'despesa' ? 'var(--error-color)' : 'var(--success-color)';
    const originParts = [];
    if (t.nome_cartao) {
      const modLabel = t.modalidade_cartao === 'credito' ? 'Crédito' : (t.modalidade_cartao === 'debito' ? 'Débito' : '');
      originParts.push(`💳 ${t.nome_cartao}${modLabel ? ` (${modLabel})` : ''}`);
    } else if (t.nome_conta) {
      originParts.push(t.nome_conta);
    } else if (t.forma_pagamento) {
      originParts.push(t.forma_pagamento);
    }
    const formaPg = originParts.join(' · ') || '-';

    const appendCell = (text, className) => {
      const cell = document.createElement('td');
      cell.textContent = text;
      if (className) cell.className = className;
      tr.appendChild(cell);
      return cell;
    };

    const dateCell = appendCell(date);
    if (t.transacao_status === 'atrasado' || t.transacao_status === 'pendente') {
      const status = document.createElement('small');
      status.textContent = t.transacao_status === 'atrasado' ? 'Atrasado' : 'Pendente';
      status.style.color = t.transacao_status === 'atrasado' ? 'var(--error-color)' : 'var(--warning-color)';
      dateCell.appendChild(document.createElement('br'));
      dateCell.appendChild(status);
    }

    const descCell = document.createElement('td');
    const descSpan = document.createElement('span');
    descSpan.textContent = t.descricao || '';
    descCell.appendChild(descSpan);

    if (t.id_documento_importado) {
      const ocrTag = document.createElement('button');
      ocrTag.type = 'button';
      ocrTag.className = 'ocr-origin-badge';
      ocrTag.style.border = 'none';
      ocrTag.dataset.action = 'ver-itens-fatura';
      ocrTag.dataset.id = t.id_documento_importado;
      ocrTag.title = `Originado de documento importado${t.documento_emissor ? ` (${t.documento_emissor})` : ''}. Clique para ver o lote.`;
      ocrTag.textContent = '📄 OCR';
      descCell.appendChild(ocrTag);
    }
    tr.appendChild(descCell);

    appendCell(t.categoria || '— Sem categoria —');
    appendCell(formaPg);
    const valueCell = appendCell(`${t.tipo === 'despesa' ? '- ' : '+ '}${value}`);
    valueCell.style.color = valueColor;
    valueCell.style.fontWeight = '600';

    const actionsCell = document.createElement('td');
    actionsCell.style.whiteSpace = 'nowrap';
    if (t.transacao_status === 'pendente' || t.transacao_status === 'atrasado') {
      const payButton = document.createElement('button');
      payButton.type = 'button';
      payButton.className = 'btn btn-outline';
      payButton.style.cssText = 'padding: 0.25rem 0.5rem; min-height: auto; color: var(--success-color); border-color: var(--success-color); margin-right: 0.25rem;';
      payButton.dataset.action = 'pagar-transacao';
      payButton.dataset.id = t.id_transacao;
      payButton.dataset.valor = t.valor_total;
      payButton.title = 'Tornar Pago';
      payButton.textContent = '✔️ Pago';
      actionsCell.appendChild(payButton);
    }
    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'btn btn-outline';
    editButton.style.cssText = 'padding: 0.25rem 0.5rem; min-height: auto;';
    editButton.dataset.action = 'edit-transacao';
    editButton.dataset.id = t.id_transacao;
    editButton.textContent = '✏️';
    actionsCell.appendChild(editButton);
    tr.appendChild(actionsCell);

    fragment.appendChild(tr);
  });

  tbody.appendChild(fragment);
}

function mockFetchTransactions() {
  return Promise.resolve([
    {
      id_transacao: 'uuid-1',
      data_vencimento: new Date().toISOString().slice(0, 10),
      transacao_status: 'pago',
      descricao: 'Supermercado',
      categoria: 'Supermercado / Mercearia',
      forma_pagamento: 'Cartão de Crédito',
      valor_total: 450.00,
      tipo: 'despesa'
    },
    {
      id_transacao: 'uuid-2',
      data_vencimento: new Date().toISOString().slice(0, 10),
      transacao_status: 'pago',
      descricao: 'Salário',
      categoria: 'Salário / Pró-labore',
      forma_pagamento: 'PIX',
      valor_total: 5000.00,
      tipo: 'receita'
    }
  ]);
}
