// config.js - Módulo de configurações e Cadastros auxiliares

const hierarchySheetState = {
  initialized: false,
  expandedCcs: new Set(),
  expandedGroups: new Set(),
  searchQuery: ''
};

const accountsSheetState = {
  initialized: false,
  expandedAccounts: new Set(),
  expandedCards: new Set(),
  searchQuery: ''
};

const fmtCurrencyBRL = (val) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(val || 0));

window.expandSheetGroup = function expandSheetGroup(groupId, ccId) {
  if (ccId) hierarchySheetState.expandedCcs.add(String(ccId));
  if (groupId) hierarchySheetState.expandedGroups.add(String(groupId));
};

window.expandAccountSheetNode = function expandAccountSheetNode(accountId, cardId = null) {
  if (accountId) accountsSheetState.expandedAccounts.add(String(accountId));
  if (cardId) accountsSheetState.expandedCards.add(String(cardId));
};

document.addEventListener('routeChanged', (e) => {
  const { path } = e.detail;
  
  if (path === '/config/bancos') {
    initBancosView();
  } else if (path === '/cadastros/contas') {
    initContasView();
  } else if (path === '/cadastros/categorias' || path === '/cadastros/centros-custo') {
    initGruposCategoriasView();
  } else if (path === '/cadastros/formas-pgto') {
    initSimplesView('Formas de Pagamento', 'Forma de Pagamento', appState.fetchFormasPgto.bind(appState));
  } else if (path === '/cadastros/tipos-invest') {
    initSimplesView('Tipos de Investimento', 'Tipo de Investimento', appState.fetchTiposInvestimento.bind(appState));
  } else if (path === '/config/perfil') {
    initPerfilView();
  } else if (path === '/config/assinatura') {
    initAssinaturaView();
  }
});

// --- CADASTROS ---

async function initBancosView() {
  const tbody = document.getElementById('lista-bancos');
  if (!tbody) return;

  const searchInput = document.getElementById('bancos-search-input');
  const syncBtn = document.getElementById('btn-sync-bancos');
  const statusEl = document.getElementById('bancos-sync-status');

  let bancos = [];
  try {
    bancos = await appState.fetchBancos();
  } catch (err) {
    console.error('Erro ao carregar bancos:', err);
    tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Não foi possível carregar a base de instituições.</td></tr>';
    return;
  }

  const renderBanks = () => {
    const term = (searchInput ? searchInput.value : '').trim().toLowerCase();
    tbody.replaceChildren();

    const filtered = term
      ? bancos.filter((b) =>
          [b.compe, b.ispb, b.nome_curto, b.nome_completo, b.swift_bic]
            .some((field) => String(field || '').toLowerCase().includes(term))
        )
      : bancos;

    if (statusEl && !statusEl.dataset.flash) {
      statusEl.textContent = `${filtered.length} de ${bancos.length} instituições exibidas`;
    }

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Nenhuma instituição encontrada para o filtro informado.</td></tr>';
      return;
    }

    const fragment = document.createDocumentFragment();
    filtered.forEach((b) => {
      const tr = document.createElement('tr');
      tr.className = 'sheet-row-categoria';

      const tdCompe = document.createElement('td');
      const strong = document.createElement('strong');
      strong.textContent = b.compe || '-';
      tdCompe.appendChild(strong);

      const tdIspb = document.createElement('td');
      tdIspb.style.fontFamily = 'monospace';
      tdIspb.textContent = b.ispb || '-';

      const tdNome = document.createElement('td');
      tdNome.textContent = b.nome_completo || b.nome_curto || '-';

      const tdSwift = document.createElement('td');
      tdSwift.className = 'text-muted';
      tdSwift.style.fontSize = '0.84rem';
      tdSwift.textContent = b.swift_bic || '—';

      const tdAction = document.createElement('td');
      const divAct = document.createElement('div');
      divAct.className = 'sheet-actions';
      const btnEdit = document.createElement('button');
      btnEdit.type = 'button';
      btnEdit.className = 'btn btn-outline sheet-btn-inline';
      btnEdit.dataset.action = 'editar-banco';
      btnEdit.dataset.compe = b.compe;
      btnEdit.title = `Editar ${b.nome_completo || b.compe}`;
      btnEdit.textContent = '✏️';
      divAct.appendChild(btnEdit);
      tdAction.appendChild(divAct);

      tr.append(tdCompe, tdIspb, tdNome, tdSwift, tdAction);
      fragment.appendChild(tr);
    });
    tbody.appendChild(fragment);
  };

  if (searchInput) {
    searchInput.addEventListener('input', renderBanks);
  }

  if (syncBtn) {
    syncBtn.addEventListener('click', async () => {
      syncBtn.disabled = true;
      const originalLabel = syncBtn.textContent;
      syncBtn.textContent = 'Sincronizando...';
      try {
        const res = await appState.sincronizarBancos();
        bancos = await appState.fetchBancos();
        if (statusEl) {
          statusEl.dataset.flash = '1';
          statusEl.textContent = res.message || 'Base de bancos atualizada.';
          setTimeout(() => { delete statusEl.dataset.flash; }, 5000);
        }
        renderBanks();
      } catch (err) {
        alert('Erro ao atualizar base de bancos: ' + err.message);
      } finally {
        syncBtn.disabled = false;
        syncBtn.textContent = originalLabel;
      }
    });
  }

  renderBanks();
}

const ACCOUNT_TYPE_LABELS = {
  dinheiro: 'Dinheiro Físico (Sem cartão)',
  corrente: 'Conta Corrente / Digital',
  pagamento: 'Conta de Pagamento',
  poupanca: 'Conta Poupança',
  investimento: 'Conta Corretora / Invest.'
};

const CARD_MODALITY_LABELS = {
  multiplo: 'Múltiplo (Crédito + Débito)',
  credito: 'Somente Crédito',
  debito: 'Somente Débito'
};

async function initContasView() {
  const tbody = document.getElementById('accounts-sheet-body');
  if (!tbody) return;

  try {
    const [contas, cartoes] = await Promise.all([
      appState.fetchContas(),
      appState.fetchCartoes()
    ]);

    if (!accountsSheetState.initialized) {
      contas.forEach((c) => accountsSheetState.expandedAccounts.add(String(c.id_conta)));
      cartoes.forEach((k) => accountsSheetState.expandedCards.add(String(k.id_cartao)));
      accountsSheetState.initialized = true;
    }

    const searchInput = document.getElementById('accounts-sheet-search');
    const summaryEl = document.getElementById('accounts-sheet-summary');
    const btnLvl1 = document.getElementById('btn-acc-lvl1');
    const btnLvl2 = document.getElementById('btn-acc-lvl2');
    const btnLvl3 = document.getElementById('btn-acc-lvl3');

    if (summaryEl) {
      summaryEl.textContent = `${contas.length} ${contas.length === 1 ? 'Conta' : 'Contas'} · ${cartoes.length} ${cartoes.length === 1 ? 'Cartão' : 'Cartões'}`;
    }

    const cardsByAccount = new Map();
    contas.forEach((c) => cardsByAccount.set(String(c.id_conta), []));
    cartoes.forEach((k) => {
      const accId = String(k.id_conta);
      if (!cardsByAccount.has(accId)) cardsByAccount.set(accId, []);
      cardsByAccount.get(accId).push(k);
    });

    const renderAccountsSheet = () => {
      const term = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const filtering = term.length > 0;
      tbody.replaceChildren();

      const fragment = document.createDocumentFragment();
      let rendered = 0;

      for (const c of contas) {
        const accId = String(c.id_conta);
        const isCash = c.tipo_conta === 'dinheiro' || String(c.conta || '').trim().toLowerCase() === 'dinheiro físico';
        const accCards = cardsByAccount.get(accId) || [];
        const accText = [c.conta, c.codigo_banco, c.banco, c.agencia, c.num_conta].filter(Boolean).join(' ').toLowerCase();
        const accMatch = filtering && accText.includes(term);

        const visibleCards = filtering && !accMatch
          ? accCards.filter((k) =>
              [k.nome_cartao, k.bandeira, k.ultimos_digitos, CARD_MODALITY_LABELS[k.modalidade]]
                .some((f) => String(f || '').toLowerCase().includes(term))
            )
          : accCards;

        if (filtering && !accMatch && visibleCards.length === 0) continue;

        const isAccExpanded = !isCash && (filtering || accountsSheetState.expandedAccounts.has(accId));

        // LINHA NÍVEL 1: CONTA / CARTEIRA
        const trAcc = document.createElement('tr');
        trAcc.className = 'sheet-row-cc';

        const tdTree = document.createElement('td');
        const divTree = document.createElement('div');
        divTree.className = 'sheet-cell-tree';

        if (!isCash) {
          const btnToggle = document.createElement('button');
          btnToggle.type = 'button';
          btnToggle.className = 'sheet-toggle-btn';
          btnToggle.textContent = isAccExpanded ? '▼' : '▶';
          btnToggle.title = isAccExpanded ? 'Recolher Cartões desta Conta' : 'Expandir Cartões desta Conta';
          btnToggle.addEventListener('click', () => {
            if (accountsSheetState.expandedAccounts.has(accId)) {
              accountsSheetState.expandedAccounts.delete(accId);
            } else {
              accountsSheetState.expandedAccounts.add(accId);
            }
            renderAccountsSheet();
          });
          divTree.appendChild(btnToggle);
        }

        const spanName = document.createElement('span');
        spanName.textContent = `${isCash ? '💵' : '🏦'} ${c.conta}`;
        if (!isCash) {
          spanName.style.cursor = 'pointer';
          spanName.addEventListener('click', () => {
            if (accountsSheetState.expandedAccounts.has(accId)) accountsSheetState.expandedAccounts.delete(accId);
            else accountsSheetState.expandedAccounts.add(accId);
            renderAccountsSheet();
          });
        }
        divTree.appendChild(spanName);

        if (c.is_padrao) {
          const badge = document.createElement('span');
          badge.className = 'sheet-level-pill sheet-level-cc';
          badge.textContent = 'Padrão';
          divTree.appendChild(badge);
        }
        tdTree.appendChild(divTree);

        const tdBank = document.createElement('td');
        if (isCash) {
          const pillCash = document.createElement('span');
          pillCash.className = 'sheet-level-pill sheet-level-cat';
          pillCash.textContent = 'Espécie · Sem cartão';
          tdBank.appendChild(pillCash);
        } else {
          const bankLabel = [c.codigo_banco ? `[${c.codigo_banco}]` : null, c.banco || ACCOUNT_TYPE_LABELS[c.tipo_conta] || 'Conta Bancária']
            .filter(Boolean).join(' ');
          const agCc = [c.agencia ? `Ag ${c.agencia}` : null, c.num_conta ? `CC ${c.num_conta}${c.digito ? '-' + c.digito : ''}` : null]
            .filter(Boolean).join(' · ');
          const divBank = document.createElement('div');
          divBank.textContent = bankLabel;
          divBank.style.fontSize = '0.86rem';
          if (agCc) {
            const smallAg = document.createElement('small');
            smallAg.className = 'text-muted';
            smallAg.style.display = 'block';
            smallAg.textContent = agCc;
            divBank.appendChild(smallAg);
          }
          tdBank.appendChild(divBank);
        }

        const tdBalance = document.createElement('td');
        const saldoAtual = Number(c.saldo_atual ?? c.saldo_inicial ?? 0);
        const strongBal = document.createElement('strong');
        strongBal.style.color = saldoAtual >= 0 ? 'var(--success-color)' : 'var(--error-color)';
        strongBal.textContent = `Saldo: ${fmtCurrencyBRL(saldoAtual)}`;
        tdBalance.appendChild(strongBal);
        if (!isCash) {
          const smallCards = document.createElement('small');
          smallCards.className = 'text-muted';
          smallCards.style.display = 'block';
          smallCards.textContent = `${accCards.length} ${accCards.length === 1 ? 'cartão vinculado' : 'cartões vinculados'}`;
          tdBalance.appendChild(smallCards);
        }

        const tdActions = document.createElement('td');
        const divActions = document.createElement('div');
        divActions.className = 'sheet-actions';

        if (!isCash) {
          const btnAddCard = document.createElement('button');
          btnAddCard.type = 'button';
          btnAddCard.className = 'btn btn-outline sheet-btn-inline';
          btnAddCard.dataset.action = 'novo-cartao';
          btnAddCard.dataset.contaId = accId;
          btnAddCard.title = `Vincular Cartão à conta ${c.conta}`;
          btnAddCard.textContent = '+ Cartão';
          divActions.appendChild(btnAddCard);
        }

        const btnEditAcc = document.createElement('button');
        btnEditAcc.type = 'button';
        btnEditAcc.className = 'btn btn-outline sheet-btn-inline';
        btnEditAcc.dataset.action = 'editar-conta';
        btnEditAcc.dataset.id = accId;
        btnEditAcc.title = `Editar Conta ${c.conta}`;
        btnEditAcc.textContent = '✏️';
        divActions.appendChild(btnEditAcc);

        tdActions.appendChild(divActions);
        trAcc.append(tdTree, tdBank, tdBalance, tdActions);
        fragment.appendChild(trAcc);
        rendered++;

        if (isCash || !isAccExpanded) continue;

        if (visibleCards.length === 0) {
          const trNoCard = document.createElement('tr');
          trNoCard.className = 'sheet-row-categoria';
          const tdNoCard = document.createElement('td');
          tdNoCard.colSpan = 4;
          tdNoCard.className = 'text-muted';
          tdNoCard.style.paddingLeft = '2.4rem';
          tdNoCard.style.fontSize = '0.84rem';
          tdNoCard.textContent = 'Nenhum cartão vinculado a esta conta. Clique em "+ Cartão" para cadastrar (Débito, Crédito ou Múltiplo).';
          trNoCard.appendChild(tdNoCard);
          fragment.appendChild(trNoCard);
          rendered++;
          continue;
        }

        // LINHA NÍVEL 2: CARTÕES VINCULADOS À CONTA
        visibleCards.forEach((k, kIdx) => {
          const cardId = String(k.id_cartao);
          const isLastCard = kIdx === visibleCards.length - 1;
          const isCardExpanded = filtering || accountsSheetState.expandedCards.has(cardId);

          const trCard = document.createElement('tr');
          trCard.className = 'sheet-row-grupo';

          const tdCardTree = document.createElement('td');
          const divCardTree = document.createElement('div');
          divCardTree.className = 'sheet-cell-tree sheet-indent-grupo';

          const guide = document.createElement('span');
          guide.className = 'sheet-tree-guide';
          guide.textContent = isLastCard ? '└─' : '├─';

          const btnToggleCard = document.createElement('button');
          btnToggleCard.type = 'button';
          btnToggleCard.className = 'sheet-toggle-btn';
          btnToggleCard.textContent = isCardExpanded ? '▼' : '▶';
          btnToggleCard.title = 'Ver saldos separados de Débito e Crédito';
          btnToggleCard.addEventListener('click', () => {
            if (accountsSheetState.expandedCards.has(cardId)) accountsSheetState.expandedCards.delete(cardId);
            else accountsSheetState.expandedCards.add(cardId);
            renderAccountsSheet();
          });

          const cardTitle = [
            `💳 ${k.nome_cartao}`,
            k.bandeira ? `(${k.bandeira}${k.ultimos_digitos ? ' •••• ' + k.ultimos_digitos : ''})` : (k.ultimos_digitos ? `(•••• ${k.ultimos_digitos})` : '')
          ].filter(Boolean).join(' ');

          const spanCard = document.createElement('span');
          spanCard.textContent = cardTitle;
          spanCard.style.cursor = 'pointer';
          spanCard.addEventListener('click', () => btnToggleCard.click());

          divCardTree.append(guide, btnToggleCard, spanCard);
          tdCardTree.appendChild(divCardTree);

          const tdCardMod = document.createElement('td');
          const pillMod = document.createElement('span');
          pillMod.className = 'sheet-level-pill sheet-level-grupo';
          pillMod.textContent = CARD_MODALITY_LABELS[k.modalidade] || k.modalidade;
          tdCardMod.appendChild(pillMod);

          const tdCardBal = document.createElement('td');
          tdCardBal.style.fontSize = '0.83rem';
          if (k.modalidade === 'debito') {
            tdCardBal.textContent = `Usa Saldo da Conta (${fmtCurrencyBRL(saldoAtual)})`;
          } else {
            const fatura = Number(k.fatura_credito_aberta || 0);
            const disp = Number(k.limite_disponivel ?? (Number(k.limite_credito || 0) - fatura));
            tdCardBal.textContent = `Fatura: ${fmtCurrencyBRL(fatura)} · Disp.: ${fmtCurrencyBRL(disp)}`;
          }

          const tdCardAct = document.createElement('td');
          const divCardAct = document.createElement('div');
          divCardAct.className = 'sheet-actions';
          const btnEditCard = document.createElement('button');
          btnEditCard.type = 'button';
          btnEditCard.className = 'btn btn-outline sheet-btn-inline';
          btnEditCard.dataset.action = 'editar-cartao';
          btnEditCard.dataset.id = cardId;
          btnEditCard.title = `Editar Cartão ${k.nome_cartao}`;
          btnEditCard.textContent = '✏️';
          divCardAct.appendChild(btnEditCard);
          tdCardAct.appendChild(divCardAct);

          trCard.append(tdCardTree, tdCardMod, tdCardBal, tdCardAct);
          fragment.appendChild(trCard);
          rendered++;

          if (!isCardExpanded) return;

          // LINHAS NÍVEL 3: TRILHAS DE SALDO SEPARADAS (DÉBITO vs CRÉDITO NO MESMO CARTÃO)
          const hasDebit = k.modalidade === 'debito' || k.modalidade === 'multiplo';
          const hasCredit = k.modalidade === 'credito' || k.modalidade === 'multiplo';

          if (hasDebit) {
            const trDeb = document.createElement('tr');
            trDeb.className = 'sheet-row-categoria';
            const tdDebTree = document.createElement('td');
            const divDeb = document.createElement('div');
            divDeb.className = 'sheet-cell-tree sheet-indent-cat';
            const gDeb = document.createElement('span');
            gDeb.className = 'sheet-tree-guide';
            gDeb.textContent = hasCredit ? '├─' : '└─';
            const sDeb = document.createElement('span');
            sDeb.textContent = `🟢 Função Débito (abate direto de "${c.conta}")`;
            divDeb.append(gDeb, sDeb);
            tdDebTree.appendChild(divDeb);

            const tdDebMod = document.createElement('td');
            tdDebMod.className = 'text-muted';
            tdDebMod.style.fontSize = '0.82rem';
            tdDebMod.textContent = 'Saldo Conta Corrente';

            const tdDebBal = document.createElement('td');
            tdDebBal.style.fontSize = '0.82rem';
            tdDebBal.textContent = `Movimentado no Débito: ${fmtCurrencyBRL(k.movimentado_debito || 0)}`;

            const tdDebAct = document.createElement('td');
            tdDebAct.className = 'text-muted';
            tdDebAct.style.textAlign = 'right';
            tdDebAct.style.fontSize = '0.78rem';
            tdDebAct.textContent = 'À vista';

            trDeb.append(tdDebTree, tdDebMod, tdDebBal, tdDebAct);
            fragment.appendChild(trDeb);
            rendered++;
          }

          if (hasCredit) {
            const trCred = document.createElement('tr');
            trCred.className = 'sheet-row-categoria';
            const tdCredTree = document.createElement('td');
            const divCred = document.createElement('div');
            divCred.className = 'sheet-cell-tree sheet-indent-cat';
            const gCred = document.createElement('span');
            gCred.className = 'sheet-tree-guide';
            gCred.textContent = '└─';
            const sCred = document.createElement('span');
            const cycleInfo = (k.dia_fechamento || k.dia_vencimento)
              ? ` · Fecha dia ${k.dia_fechamento || '-'} / Vence dia ${k.dia_vencimento || '-'}`
              : '';
            sCred.textContent = `🟣 Função Crédito (Fatura & Limite próprios${cycleInfo})`;
            divCred.append(gCred, sCred);
            tdCredTree.appendChild(divCred);

            const tdCredMod = document.createElement('td');
            tdCredMod.className = 'text-muted';
            tdCredMod.style.fontSize = '0.82rem';
            tdCredMod.textContent = `Limite: ${fmtCurrencyBRL(k.limite_credito || 0)}`;

            const tdCredBal = document.createElement('td');
            tdCredBal.style.fontSize = '0.82rem';
            const fatura = Number(k.fatura_credito_aberta || 0);
            const disp = Number(k.limite_disponivel ?? (Number(k.limite_credito || 0) - fatura));
            tdCredBal.textContent = `Em Fatura: ${fmtCurrencyBRL(fatura)} · Livre: ${fmtCurrencyBRL(disp)}`;

            const tdCredAct = document.createElement('td');
            tdCredAct.className = 'text-muted';
            tdCredAct.style.textAlign = 'right';
            tdCredAct.style.fontSize = '0.78rem';
            tdCredAct.textContent = 'Pós-pago';

            trCred.append(tdCredTree, tdCredMod, tdCredBal, tdCredAct);
            fragment.appendChild(trCred);
            rendered++;
          }
        });
      }

      if (rendered === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Nenhuma conta ou cartão encontrado.</td></tr>';
        return;
      }

      tbody.appendChild(fragment);
    };

    if (searchInput) {
      searchInput.value = accountsSheetState.searchQuery;
      searchInput.addEventListener('input', () => {
        accountsSheetState.searchQuery = searchInput.value;
        renderAccountsSheet();
      });
    }
    if (btnLvl1) {
      btnLvl1.addEventListener('click', () => {
        accountsSheetState.expandedAccounts.clear();
        accountsSheetState.expandedCards.clear();
        renderAccountsSheet();
      });
    }
    if (btnLvl2) {
      btnLvl2.addEventListener('click', () => {
        contas.forEach((c) => accountsSheetState.expandedAccounts.add(String(c.id_conta)));
        accountsSheetState.expandedCards.clear();
        renderAccountsSheet();
      });
    }
    if (btnLvl3) {
      btnLvl3.addEventListener('click', () => {
        contas.forEach((c) => accountsSheetState.expandedAccounts.add(String(c.id_conta)));
        cartoes.forEach((k) => accountsSheetState.expandedCards.add(String(k.id_cartao)));
        renderAccountsSheet();
      });
    }

    renderAccountsSheet();
  } catch (err) {
    console.error('Erro ao carregar planilha de Contas e Cartões:', err);
    tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Erro ao carregar contas e cartões.</td></tr>';
  }
}

async function initGruposCategoriasView() {
  const tbody = document.getElementById('hierarchy-sheet-body');
  if (!tbody) return;

  try {
    const [centrosCusto, grupos, categorias] = await Promise.all([
      appState.fetchCentrosCusto(),
      appState.fetchGrupos(),
      appState.fetchCategorias()
    ]);

    if (!hierarchySheetState.initialized) {
      centrosCusto.forEach((cc) => hierarchySheetState.expandedCcs.add(String(cc.id_cc || cc.id)));
      // Expande o primeiro grupo por padrão para demonstrar a árvore 3 níveis imediatamente
      if (grupos.length > 0) {
        hierarchySheetState.expandedGroups.add(String(grupos[0].id_grupo));
      }
      hierarchySheetState.initialized = true;
    } else {
      // Garante que qualquer novo CC apareça expandido
      centrosCusto.forEach((cc) => {
        const ccId = String(cc.id_cc || cc.id);
        if (cc.is_padrao && hierarchySheetState.expandedCcs.size === 0) {
          hierarchySheetState.expandedCcs.add(ccId);
        }
      });
    }

    const searchInput = document.getElementById('sheet-search-input');
    const summaryEl = document.getElementById('sheet-summary-counter');
    const btnLvl1 = document.getElementById('btn-sheet-lvl1');
    const btnLvl2 = document.getElementById('btn-sheet-lvl2');
    const btnLvl3 = document.getElementById('btn-sheet-lvl3');

    if (summaryEl) {
      summaryEl.textContent = `${centrosCusto.length} ${centrosCusto.length === 1 ? 'Centro' : 'Centros'} · ${grupos.length} ${grupos.length === 1 ? 'Grupo' : 'Grupos'} · ${categorias.length} ${categorias.length === 1 ? 'Categoria' : 'Categorias'}`;
    }

    const defaultCc = centrosCusto.find((c) => c.is_padrao) || centrosCusto[0] || null;
    const ccIds = new Set(centrosCusto.map((c) => String(c.id_cc || c.id)));
    const groupIds = new Set(grupos.map((g) => String(g.id_grupo)));

    // Agrupa grupos por Centro de Custo (grupos sem id_cc caem no CC padrão)
    const groupsByCc = new Map();
    centrosCusto.forEach((c) => groupsByCc.set(String(c.id_cc || c.id), []));
    grupos.forEach((g) => {
      const targetCcId = (g.id_cc && ccIds.has(String(g.id_cc)))
        ? String(g.id_cc)
        : (defaultCc ? String(defaultCc.id_cc || defaultCc.id) : '__orphan_cc__');
      if (!groupsByCc.has(targetCcId)) groupsByCc.set(targetCcId, []);
      groupsByCc.get(targetCcId).push(g);
    });

    // Agrupa categorias por Grupo
    const catsByGroup = new Map();
    grupos.forEach((g) => catsByGroup.set(String(g.id_grupo), []));
    const orphanCats = [];
    categorias.forEach((cat) => {
      if (cat.id_grupo && groupIds.has(String(cat.id_grupo))) {
        catsByGroup.get(String(cat.id_grupo)).push(cat);
      } else {
        orphanCats.push(cat);
      }
    });

    const renderSheet = () => {
      const term = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const filtering = term.length > 0;
      tbody.replaceChildren();

      const fragment = document.createDocumentFragment();
      let renderedRows = 0;

      for (const cc of centrosCusto) {
        const ccId = String(cc.id_cc || cc.id);
        const ccName = cc.centro_custo || cc.nome || 'Centro de Custo';
        const ccGroups = groupsByCc.get(ccId) || [];
        const ccMatch = filtering && ccName.toLowerCase().includes(term);

        const visibleGroups = [];
        let totalCcCats = 0;

        for (const g of ccGroups) {
          const gId = String(g.id_grupo);
          const gName = g.grupo || g.nome || 'Grupo';
          const gCats = catsByGroup.get(gId) || [];
          totalCcCats += gCats.length;

          if (!filtering) {
            visibleGroups.push({ group: g, cats: gCats });
          } else {
            const gMatch = gName.toLowerCase().includes(term);
            const matchingCats = gCats.filter((c) => String(c.nome_categoria || '').toLowerCase().includes(term));
            if (ccMatch || gMatch || matchingCats.length > 0) {
              visibleGroups.push({
                group: g,
                cats: (ccMatch || gMatch) ? gCats : matchingCats
              });
            }
          }
        }

        if (filtering && !ccMatch && visibleGroups.length === 0) continue;

        const isCcExpanded = filtering || hierarchySheetState.expandedCcs.has(ccId);

        // LINHA NÍVEL 1: CENTRO DE CUSTO
        const trCc = document.createElement('tr');
        trCc.className = 'sheet-row-cc';

        const tdCcTree = document.createElement('td');
        const divCcTree = document.createElement('div');
        divCcTree.className = 'sheet-cell-tree';

        const btnToggleCc = document.createElement('button');
        btnToggleCc.type = 'button';
        btnToggleCc.className = 'sheet-toggle-btn';
        btnToggleCc.textContent = isCcExpanded ? '▼' : '▶';
        btnToggleCc.title = isCcExpanded ? 'Recolher Centro de Custo' : 'Expandir Centro de Custo';
        btnToggleCc.setAttribute('aria-expanded', String(isCcExpanded));
        btnToggleCc.addEventListener('click', () => {
          if (hierarchySheetState.expandedCcs.has(ccId)) {
            hierarchySheetState.expandedCcs.delete(ccId);
          } else {
            hierarchySheetState.expandedCcs.add(ccId);
          }
          renderSheet();
        });

        const spanCcName = document.createElement('span');
        spanCcName.textContent = `📁 ${ccName}`;
        spanCcName.style.cursor = 'pointer';
        spanCcName.addEventListener('click', () => btnToggleCc.click());

        divCcTree.append(btnToggleCc, spanCcName);

        if (cc.is_padrao) {
          const badge = document.createElement('span');
          badge.textContent = 'Padrão';
          badge.className = 'sheet-level-pill sheet-level-cc';
          divCcTree.appendChild(badge);
        }
        tdCcTree.appendChild(divCcTree);

        const tdCcLevel = document.createElement('td');
        const pillCc = document.createElement('span');
        pillCc.className = 'sheet-level-pill sheet-level-cc';
        pillCc.textContent = 'Centro de Custo';
        tdCcLevel.appendChild(pillCc);

        const tdCcSummary = document.createElement('td');
        tdCcSummary.className = 'text-muted';
        tdCcSummary.style.fontSize = '0.84rem';
        tdCcSummary.textContent = `${ccGroups.length} ${ccGroups.length === 1 ? 'grupo' : 'grupos'} · ${totalCcCats} ${totalCcCats === 1 ? 'cat.' : 'cats.'}`;

        const tdCcActions = document.createElement('td');
        const divCcActions = document.createElement('div');
        divCcActions.className = 'sheet-actions';

        const btnAddGroup = document.createElement('button');
        btnAddGroup.type = 'button';
        btnAddGroup.className = 'btn btn-outline sheet-btn-inline';
        btnAddGroup.dataset.action = 'novo-grupo';
        btnAddGroup.dataset.ccId = ccId;
        btnAddGroup.title = `Adicionar Grupo em ${ccName}`;
        btnAddGroup.textContent = '+ Grupo';

        const btnEditCc = document.createElement('button');
        btnEditCc.type = 'button';
        btnEditCc.className = 'btn btn-outline sheet-btn-inline';
        btnEditCc.dataset.action = 'editar-simples';
        btnEditCc.dataset.tipo = 'Centros de Custo';
        btnEditCc.dataset.id = ccId;
        btnEditCc.title = `Editar Centro de Custo ${ccName}`;
        btnEditCc.textContent = '✏️';

        divCcActions.append(btnAddGroup, btnEditCc);
        tdCcActions.appendChild(divCcActions);

        trCc.append(tdCcTree, tdCcLevel, tdCcSummary, tdCcActions);
        fragment.appendChild(trCc);
        renderedRows++;

        if (!isCcExpanded) continue;

        // LINHAS NÍVEL 2: GRUPOS DO CENTRO DE CUSTO
        visibleGroups.forEach(({ group: g, cats: gCats }, gIdx) => {
          const gId = String(g.id_grupo);
          const gName = g.grupo || g.nome || 'Grupo';
          const isGroupExpanded = filtering || hierarchySheetState.expandedGroups.has(gId);
          const isLastGroup = gIdx === visibleGroups.length - 1;

          const trG = document.createElement('tr');
          trG.className = 'sheet-row-grupo';

          const tdGTree = document.createElement('td');
          const divGTree = document.createElement('div');
          divGTree.className = 'sheet-cell-tree sheet-indent-grupo';

          const guideG = document.createElement('span');
          guideG.className = 'sheet-tree-guide';
          guideG.textContent = isLastGroup ? '└─' : '├─';

          const btnToggleG = document.createElement('button');
          btnToggleG.type = 'button';
          btnToggleG.className = 'sheet-toggle-btn';
          btnToggleG.textContent = isGroupExpanded ? '▼' : '▶';
          btnToggleG.title = isGroupExpanded ? 'Recolher Categorias deste Grupo' : 'Expandir Categorias deste Grupo';
          btnToggleG.setAttribute('aria-expanded', String(isGroupExpanded));
          btnToggleG.addEventListener('click', () => {
            if (hierarchySheetState.expandedGroups.has(gId)) {
              hierarchySheetState.expandedGroups.delete(gId);
            } else {
              hierarchySheetState.expandedGroups.add(gId);
            }
            renderSheet();
          });

          const spanGName = document.createElement('span');
          spanGName.textContent = `📂 ${gName}`;
          spanGName.style.cursor = 'pointer';
          spanGName.addEventListener('click', () => btnToggleG.click());

          divGTree.append(guideG, btnToggleG, spanGName);
          tdGTree.appendChild(divGTree);

          const tdGLevel = document.createElement('td');
          const pillG = document.createElement('span');
          pillG.className = 'sheet-level-pill sheet-level-grupo';
          pillG.textContent = 'Grupo';
          tdGLevel.appendChild(pillG);

          const tdGSummary = document.createElement('td');
          tdGSummary.className = 'text-muted';
          tdGSummary.style.fontSize = '0.84rem';
          const totalInGroup = (catsByGroup.get(gId) || []).length;
          tdGSummary.textContent = `${totalInGroup} ${totalInGroup === 1 ? 'categoria' : 'categorias'}`;

          const tdGActions = document.createElement('td');
          const divGActions = document.createElement('div');
          divGActions.className = 'sheet-actions';

          const btnAddCat = document.createElement('button');
          btnAddCat.type = 'button';
          btnAddCat.className = 'btn btn-outline sheet-btn-inline';
          btnAddCat.dataset.action = 'nova-categoria';
          btnAddCat.dataset.grupoId = gId;
          btnAddCat.title = `Adicionar Categoria em ${gName}`;
          btnAddCat.textContent = '+ Categoria';

          const btnEditG = document.createElement('button');
          btnEditG.type = 'button';
          btnEditG.className = 'btn btn-outline sheet-btn-inline';
          btnEditG.dataset.action = 'editar-grupo';
          btnEditG.dataset.id = gId;
          btnEditG.title = `Editar Grupo ${gName}`;
          btnEditG.textContent = '✏️';

          divGActions.append(btnAddCat, btnEditG);
          tdGActions.appendChild(divGActions);

          trG.append(tdGTree, tdGLevel, tdGSummary, tdGActions);
          fragment.appendChild(trG);
          renderedRows++;

          if (!isGroupExpanded) return;

          // LINHAS NÍVEL 3: CATEGORIAS DO GRUPO
          if (gCats.length === 0) {
            const trEmpty = document.createElement('tr');
            trEmpty.className = 'sheet-row-categoria';
            const tdEmpty = document.createElement('td');
            tdEmpty.colSpan = 4;
            tdEmpty.className = 'text-muted';
            tdEmpty.style.paddingLeft = '3.6rem';
            tdEmpty.style.fontSize = '0.84rem';
            tdEmpty.textContent = 'Nenhuma categoria neste grupo. Clique em "+ Categoria" para adicionar.';
            trEmpty.appendChild(tdEmpty);
            fragment.appendChild(trEmpty);
            renderedRows++;
          } else {
            gCats.forEach((cat, cIdx) => {
              const isLastCat = cIdx === gCats.length - 1;
              const trCat = document.createElement('tr');
              trCat.className = 'sheet-row-categoria';

              const tdCatTree = document.createElement('td');
              const divCatTree = document.createElement('div');
              divCatTree.className = 'sheet-cell-tree sheet-indent-cat';

              const guideCat = document.createElement('span');
              guideCat.className = 'sheet-tree-guide';
              guideCat.textContent = isLastCat ? '└─ •' : '├─ •';

              const spanCatName = document.createElement('span');
              spanCatName.textContent = cat.nome_categoria;

              divCatTree.append(guideCat, spanCatName);
              tdCatTree.appendChild(divCatTree);

              const tdCatLevel = document.createElement('td');
              const pillCat = document.createElement('span');
              pillCat.className = 'sheet-level-pill sheet-level-cat';
              pillCat.textContent = 'Categoria';
              tdCatLevel.appendChild(pillCat);

              const tdCatSummary = document.createElement('td');
              tdCatSummary.className = 'text-muted';
              tdCatSummary.style.fontSize = '0.82rem';
              tdCatSummary.textContent = '—';

              const tdCatActions = document.createElement('td');
              const divCatActions = document.createElement('div');
              divCatActions.className = 'sheet-actions';

              const btnEditCat = document.createElement('button');
              btnEditCat.type = 'button';
              btnEditCat.className = 'btn btn-outline sheet-btn-inline';
              btnEditCat.dataset.action = 'editar-categoria';
              btnEditCat.dataset.id = cat.id_categoria;
              btnEditCat.title = `Editar Categoria ${cat.nome_categoria}`;
              btnEditCat.textContent = '✏️';

              divCatActions.appendChild(btnEditCat);
              tdCatActions.appendChild(divCatActions);

              trCat.append(tdCatTree, tdCatLevel, tdCatSummary, tdCatActions);
              fragment.appendChild(trCat);
              renderedRows++;
            });
          }
        });
      }

      // Exibe eventuais categorias legadas sem id_grupo para nunca ocultar dados
      const visibleOrphans = filtering
        ? orphanCats.filter((c) => String(c.nome_categoria || '').toLowerCase().includes(term))
        : orphanCats;

      if (visibleOrphans.length > 0) {
        visibleOrphans.forEach((cat) => {
          const trOrphan = document.createElement('tr');
          trOrphan.className = 'sheet-row-categoria';
          const tdTree = document.createElement('td');
          tdTree.textContent = `⚠️ ${cat.nome_categoria} (Sem grupo vinculado)`;
          const tdLvl = document.createElement('td');
          tdLvl.textContent = 'Categoria';
          const tdSum = document.createElement('td');
          tdSum.className = 'text-muted';
          tdSum.textContent = 'Reclassificar';
          const tdAct = document.createElement('td');
          const divAct = document.createElement('div');
          divAct.className = 'sheet-actions';
          const btnEdit = document.createElement('button');
          btnEdit.type = 'button';
          btnEdit.className = 'btn btn-outline sheet-btn-inline';
          btnEdit.dataset.action = 'editar-categoria';
          btnEdit.dataset.id = cat.id_categoria;
          btnEdit.textContent = '✏️ Vincular';
          divAct.appendChild(btnEdit);
          tdAct.appendChild(divAct);
          trOrphan.append(tdTree, tdLvl, tdSum, tdAct);
          fragment.appendChild(trOrphan);
          renderedRows++;
        });
      }

      if (renderedRows === 0) {
        const trNone = document.createElement('tr');
        const tdNone = document.createElement('td');
        tdNone.colSpan = 4;
        tdNone.className = 'text-center text-muted';
        tdNone.textContent = 'Nenhum item encontrado para o filtro informado.';
        trNone.appendChild(tdNone);
        fragment.appendChild(trNone);
      }

      tbody.appendChild(fragment);
    };

    if (searchInput) {
      searchInput.value = hierarchySheetState.searchQuery;
      searchInput.addEventListener('input', () => {
        hierarchySheetState.searchQuery = searchInput.value;
        renderSheet();
      });
    }

    if (btnLvl1) {
      btnLvl1.addEventListener('click', () => {
        hierarchySheetState.expandedCcs.clear();
        hierarchySheetState.expandedGroups.clear();
        renderSheet();
      });
    }
    if (btnLvl2) {
      btnLvl2.addEventListener('click', () => {
        centrosCusto.forEach((c) => hierarchySheetState.expandedCcs.add(String(c.id_cc || c.id)));
        hierarchySheetState.expandedGroups.clear();
        renderSheet();
      });
    }
    if (btnLvl3) {
      btnLvl3.addEventListener('click', () => {
        centrosCusto.forEach((c) => hierarchySheetState.expandedCcs.add(String(c.id_cc || c.id)));
        grupos.forEach((g) => hierarchySheetState.expandedGroups.add(String(g.id_grupo)));
        renderSheet();
      });
    }

    renderSheet();
  } catch (error) {
    console.error('Erro ao carregar planilha de Centros, Grupos e Categorias:', error);
    tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Erro ao carregar estrutura orçamentária.</td></tr>';
  }
}

async function initSimplesView(title, columnHeader, fetchFn) {
  document.getElementById('view-title-simples').textContent = title;
  document.getElementById('table-header-simples').textContent = columnHeader;
  
  const descEl = document.getElementById('view-desc-simples');
  if (descEl) descEl.style.display = 'none';
  
  const btnNovo = document.getElementById('btn-novo-simples');
  btnNovo.type = 'button';
  btnNovo.setAttribute('data-action', 'novo-simples');
  btnNovo.setAttribute('data-tipo', title);

  const tbody = document.getElementById('lista-simples');
  if (!tbody) return;
  tbody.innerHTML = '';

  try {
    const items = await fetchFn();
    if (items.length === 0) {
      tbody.innerHTML = '<tr><td colspan="2" class="text-center">Nenhum registro encontrado</td></tr>';
      return;
    }
    
    const fragment = document.createDocumentFragment();
    items.forEach(item => {
      const tr = document.createElement('tr');
      const tdName = document.createElement('td');
      tdName.textContent = item.nome;

      const tdAction = document.createElement('td');
      tdAction.style.textAlign = 'center';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-outline';
      btn.style.cssText = 'padding: 0.25rem 0.5rem; min-height: auto;';
      btn.dataset.action = 'editar-simples';
      btn.dataset.tipo = title;
      btn.dataset.id = item.id;
      btn.title = `Editar ${columnHeader}`;
      btn.textContent = '✏️';
      tdAction.appendChild(btn);

      tr.append(tdName, tdAction);
      fragment.appendChild(tr);
    });
    tbody.appendChild(fragment);
  } catch (e) {
    console.error(e);
  }
}

// --- CONFIGURAÇÕES ---

function initPerfilView() {
  const nomeInput = document.getElementById('perfil-nome');
  const emailInput = document.getElementById('perfil-email');
  
  if (nomeInput && emailInput && appState.user) {
    nomeInput.value = appState.user.name;
    emailInput.value = appState.user.email;
  }
  const passwordForm = document.getElementById('form-change-password');
  if (passwordForm) {
    passwordForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const currentPassword = document.getElementById('current-password').value;
      const newPassword = document.getElementById('replacement-password').value;
      const confirmation = document.getElementById('replacement-password-confirm').value;
      const message = document.getElementById('change-password-message');
      if (newPassword !== confirmation) {
        message.textContent = 'As senhas não coincidem.';
        return;
      }
      const submit = passwordForm.querySelector('button[type="submit"]');
      submit.disabled = true;
      message.textContent = '';
      try {
        const result = await appState.fetchAuth('/auth/password/change', {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword })
        });
        message.textContent = result.message;
        appState.clear();
        window.setTimeout(() => window.location.assign('/login'), 1200);
      } catch (error) {
        message.textContent = error.message;
        submit.disabled = false;
      }
    });
  }
}

function initAssinaturaView() {
  const planName = document.getElementById('plan-name');
  const planModules = document.getElementById('plan-modules');
  const planStatus = document.getElementById('plan-status');
  if (planName && planModules && appState.user && appState.user.subscription) {
    const isPro = appState.user.subscription.plan === 'pro';
    
    const mode = appState.dataMode();
    planName.textContent = isPro
      ? (mode === 'cloud' ? 'PRO (nuvem ativa)' : 'PRO (somente leitura)')
      : 'Gratuito (armazenamento local)';
    planModules.textContent = isPro
      ? (appState.user.subscription.expiresAt
          ? `Módulos disponíveis; validade até ${new Date(appState.user.subscription.expiresAt).toLocaleDateString('pt-BR')}.`
          : 'Módulos disponíveis em modo somente leitura até a assinatura ser regularizada.')
      : 'Módulos disponíveis com dados salvos neste navegador.';
    planStatus.textContent = appState.user.subscription.status || 'free';
  }
}
