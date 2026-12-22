// main.js - Core da aplicação

function financeLoginUrl() {
  const destination = new URLSearchParams({ next: '/financas' });
  const organizationId = new URLSearchParams(window.location.search)
    .get('masterOrganizationId');
  if (organizationId &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(organizationId)) {
    destination.set('next', `/financas?masterOrganizationId=${organizationId}`);
  }
  return `/login?${destination.toString()}`;
}

document.addEventListener('DOMContentLoaded', async () => {
  if (!appState.isDemoMode) {
    // 1. Verificar se está logado
    const session = getActiveSession();
    if (!session) {
      window.location.replace(financeLoginUrl());
      return;
    }

    try {
      const active = await appState.refreshSession();
      if (!active || !appState.user) {
        window.location.replace(financeLoginUrl());
        return;
      }
    } catch (error) {
      console.error('Não foi possível atualizar o plano da conta:', error);
      if (!appState.user) {
        window.location.replace(financeLoginUrl());
        return;
      }
      if (appState.dataMode() === 'cloud') {
        appState.user.subscription.active = false;
      }
    }
  }

  // 2. Preencher dados do usuário
  document.getElementById('user-name').textContent = appState.user.name || appState.user.email;
  const demoNotice = document.getElementById('demo-notice');
  if (appState.isDemoMode && demoNotice) {
    demoNotice.hidden = false;
    demoNotice.textContent =
      'Modo demonstração: os dados deste módulo são fictícios e ficam somente neste navegador. Nenhuma operação é enviada ao servidor.';
  }
  const masterNotice = document.getElementById('master-access-notice');
  if (appState.user.accessRole === 'master') {
    masterNotice.hidden = false;
    masterNotice.textContent =
      `Acesso master à organização ${appState.user.organizationName || appState.user.organizationId}. `;
    const switchOrganization = document.createElement('a');
    switchOrganization.href = '/admin';
    switchOrganization.textContent = 'Selecionar outra organização';
    masterNotice.appendChild(switchOrganization);
  }
  const notice = document.getElementById('subscription-notice');
  if (appState.dataMode() === 'readonly' && appState.user.subscription.plan === 'pro') {
    notice.hidden = false;
    notice.textContent = 'Sua assinatura não está vigente. Os dados salvos na nuvem permanecem disponíveis somente para leitura.';
  }

  // 3. Renderização Condicional da Navegação (Fase 3)
  renderNavigation();

  // 4. Inicializar Router
  router.init();

  // 5. Delegação de Eventos Central (Fase 2)
  setupEventDelegation();
  
  // 6. Mobile Menu Toggle e Fechamento
  const sidebar = document.querySelector('.sidebar');
  document.getElementById('btn-menu-toggle').addEventListener('click', (e) => {
    e.stopPropagation(); // Evita que o clique se propague e feche imediatamente
    sidebar.classList.toggle('open');
  });

  // Fechar ao clicar fora (focar no conteúdo principal)
  document.querySelector('.main-content').addEventListener('click', () => {
    if (sidebar.classList.contains('open')) {
      sidebar.classList.remove('open');
    }
  });

  // Fechar ao clicar no cabeçalho "FinanceApp"
  document.getElementById('btn-logo-home').addEventListener('click', () => {
    // Redireciona para o Dashboard ao clicar no logo
    window.location.hash = '#/';
    
    if (sidebar.classList.contains('open')) {
      sidebar.classList.remove('open');
    }
  });

  // Fechar a sidebar automaticamente sempre que trocar de rota/tela
  document.addEventListener('routeChanged', () => {
    if (sidebar.classList.contains('open')) {
      sidebar.classList.remove('open');
    }
  });

  // 7. Logout
  document.getElementById('btn-logout').addEventListener('click', () => {
    appState.clear();
    window.location.href = '/';
  });

  // Theme Toggle
  setupThemeToggle();

  // Modal Fechar Global (sempre remove .modal-wide ao fechar)
  const modalBackdrop = document.getElementById('modal-backdrop');
  const closeGlobalModal = () => {
    modalBackdrop.style.display = 'none';
    modalBackdrop.querySelector('.modal-card')?.classList.remove('modal-wide');
  };
  document.getElementById('btn-close-modal')?.addEventListener('click', closeGlobalModal);
  modalBackdrop?.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeGlobalModal();
  });

  // 8. Service Worker (Fase 5)
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then(registration => {
        console.log('SW registrado com sucesso: ', registration.scope);
      }).catch(err => {
        console.log('Falha ao registrar SW: ', err);
      });
    });
  }
});

function renderNavigation() {
  const nav = document.getElementById('main-nav');
  
  const lock = (module) => !appState.hasModuleAccess(module) ? '<span class="lock-icon">🔒</span>' : '';

  const navHtml = `
    <a href="#/" class="nav-item" data-link>📊 Dashboard</a>
    <a href="#/transacoes" class="nav-item" data-link>💸 Transações ${lock('budget')}</a>
    <a href="#/faturas" class="nav-item" data-link>💳 Faturas (Cartões) ${lock('premium')}</a>
    <a href="#/assinaturas" class="nav-item" data-link>🔁 Assinaturas ${lock('premium')}</a>
    <a href="#/investimentos" class="nav-item" data-link>📈 Investimentos ${lock('investments')}</a>
    <a href="#/metas" class="nav-item" data-link>🎯 Orçamentos / Metas ${lock('premium')}</a>
    
    <div class="nav-accordion">
      <button class="nav-accordion-btn">📂 Cadastros <span class="arrow">▼</span></button>
      <div class="nav-submenu">
        <a href="#/cadastros/categorias" class="nav-item nav-sub-item" data-link>Centros, Grupos e Categorias</a>
        <a href="#/cadastros/contas" class="nav-item nav-sub-item" data-link>Contas e Cartões</a>
        <a href="#/config/bancos" class="nav-item nav-sub-item" data-link>Base de Bancos (SWIFT)</a>
        <a href="#/cadastros/formas-pgto" class="nav-item nav-sub-item" data-link>Formas de Pagamento</a>
        <a href="#/cadastros/tipos-invest" class="nav-item nav-sub-item" data-link>Tipos de Investimento</a>
      </div>
    </div>

    <div class="nav-accordion">
      <button class="nav-accordion-btn">📑 Relatórios ${lock('premium')} <span class="arrow">▼</span></button>
      <div class="nav-submenu">
        <a href="#/relatorios/fluxo" class="nav-item nav-sub-item" data-link>Fluxo de Caixa</a>
        <a href="#/relatorios/despesas" class="nav-item nav-sub-item" data-link>Análise de Despesas</a>
        <a href="#/relatorios/patrimonio" class="nav-item nav-sub-item" data-link>Evolução Patrimonial</a>
        <a href="#/relatorios/performance" class="nav-item nav-sub-item" data-link>Performance de Investimentos</a>
      </div>
    </div>

    <br><hr style="border:0; border-top: 1px solid rgba(255,255,255,0.05); margin: 1rem 0;">

    <div class="nav-accordion">
      <button class="nav-accordion-btn">🧮 Ferramentas <span class="arrow">▼</span></button>
      <div class="nav-submenu">
        <a href="#/tools/juros" class="nav-item nav-sub-item" data-link>Simuladores (Juros)</a>
        <a href="#/tools/independencia" class="nav-item nav-sub-item" data-link>Independência Financeira</a>
        <a href="#/tools/amortizacao" class="nav-item nav-sub-item" data-link>Calc. de Amortização</a>
      </div>
    </div>

    <div class="nav-accordion">
      <button class="nav-accordion-btn">🏛️ Imposto de Renda ${lock('premium')} <span class="arrow">▼</span></button>
      <div class="nav-submenu">
        <a href="#/irpf/resumo" class="nav-item nav-sub-item" data-link>Resumo para Declaração</a>
        <a href="#/irpf/apuracao" class="nav-item nav-sub-item" data-link>Apuração de Ações</a>
      </div>
    </div>
  `;
  
  nav.innerHTML = navHtml;
  setupAccordions();
}

function setupAccordions() {
  // Accordions do menu principal e do footer
  const accordions = document.querySelectorAll('.nav-accordion-btn');
  accordions.forEach(acc => {
    // Evitar multi-bind
    const newBtn = acc.cloneNode(true);
    acc.parentNode.replaceChild(newBtn, acc);
    
    newBtn.addEventListener('click', function() {
      this.classList.toggle('active');
      const submenu = this.nextElementSibling;
      if (submenu.style.maxHeight) {
        submenu.style.maxHeight = null;
      } else {
        submenu.style.maxHeight = submenu.scrollHeight + "px";
      }
    });
  });
}

function setupEventDelegation() {
  const appContainer = document.getElementById('app');
  
  appContainer.addEventListener('click', (e) => {
    if (appState.dataMode() === 'readonly' &&
      e.target.closest('[data-action^="nova-"], [data-action^="novo-"], [data-action^="edit-"], [data-action^="editar-"], [data-action="pagar-transacao"]')) {
      e.preventDefault();
      alert('Sua assinatura não está vigente. Os dados na nuvem estão disponíveis somente para leitura.');
      return;
    }

    // Exemplo: Botão Nova Transação e Editar
    if (e.target.matches('[data-action="nova-transacao"]')) {
      abrirModalNovaTransacao();
    }
    if (e.target.matches('[data-action="edit-transacao"]')) {
      abrirModalNovaTransacao(e.target.getAttribute('data-id'));
    }
    
    // Botão Tornar Pago (Transações)
    if (e.target.matches('[data-action="pagar-transacao"]')) {
      abrirModalPagarTransacao(e.target.getAttribute('data-id'), e.target.getAttribute('data-valor'));
    }

    // Botões de Fatura e Extrato
    if (e.target.closest('[data-action="importar-fatura"]')) {
      abrirModalImportarFatura();
    }
    if (e.target.closest('[data-action="conectar-open-finance"]')) {
      abrirModalOpenFinance();
    }
    
    // Botão Ver Itens / Estornar Fatura Importada
    const btnVerFatura = e.target.closest('[data-action="ver-itens-fatura"]');
    if (btnVerFatura) {
      abrirDetalhesFatura(btnVerFatura.getAttribute('data-id'));
    }
    const btnEstornarFatura = e.target.closest('[data-action="estornar-fatura"]');
    if (btnEstornarFatura) {
      estornarFaturaImportada(btnEstornarFatura.getAttribute('data-id'));
    }

    // Botão Nova Assinatura
    if (e.target.matches('[data-action="nova-assinatura"]')) {
      abrirModalAssinatura();
    }
    // Botão Editar Assinatura
    if (e.target.matches('[data-action="editar-assinatura"]')) {
      abrirModalAssinatura(e.target.getAttribute('data-id'));
    }

    // Botão Novo Investimento
    if (e.target.matches('[data-action="novo-investimento"]')) {
      abrirModalInvestimento();
    }
    // Botão Editar Investimento
    if (e.target.matches('[data-action="editar-investimento"]')) {
      abrirModalInvestimento(e.target.getAttribute('data-id'));
    }

    // Botões de Metas (Nova / Editar / Aporte / Excluir)
    if (e.target.closest('[data-action="nova-meta"]')) {
      abrirModalNovaMeta();
    }
    const btnEditMeta = e.target.closest('[data-action="editar-meta"]');
    if (btnEditMeta) {
      abrirModalNovaMeta(btnEditMeta.getAttribute('data-id'));
    }
    const btnAporteMeta = e.target.closest('[data-action="aportar-meta"]');
    if (btnAporteMeta) {
      abrirModalAporteMeta(btnAporteMeta.getAttribute('data-id'));
    }
    const btnDelMeta = e.target.closest('[data-action="excluir-meta"]');
    if (btnDelMeta) {
      excluirMetaConfirmada(btnDelMeta.getAttribute('data-id'));
    }

    // Botão Nova Categoria / Editar Categoria (Módulo Cadastros)
    const btnNovaCat = e.target.closest('[data-action="nova-categoria"]');
    if (btnNovaCat) {
      abrirModalNovaCategoria(null, btnNovaCat.getAttribute('data-grupo-id'));
    }
    const btnEditCat = e.target.closest('[data-action="editar-categoria"]');
    if (btnEditCat) {
      abrirModalNovaCategoria(btnEditCat.getAttribute('data-id'));
    }
    
    // Botão Nova Conta / Editar Conta / Cartão / Banco (Módulo Cadastros)
    const btnNovaConta = e.target.closest('[data-action="nova-conta"]');
    if (btnNovaConta) {
      abrirModalNovaConta();
    }
    const btnEditConta = e.target.closest('[data-action="editar-conta"]');
    if (btnEditConta) {
      abrirModalNovaConta(btnEditConta.getAttribute('data-id'));
    }
    const btnNovoCartao = e.target.closest('[data-action="novo-cartao"]');
    if (btnNovoCartao) {
      abrirModalCartao(null, btnNovoCartao.getAttribute('data-conta-id'));
    }
    const btnEditCartao = e.target.closest('[data-action="editar-cartao"]');
    if (btnEditCartao) {
      abrirModalCartao(btnEditCartao.getAttribute('data-id'));
    }
    const btnNovoBanco = e.target.closest('[data-action="novo-banco"]');
    if (btnNovoBanco) {
      abrirModalBanco();
    }
    const btnEditBanco = e.target.closest('[data-action="editar-banco"]');
    if (btnEditBanco) {
      abrirModalBanco(btnEditBanco.getAttribute('data-compe'));
    }

    // Botões Novos / Editar (Entidades Simples + Grupos)
    const btnNovoGrupo = e.target.closest('[data-action="novo-grupo"]');
    if (btnNovoGrupo) {
      abrirModalNovoGrupo(null, btnNovoGrupo.getAttribute('data-cc-id'));
    }
    const btnEditGrupo = e.target.closest('[data-action="editar-grupo"]');
    if (btnEditGrupo) {
      abrirModalNovoGrupo(btnEditGrupo.getAttribute('data-id'));
    }
    const btnNovoSimples = e.target.closest('[data-action="novo-simples"]');
    if (btnNovoSimples) {
      const tipo = btnNovoSimples.getAttribute('data-tipo');
      abrirModalSimples('Novo(a) ' + tipo, tipo);
    }
    const btnEditSimples = e.target.closest('[data-action="editar-simples"]');
    if (btnEditSimples) {
      const tipo = btnEditSimples.getAttribute('data-tipo');
      abrirModalSimples('Editar ' + tipo, tipo, btnEditSimples.getAttribute('data-id'));
    }

    // Botão de Upgrade
  });
}

async function abrirModalNovaTransacao(id = null) {
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalBody = document.getElementById('modal-body-content');
  const tplForm = document.getElementById('tpl-form-transacao');
  
  document.getElementById('modal-title').textContent = id ? 'Editar Transação' : 'Nova Transação';
  modalBody.innerHTML = '';
  modalBody.appendChild(tplForm.content.cloneNode(true));

  const [contas, cartoes, gruposTx, categoriasTx] = await Promise.all([
    appState.fetchContas().catch(() => []),
    appState.fetchCartoes().catch(() => []),
    appState.fetchGrupos().catch(() => []),
    appState.fetchCategorias().catch(() => [])
  ]);

  const selectCategoria = document.getElementById('t-categoria');
  if (selectCategoria) {
    const grpNames = new Map(gruposTx.map((g) => [String(g.id_grupo), g.grupo]));
    const byGroup = new Map();
    categoriasTx.forEach((c) => {
      const gName = (c.id_grupo && grpNames.get(String(c.id_grupo))) || c.grupo || 'Outras';
      if (!byGroup.has(gName)) byGroup.set(gName, []);
      byGroup.get(gName).push(c);
    });
    for (const [gName, list] of byGroup.entries()) {
      const og = document.createElement('optgroup');
      og.label = gName;
      list.forEach((c) => {
        const o = document.createElement('option');
        o.value = c.id_categoria;
        o.textContent = c.nome_categoria;
        og.appendChild(o);
      });
      selectCategoria.appendChild(og);
    }
  }

  const selectOrigem = document.getElementById('t-origem-pagamento');
  const wrapMod = document.getElementById('wrap-t-modalidade-cartao');
  const selectMod = document.getElementById('t-modalidade-cartao');
  const hintMod = document.getElementById('hint-t-modalidade-cartao');
  const selectStatus = document.getElementById('t-status');
  const cardsMap = new Map(cartoes.map((k) => [String(k.id_cartao), k]));

  if (selectOrigem) {
    if (contas.length > 0) {
      const ogContas = document.createElement('optgroup');
      ogContas.label = 'Contas e Dinheiro Físico (Movimenta Saldo da Conta)';
      contas.forEach((c) => {
        const opt = document.createElement('option');
        opt.value = `conta:${c.id_conta}`;
        const isCash = c.tipo_conta === 'dinheiro';
        opt.textContent = `${isCash ? '💵' : '🏦'} ${c.conta}${c.is_padrao ? ' (Padrão)' : ''}`;
        ogContas.appendChild(opt);
      });
      selectOrigem.appendChild(ogContas);
      const defaultAcc = contas.find((c) => c.is_padrao) || contas[0];
      if (!id && defaultAcc) selectOrigem.value = `conta:${defaultAcc.id_conta}`;
    }

    if (cartoes.length > 0) {
      const ogCartoes = document.createElement('optgroup');
      ogCartoes.label = 'Cartões Vinculados (Débito ou Crédito)';
      cartoes.forEach((k) => {
        const opt = document.createElement('option');
        opt.value = `cartao:${k.id_cartao}`;
        const suffix = k.ultimos_digitos ? ` •••• ${k.ultimos_digitos}` : '';
        opt.textContent = `💳 ${k.nome_cartao}${suffix} (${k.nome_conta || 'Conta'})`;
        ogCartoes.appendChild(opt);
      });
      selectOrigem.appendChild(ogCartoes);
    }

    const syncCardModalityUI = (isUserChange = false) => {
      const val = selectOrigem.value || '';
      if (!val.startsWith('cartao:')) {
        if (wrapMod) wrapMod.style.display = 'none';
        return;
      }
      const card = cardsMap.get(val.slice(7));
      if (!card || !wrapMod || !selectMod) return;
      wrapMod.style.display = 'block';

      const optDeb = selectMod.querySelector('option[value="debito"]');
      const optCred = selectMod.querySelector('option[value="credito"]');
      if (card.modalidade === 'debito') {
        if (optDeb) optDeb.disabled = false;
        if (optCred) optCred.disabled = true;
        selectMod.value = 'debito';
      } else if (card.modalidade === 'credito') {
        if (optDeb) optDeb.disabled = true;
        if (optCred) optCred.disabled = false;
        selectMod.value = 'credito';
      } else {
        if (optDeb) optDeb.disabled = false;
        if (optCred) optCred.disabled = false;
      }

      if (isUserChange && selectStatus) {
        selectStatus.value = selectMod.value === 'credito' ? 'pendente' : 'pago';
      }
      if (hintMod) {
        hintMod.textContent = selectMod.value === 'credito'
          ? `Será acumulado na Fatura de Crédito do cartão "${card.nome_cartao}" sem descontar agora do saldo de "${card.nome_conta}".`
          : `Será descontado diretamente do saldo da conta "${card.nome_conta}" ao estar Pago/Liquidado.`;
      }
    };

    selectOrigem.addEventListener('change', () => syncCardModalityUI(true));
    selectMod?.addEventListener('change', () => syncCardModalityUI(true));

    if (id && appState.budget.transactions) {
      const t = appState.budget.transactions.find(x => x.id_transacao === id);
      if (t) {
        document.getElementById('t-tipo').value = t.tipo;
        document.getElementById('t-status').value = t.transacao_status || 'pago';
        document.getElementById('t-descricao').value = t.descricao;
        document.getElementById('t-valor').value = parseFloat(t.valor_total).toFixed(2);
        if (selectCategoria && t.id_categoria) selectCategoria.value = t.id_categoria;
        if (t.id_cartao) {
          selectOrigem.value = `cartao:${t.id_cartao}`;
          if (t.modalidade_cartao && selectMod) selectMod.value = t.modalidade_cartao;
        } else if (t.id_conta) {
          selectOrigem.value = `conta:${t.id_conta}`;
        }
        const dataVenc = t.data_vencimento || t.data_evento;
        if (dataVenc) document.getElementById('t-data-venc').value = dataVenc.substring(0, 10);
        if (t.data_pagamento) document.getElementById('t-data-pag').value = t.data_pagamento.substring(0, 10);
        if (t.observacao) document.getElementById('t-obs').value = t.observacao;
      }
    }
    syncCardModalityUI(false);
  }
  
  // Atrela o submit ao formulário recém injetado
  const form = document.getElementById('form-transacao');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button');
    btn.disabled = true;
    btn.textContent = 'Salvando...';

    const origemVal = selectOrigem ? selectOrigem.value : '';
    let idConta = null;
    let idCartao = null;
    let modalidadeCartao = null;
    if (origemVal.startsWith('conta:')) {
      idConta = origemVal.slice(6);
    } else if (origemVal.startsWith('cartao:')) {
      idCartao = origemVal.slice(7);
      const card = cardsMap.get(idCartao);
      idConta = card?.id_conta || null;
      modalidadeCartao = selectMod ? selectMod.value : 'credito';
    }

    const transacao = {
      tipo: document.getElementById('t-tipo').value,
      transacao_status: document.getElementById('t-status').value,
      descricao: document.getElementById('t-descricao').value,
      valor_total: parseFloat(document.getElementById('t-valor').value),
      data_vencimento: document.getElementById('t-data-venc').value,
      data_pagamento: document.getElementById('t-data-pag').value || null,
      competencia: document.getElementById('t-data-venc').value.substring(0, 7),
      id_categoria: selectCategoria ? (selectCategoria.value || null) : null,
      id_conta: idConta,
      id_cartao: idCartao,
      modalidade_cartao: modalidadeCartao,
      parcela_atual: 1,
      total_parcelas: 1,
      observacao: document.getElementById('t-obs').value
    };

    if (CONFIG.USE_MOCKS) {
      alert('Modo Mock: Transação não salva.');
      modalBackdrop.style.display = 'none';
      return;
    }

    try {
      const endpoint = id ? `/budget/transactions/${encodeURIComponent(id)}` : '/budget/transactions';
      await appState.fetchAuth(endpoint, {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(transacao)
      });
      modalBackdrop.style.display = 'none';
      
      // Forçar recarregamento do módulo Orçamento
      const event = new CustomEvent('routeChanged', { detail: { path: '/transacoes', route: { module: 'budget' } } });
      document.dispatchEvent(event);
      
    } catch (err) {
      alert('Erro ao salvar: ' + err.message);
      btn.disabled = false;
      btn.textContent = 'Salvar Transação';
    }
  });

  modalBackdrop.style.display = 'flex';
}

function abrirModalPagarTransacao(id, valor) {
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalBody = document.getElementById('modal-body-content');
  const tplForm = document.getElementById('tpl-form-pagar-transacao');
  if (!tplForm) return;

  document.getElementById('modal-title').textContent = 'Confirmar Pagamento';
  modalBody.innerHTML = '';
  modalBody.appendChild(tplForm.content.cloneNode(true));

  document.getElementById('p-id').value = id || '';
  document.getElementById('p-valor').value = Number(valor || 0).toFixed(2);
  document.getElementById('p-data').value = new Date().toISOString().slice(0, 10);

  const form = document.getElementById('form-pagar');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button');
    btn.disabled = true;
    try {
      if (!CONFIG.USE_MOCKS) {
        await appState.fetchAuth(`/budget/transactions/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify({
            valor_total: parseFloat(document.getElementById('p-valor').value),
            data_pagamento: document.getElementById('p-data').value,
            transacao_status: 'pago'
          })
        });
      }
      modalBackdrop.style.display = 'none';
      document.dispatchEvent(new CustomEvent('routeChanged', { detail: { path: '/transacoes', route: { module: 'budget' } } }));
    } catch (err) {
      alert('Erro ao confirmar pagamento: ' + err.message);
      btn.disabled = false;
    }
  });

  modalBackdrop.style.display = 'flex';
}
async function fileToOptimizedBase64(file) {
  const isResizableImage = /^image\/(jpeg|png|webp)$/i.test(file.type) && file.size > 450 * 1024;
  if (isResizableImage) {
    try {
      const bitmapUrl = URL.createObjectURL(file);
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = bitmapUrl;
      });
      URL.revokeObjectURL(bitmapUrl);
      const maxDim = 1800;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
      return {
        mimeType: 'image/jpeg',
        base64Data: dataUrl.split(',')[1]
      };
    } catch (compressErr) {
      console.warn('Compressão client-side ignorada, enviando arquivo original:', compressErr);
    }
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo selecionado.'));
    reader.readAsDataURL(file);
  });
  const commaIdx = dataUrl.indexOf(',');
  return {
    mimeType: file.type || 'application/octet-stream',
    base64Data: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl
  };
}

async function abrirModalImportarFatura() {
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalBody = document.getElementById('modal-body-content');
  const tplForm = document.getElementById('tpl-form-import');
  modalBackdrop.querySelector('.modal-card')?.classList.remove('modal-wide');
  
  document.getElementById('modal-title').textContent = 'Importar Documento (OCR / OFX / CSV)';
  modalBody.innerHTML = '';
  modalBody.appendChild(tplForm.content.cloneNode(true));
  
  const form = document.getElementById('form-import');
  const uploadZone = document.getElementById('upload-zone');
  const fileInput = document.getElementById('f-arquivo');
  const uploadText = document.getElementById('upload-text');
  const errorEl = document.getElementById('ocr-upload-error');
  let selectedFile = null;

  const updateSelectedFile = (file) => {
    if (!file) return;
    selectedFile = file;
    uploadText.textContent = `Arquivo selecionado: ${file.name} (${(file.size / 1024).toFixed(0)} KB)`;
    uploadZone.style.borderColor = 'var(--primary-color)';
    if (errorEl) errorEl.style.display = 'none';
  };
  
  uploadZone.addEventListener('click', () => fileInput.click());
  uploadZone.addEventListener('dragover', (ev) => {
    ev.preventDefault();
    uploadZone.style.borderColor = 'var(--primary-color)';
  });
  uploadZone.addEventListener('drop', (ev) => {
    ev.preventDefault();
    if (ev.dataTransfer?.files?.length) {
      updateSelectedFile(ev.dataTransfer.files[0]);
    }
  });
  fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) updateSelectedFile(fileInput.files[0]);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      alert('Por favor, selecione um PDF, imagem, OFX ou CSV.');
      return;
    }
    if (selectedFile.size > 8 * 1024 * 1024) {
      alert('O arquivo excede o limite de 8 MB.');
      return;
    }

    const tipoDoc = document.getElementById('f-tipo-doc').value;
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Lendo e classificando lançamentos... ⏳';
    if (errorEl) errorEl.style.display = 'none';

    try {
      const { mimeType, base64Data } = await fileToOptimizedBase64(selectedFile);
      const extraction = await appState.fetchAuth('/budget/ocr/extract', {
        method: 'POST',
        body: JSON.stringify({
          tipo_documento: tipoDoc,
          nome_arquivo: selectedFile.name,
          mime_type: mimeType,
          base64_data: base64Data
        })
      });
      await abrirTelaRevisao(extraction, `Revisão: ${extraction.emissor || selectedFile.name}`);
    } catch (err) {
      if (errorEl) {
        errorEl.textContent = err.message;
        errorEl.style.display = 'block';
      } else {
        alert('Erro na leitura: ' + err.message);
      }
      btn.disabled = false;
      btn.textContent = 'Extrair Lançamentos para Revisão';
    }
  });

  modalBackdrop.style.display = 'flex';
}

function abrirModalOpenFinance() {
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalBody = document.getElementById('modal-body-content');
  const tplOF = document.getElementById('tpl-open-finance');
  if (!tplOF) return;
  modalBackdrop.querySelector('.modal-card')?.classList.remove('modal-wide');
  document.getElementById('modal-title').textContent = 'Open Finance';
  modalBody.innerHTML = '';
  modalBody.appendChild(tplOF.content.cloneNode(true));
  modalBackdrop.style.display = 'flex';
}

async function abrirTelaRevisao(extraction, titulo, { readOnly = false } = {}) {
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalCard = modalBackdrop.querySelector('.modal-card');
  const modalBody = document.getElementById('modal-body-content');
  const tplRevisao = document.getElementById('tpl-revisao-fatura');
  modalCard?.classList.add('modal-wide');
  
  document.getElementById('modal-title').textContent = titulo;
  modalBody.innerHTML = '';
  modalBody.appendChild(tplRevisao.content.cloneNode(true));

  const [grupos, categorias, contas, cartoes] = await Promise.all([
    appState.fetchGrupos().catch(() => []),
    appState.fetchCategorias().catch(() => []),
    appState.fetchContas().catch(() => []),
    appState.fetchCartoes().catch(() => [])
  ]);

  const inputEmissor = document.getElementById('ocr-doc-emissor');
  const inputVenc = document.getElementById('ocr-doc-vencimento');
  const selectOrigem = document.getElementById('ocr-doc-origem');
  const wrapMod = document.getElementById('wrap-ocr-doc-mod');
  const selectMod = document.getElementById('ocr-doc-modalidade');
  const selectStatus = document.getElementById('ocr-doc-status');
  const banner = document.getElementById('ocr-reconciliation-banner');
  const checkAll = document.getElementById('ocr-check-all');
  const tbody = document.getElementById('lista-revisao-ocr');
  const btnConfirmar = document.getElementById('btn-confirmar-fatura');
  const btnCancelar = document.getElementById('btn-cancelar-revisao-ocr');

  inputEmissor.value = extraction.emissor || extraction.nome_arquivo || '';
  inputVenc.value = (extraction.data_vencimento || new Date().toISOString().slice(0, 10)).slice(0, 10);

  const cardsMap = new Map(cartoes.map((k) => [String(k.id_cartao), k]));
  const optEmpty = document.createElement('option');
  optEmpty.value = '';
  optEmpty.textContent = 'Sem vínculo';
  selectOrigem.appendChild(optEmpty);

  if (contas.length > 0) {
    const ogAcc = document.createElement('optgroup');
    ogAcc.label = 'Contas / Dinheiro Físico';
    contas.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = `conta:${c.id_conta}`;
      opt.textContent = `${c.tipo_conta === 'dinheiro' ? '💵' : '🏦'} ${c.conta}`;
      ogAcc.appendChild(opt);
    });
    selectOrigem.appendChild(ogAcc);
  }
  if (cartoes.length > 0) {
    const ogCards = document.createElement('optgroup');
    ogCards.label = 'Cartões Vinculados';
    cartoes.forEach((k) => {
      const opt = document.createElement('option');
      opt.value = `cartao:${k.id_cartao}`;
      opt.textContent = `💳 ${k.nome_cartao}${k.ultimos_digitos ? ' •••• ' + k.ultimos_digitos : ''}`;
      ogCards.appendChild(opt);
    });
    selectOrigem.appendChild(ogCards);
  }

  const dest = extraction.sugestao_destino || {};
  if (dest.id_cartao) {
    selectOrigem.value = `cartao:${dest.id_cartao}`;
    if (dest.modalidade_cartao) selectMod.value = dest.modalidade_cartao;
  } else if (dest.id_conta) {
    selectOrigem.value = `conta:${dest.id_conta}`;
  }
  if (dest.transacao_status) selectStatus.value = dest.transacao_status;

  const syncHeaderCardModality = (userTriggered = false) => {
    const v = selectOrigem.value || '';
    if (!v.startsWith('cartao:')) {
      wrapMod.style.display = 'none';
      return;
    }
    wrapMod.style.display = 'block';
    const card = cardsMap.get(v.slice(7));
    if (!card) return;
    const oDeb = selectMod.querySelector('option[value="debito"]');
    const oCred = selectMod.querySelector('option[value="credito"]');
    if (card.modalidade === 'debito') {
      oDeb.disabled = false; oCred.disabled = true; selectMod.value = 'debito';
    } else if (card.modalidade === 'credito') {
      oDeb.disabled = true; oCred.disabled = false; selectMod.value = 'credito';
    } else {
      oDeb.disabled = false; oCred.disabled = false;
    }
    if (userTriggered) {
      selectStatus.value = selectMod.value === 'credito' ? 'pendente' : 'pago';
    }
  };
  selectOrigem.addEventListener('change', () => syncHeaderCardModality(true));
  selectMod.addEventListener('change', () => syncHeaderCardModality(true));
  syncHeaderCardModality(false);

  const groupsById = new Map(grupos.map((g) => [String(g.id_grupo), g.grupo]));
  const catsByGroupName = new Map();
  categorias.forEach((c) => {
    const gName = (c.id_grupo && groupsById.get(String(c.id_grupo))) || c.grupo || 'Outras';
    if (!catsByGroupName.has(gName)) catsByGroupName.set(gName, []);
    catsByGroupName.get(gName).push(c);
  });

  const buildCategorySelect = (selectedCatId) => {
    const sel = document.createElement('select');
    const optNone = document.createElement('option');
    optNone.value = '';
    optNone.textContent = '— Sem categoria —';
    sel.appendChild(optNone);

    for (const [gName, catList] of catsByGroupName.entries()) {
      const og = document.createElement('optgroup');
      og.label = gName;
      catList.forEach((c) => {
        const o = document.createElement('option');
        o.value = c.id_categoria;
        o.textContent = c.nome_categoria;
        og.appendChild(o);
      });
      sel.appendChild(og);
    }
    if (selectedCatId) sel.value = selectedCatId;
    return sel;
  };

  const rowsState = (extraction.itens || []).map((it) => ({
    incluir: it.incluir !== false,
    data_vencimento: (it.data_vencimento || inputVenc.value).slice(0, 10),
    descricao: it.descricao || '',
    tipo: it.tipo === 'receita' ? 'receita' : 'despesa',
    id_categoria: it.id_categoria || '',
    categoria_label: it.categoria || '',
    valor_total: Number(it.valor_total ?? it.valor ?? 0),
    parcela_atual: it.parcela_atual || 1,
    total_parcelas: it.total_parcelas || 1,
    confianca: it.confianca ?? 1
  }));

  const updateTotalsAndBanner = () => {
    const active = rowsState.filter((r) => r.incluir);
    let totalDespesas = 0;
    let totalReceitas = 0;
    let lowConfCount = 0;
    active.forEach((r) => {
      if (r.tipo === 'receita') totalReceitas += Number(r.valor_total || 0);
      else totalDespesas += Number(r.valor_total || 0);
      if (r.confianca < 0.8) lowConfCount++;
    });

    const netDisplay = extraction.tipo_documento === 'cartao'
      ? totalDespesas - totalReceitas
      : totalDespesas + totalReceitas;

    const summaryTotals = document.getElementById('ocr-summary-totals');
    const fmt = (n) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n);
    if (summaryTotals) {
      summaryTotals.textContent = `${active.length} de ${rowsState.length} selecionados · Despesas: ${fmt(totalDespesas)} · Receitas: ${fmt(totalReceitas)}`;
    }

    if (banner && !readOnly) {
      const decl = extraction.valor_total_declarado;
      const diff = decl != null ? Math.abs(netDisplay - Number(decl)) : 0;
      if (decl != null && diff > 0.05) {
        banner.style.borderLeftColor = 'var(--warning-color)';
        banner.style.background = 'rgba(245, 158, 11, 0.12)';
        banner.textContent = `Atenção: Total impresso no documento (${fmt(decl)}) difere da soma selecionada (${fmt(netDisplay)}). Verifique antes de confirmar.`;
      } else if (lowConfCount > 0) {
        banner.style.borderLeftColor = 'var(--warning-color)';
        banner.style.background = 'rgba(245, 158, 11, 0.12)';
        banner.textContent = `${active.length} lançamentos prontos (${lowConfCount} linha(s) destacada(s) em amarelo com leitura incerta — confira os valores).`;
      } else {
        banner.style.borderLeftColor = 'var(--primary-color)';
        banner.style.background = 'rgba(22, 132, 91, 0.1)';
        banner.textContent = `Leitura concluída (${extraction.motor_ocr || 'OCR'}): ${active.length} lançamento(s) prontos para gravação.`;
      }
    }
  };

  tbody.replaceChildren();
  rowsState.forEach((row) => {
    const tr = document.createElement('tr');
    if (row.confianca < 0.8) tr.classList.add('ocr-row-low-conf');
    if (!row.incluir) tr.classList.add('ocr-row-excluded');

    const tdChk = document.createElement('td');
    tdChk.style.textAlign = 'center';
    const chk = document.createElement('input');
    chk.type = 'checkbox';
    chk.checked = row.incluir;
    chk.disabled = readOnly;
    chk.addEventListener('change', () => {
      row.incluir = chk.checked;
      tr.classList.toggle('ocr-row-excluded', !row.incluir);
      updateTotalsAndBanner();
    });
    tdChk.appendChild(chk);

    const tdDate = document.createElement('td');
    const inpDate = document.createElement('input');
    inpDate.type = 'date';
    inpDate.value = row.data_vencimento;
    inpDate.disabled = readOnly;
    inpDate.addEventListener('change', () => { row.data_vencimento = inpDate.value; });
    tdDate.appendChild(inpDate);

    const tdDesc = document.createElement('td');
    const inpDesc = document.createElement('input');
    inpDesc.type = 'text';
    inpDesc.value = row.descricao;
    inpDesc.disabled = readOnly;
    inpDesc.addEventListener('input', () => { row.descricao = inpDesc.value; });
    tdDesc.appendChild(inpDesc);

    const tdTipo = document.createElement('td');
    const selTipo = document.createElement('select');
    const oDesp = document.createElement('option');
    oDesp.value = 'despesa'; oDesp.textContent = 'Despesa';
    const oRec = document.createElement('option');
    oRec.value = 'receita'; oRec.textContent = 'Receita';
    selTipo.append(oDesp, oRec);
    selTipo.value = row.tipo;
    selTipo.disabled = readOnly;
    selTipo.addEventListener('change', () => {
      row.tipo = selTipo.value;
      updateTotalsAndBanner();
    });
    tdTipo.appendChild(selTipo);

    const tdCat = document.createElement('td');
    if (readOnly && row.categoria_label && !row.id_categoria) {
      tdCat.textContent = row.categoria_label;
    } else {
      const selCat = buildCategorySelect(row.id_categoria);
      selCat.disabled = readOnly;
      selCat.addEventListener('change', () => { row.id_categoria = selCat.value; });
      tdCat.appendChild(selCat);
    }

    const tdVal = document.createElement('td');
    const inpVal = document.createElement('input');
    inpVal.type = 'number';
    inpVal.step = '0.01';
    inpVal.min = '0.01';
    inpVal.value = Number(row.valor_total || 0).toFixed(2);
    inpVal.disabled = readOnly;
    inpVal.addEventListener('input', () => {
      row.valor_total = Math.abs(parseFloat(inpVal.value || '0')) || 0;
      updateTotalsAndBanner();
    });
    tdVal.appendChild(inpVal);

    const tdConf = document.createElement('td');
    tdConf.style.textAlign = 'center';
    tdConf.style.fontSize = '0.78rem';
    tdConf.textContent = readOnly
      ? 'Gravado'
      : `${row.confianca < 0.8 ? '🟡' : '🟢'} ${Math.round(row.confianca * 100)}%`;

    tr.append(tdChk, tdDate, tdDesc, tdTipo, tdCat, tdVal, tdConf);
    tbody.appendChild(tr);
  });

  if (checkAll) {
    checkAll.disabled = readOnly;
    checkAll.addEventListener('change', () => {
      const checked = checkAll.checked;
      rowsState.forEach((r) => { r.incluir = checked; });
      tbody.querySelectorAll('tr').forEach((tr) => {
        const box = tr.querySelector('input[type="checkbox"]');
        if (box) box.checked = checked;
        tr.classList.toggle('ocr-row-excluded', !checked);
      });
      updateTotalsAndBanner();
    });
  }

  if (readOnly) {
    document.getElementById('ocr-header-controls').style.display = 'none';
    btnConfirmar.style.display = 'none';
    banner.textContent = `Visualizando ${rowsState.length} lançamento(s) gravados neste documento.`;
  }

  btnCancelar?.addEventListener('click', () => {
    modalBackdrop.style.display = 'none';
    modalCard?.classList.remove('modal-wide');
  });

  btnConfirmar?.addEventListener('click', async () => {
    const selectedItems = rowsState.filter((r) => r.incluir && r.descricao.trim() && r.valor_total > 0);
    if (selectedItems.length === 0) {
      alert('Selecione ao menos 1 lançamento válido para gravar.');
      return;
    }

    const origemVal = selectOrigem.value || '';
    let idConta = null;
    let idCartao = null;
    let modalidadeCartao = null;
    if (origemVal.startsWith('conta:')) {
      idConta = origemVal.slice(6);
    } else if (origemVal.startsWith('cartao:')) {
      idCartao = origemVal.slice(7);
      idConta = cardsMap.get(idCartao)?.id_conta || null;
      modalidadeCartao = selectMod.value || 'credito';
    }

    btnConfirmar.disabled = true;
    btnConfirmar.textContent = 'Gravando lote no PostgreSQL...';

    try {
      await appState.fetchAuth('/budget/ocr/commit', {
        method: 'POST',
        body: JSON.stringify({
          tipo_documento: extraction.tipo_documento,
          nome_arquivo: extraction.nome_arquivo,
          hash_sha256: extraction.hash_sha256,
          motor_ocr: extraction.motor_ocr,
          emissor: inputEmissor.value.trim() || extraction.emissor,
          data_vencimento: inputVenc.value,
          competencia: inputVenc.value.slice(0, 7),
          valor_total_declarado: extraction.valor_total_declarado,
          id_conta: idConta,
          id_cartao: idCartao,
          modalidade_cartao: modalidadeCartao,
          transacao_status: selectStatus.value,
          itens: selectedItems.map((it) => ({
            data_vencimento: it.data_vencimento,
            descricao: it.descricao.trim(),
            valor_total: Number(it.valor_total.toFixed(2)),
            tipo: it.tipo,
            id_categoria: it.id_categoria || null,
            parcela_atual: it.parcela_atual,
            total_parcelas: it.total_parcelas
          }))
        })
      });

      modalBackdrop.style.display = 'none';
      modalCard?.classList.remove('modal-wide');
      const currentHash = window.location.hash.replace('#', '');
      const targetPath = currentHash === '/faturas' ? '/faturas' : '/transacoes';
      window.location.hash = `#${targetPath}`;
      document.dispatchEvent(new CustomEvent('routeChanged', { detail: { path: targetPath } }));
    } catch (err) {
      alert('Erro ao gravar lote: ' + err.message);
      btnConfirmar.disabled = false;
      btnConfirmar.textContent = 'Confirmar e Gravar no Orçamento';
    }
  });

  updateTotalsAndBanner();
  modalBackdrop.style.display = 'flex';
}

async function abrirDetalhesFatura(faturaId) {
  try {
    const res = await appState.fetchAuth(`/budget/faturas/${encodeURIComponent(faturaId)}/itens`);
    const doc = res.document || {};
    await abrirTelaRevisao(
      {
        tipo_documento: doc.tipo_documento,
        nome_arquivo: doc.nome_arquivo,
        emissor: doc.emissor,
        data_vencimento: doc.data_vencimento,
        itens: (res.items || []).map((t) => ({
          incluir: true,
          data_vencimento: String(t.data_vencimento || '').slice(0, 10),
          descricao: t.descricao,
          tipo: t.tipo,
          categoria: t.categoria,
          valor_total: Number(t.valor_total || 0),
          confianca: 1
        }))
      },
      `Itens Importados: ${doc.emissor || doc.nome_arquivo || 'Documento'}`,
      { readOnly: true }
    );
  } catch (err) {
    alert('Não foi possível carregar os itens deste documento: ' + err.message);
  }
}

async function estornarFaturaImportada(faturaId) {
  if (!faturaId) return;
  if (!window.confirm('Deseja estornar esta importação? Todos os lançamentos gerados por este arquivo serão removidos do orçamento e os saldos recalculados.')) {
    return;
  }
  try {
    await appState.fetchAuth(`/budget/faturas/${encodeURIComponent(faturaId)}`, {
      method: 'DELETE'
    });
    document.dispatchEvent(new CustomEvent('routeChanged', { detail: { path: '/faturas' } }));
  } catch (err) {
    alert('Erro ao estornar importação: ' + err.message);
  }
}

async function abrirModalAssinatura(id = null) {
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalBody = document.getElementById('modal-body-content');
  const tplForm = document.getElementById('tpl-form-assinatura');
  
  document.getElementById('modal-title').textContent = id ? 'Editar Assinatura' : 'Nova Assinatura';
  modalBody.innerHTML = '';
  modalBody.appendChild(tplForm.content.cloneNode(true));
  
  if (id && CONFIG.USE_MOCKS) {
    const assinaturas = await appState.fetchAssinaturas();
    const ass = assinaturas.find(a => a.id === id);
    if (ass) {
      document.getElementById('a-nome').value = ass.servico;
      document.getElementById('a-valor').value = ass.valor;
      document.getElementById('a-dia').value = new Date(ass.proxima_cobranca).getUTCDate();
      document.getElementById('a-status').value = ass.status;
    }
  }

  const form = document.getElementById('form-assinatura');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button');
    btn.disabled = true;
    btn.textContent = 'Salvando...';

    // Mock API
    setTimeout(() => {
      modalBackdrop.style.display = 'none';
      const event = new CustomEvent('routeChanged', { detail: { path: '/assinaturas' } });
      document.dispatchEvent(event);
    }, 500);
  });

  modalBackdrop.style.display = 'flex';
}

async function abrirModalInvestimento(id = null) {
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalBody = document.getElementById('modal-body-content');
  const tplForm = document.getElementById('tpl-form-investimento');
  
  document.getElementById('modal-title').textContent = id ? 'Editar Aporte' : 'Novo Aporte';
  modalBody.innerHTML = '';
  modalBody.appendChild(tplForm.content.cloneNode(true));

  // Popula selects de Tipos e Contas
  const tipos = await appState.fetchTiposInvestimento();
  const contas = await appState.fetchContas();
  
  const selectTipo = document.getElementById('i-tipo');
  tipos.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t.id_tipo_investimento || t.id;
    opt.textContent = t.tipo || t.nome;
    selectTipo.appendChild(opt);
  });

  const selectConta = document.getElementById('i-conta');
  contas.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id_conta;
    opt.textContent = `${c.conta} (${c.banco || 'Físico'})`;
    selectConta.appendChild(opt);
  });
  
  if (id) {
    const invs = await appState.fetchInvestimentos();
    const i = invs.find(a => (a.id_investimento || a.id) === id);
    if (i) {
      document.getElementById('i-ativo').value = i.ativo || '';
      document.getElementById('i-valor').value = i.valor_investido || '';
      if (i.data_aplicacao) document.getElementById('i-data-app').value = String(i.data_aplicacao).slice(0, 10);
      if (i.vencimento) document.getElementById('i-vencimento').value = String(i.vencimento).slice(0, 10);
      if (i.indexador) document.getElementById('i-indexador').value = i.indexador;
      if (i.taxa_contratada != null) document.getElementById('i-taxa').value = i.taxa_contratada;
      if (i.id_tipo_investimento) selectTipo.value = i.id_tipo_investimento;
      if (i.id_conta) selectConta.value = i.id_conta;
    }
  }

  const form = document.getElementById('form-investimento');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button');
    btn.disabled = true;
    btn.textContent = 'Gravando...';

    const payload = {
      ativo: document.getElementById('i-ativo').value.trim(),
      id_tipo_investimento: document.getElementById('i-tipo').value || null,
      valor_investido: parseFloat(document.getElementById('i-valor').value),
      data_aplicacao: document.getElementById('i-data-app').value,
      indexador: document.getElementById('i-indexador').value || null,
      taxa_contratada: document.getElementById('i-taxa').value ? parseFloat(document.getElementById('i-taxa').value) : null,
      vencimento: document.getElementById('i-vencimento').value || null,
      id_conta: document.getElementById('i-conta').value || null
    };

    try {
      if (!CONFIG.USE_MOCKS) {
        await appState.fetchAuth('/investments', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }
      modalBackdrop.style.display = 'none';
      const event = new CustomEvent('routeChanged', { detail: { path: '/investimentos' } });
      document.dispatchEvent(event);
    } catch (err) {
      alert('Erro ao registrar investimento: ' + err.message);
      btn.disabled = false;
      btn.textContent = 'Salvar Investimento';
    }
  });

  modalBackdrop.style.display = 'flex';
}

function recarregarTelaMetas() {
  document.dispatchEvent(new CustomEvent('routeChanged', { detail: { path: '/metas' } }));
  setTimeout(() => {
    document.querySelector('.btn-tab[data-target="tab-metas-longo"]')?.click();
  }, 150);
}

async function abrirModalNovaMeta(id = null) {
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalBody = document.getElementById('modal-body-content');
  const tplForm = document.getElementById('tpl-form-meta');
  if (!tplForm) return;
  modalBackdrop.querySelector('.modal-card')?.classList.remove('modal-wide');

  document.getElementById('modal-title').textContent = id ? 'Editar Meta' : 'Nova Meta';
  modalBody.innerHTML = '';
  modalBody.appendChild(tplForm.content.cloneNode(true));

  const [categorias, metas] = await Promise.all([
    appState.fetchCategorias().catch(() => []),
    id ? appState.fetchMetas().catch(() => []) : Promise.resolve([])
  ]);
  const selCat = document.getElementById('m-categoria');
  categorias.forEach((c) => {
    const o = document.createElement('option');
    o.value = c.id_categoria;
    o.textContent = c.nome_categoria;
    selCat.appendChild(o);
  });

  if (id) {
    const m = metas.find((x) => String(x.id) === String(id));
    if (m) {
      document.getElementById('m-nome').value = m.nome || '';
      document.getElementById('m-valor-alvo').value = Number(m.alvo || 0).toFixed(2);
      document.getElementById('m-saldo-atual').value = Number(m.atual || 0).toFixed(2);
      if (m.data_alvo) document.getElementById('m-data-alvo').value = m.data_alvo;
      document.getElementById('m-status').value = m.status_meta || 'em_andamento';
      if (m.id_categoria) selCat.value = m.id_categoria;
      document.getElementById('m-obs').value = m.observacao || '';
    }
  }

  const form = document.getElementById('form-meta');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Salvando...';
    const payload = {
      nome_meta: document.getElementById('m-nome').value.trim(),
      valor_alvo: parseFloat(document.getElementById('m-valor-alvo').value),
      saldo_acumulado: parseFloat(document.getElementById('m-saldo-atual').value || '0'),
      data_alvo: document.getElementById('m-data-alvo').value || null,
      status_meta: document.getElementById('m-status').value,
      id_categoria: selCat.value || null,
      observacao: document.getElementById('m-obs').value.trim() || null
    };
    try {
      await appState.salvarMeta(payload, id);
      modalBackdrop.style.display = 'none';
      recarregarTelaMetas();
    } catch (err) {
      alert('Erro ao salvar meta: ' + err.message);
      btn.disabled = false;
      btn.textContent = 'Salvar Meta';
    }
  });

  modalBackdrop.style.display = 'flex';
}

async function abrirModalAporteMeta(id) {
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalBody = document.getElementById('modal-body-content');
  const tplForm = document.getElementById('tpl-form-aporte-meta');
  if (!tplForm || !id) return;
  modalBackdrop.querySelector('.modal-card')?.classList.remove('modal-wide');

  const metas = await appState.fetchMetas().catch(() => []);
  const meta = metas.find((x) => String(x.id) === String(id));
  document.getElementById('modal-title').textContent = `Aporte / Resgate: ${meta?.nome || 'Meta'}`;
  modalBody.innerHTML = '';
  modalBody.appendChild(tplForm.content.cloneNode(true));
  if (meta) {
    const fmt = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v || 0));
    document.getElementById('aporte-meta-resumo').textContent = `Saldo atual: ${fmt(meta.atual)} de ${fmt(meta.alvo)}. Faltam ${fmt(Math.max(0, meta.alvo - meta.atual))}.`;
  }

  const form = document.getElementById('form-aporte-meta');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    const valor = Math.abs(parseFloat(document.getElementById('am-valor-delta').value || '0'));
    const sinal = document.getElementById('am-operacao').value === 'resgate' ? -1 : 1;
    try {
      await appState.salvarMeta({ aporte_delta: sinal * valor }, id);
      modalBackdrop.style.display = 'none';
      recarregarTelaMetas();
    } catch (err) {
      alert('Erro ao registrar movimentação: ' + err.message);
      btn.disabled = false;
    }
  });

  modalBackdrop.style.display = 'flex';
}

async function excluirMetaConfirmada(id) {
  if (!id || !window.confirm('Deseja excluir esta meta definitivamente?')) return;
  try {
    await appState.excluirMeta(id);
    recarregarTelaMetas();
  } catch (err) {
    alert('Erro ao excluir meta: ' + err.message);
  }
}

async function abrirModalNovaCategoria(id = null, preselectedGrupoId = null) {
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalBody = document.getElementById('modal-body-content');
  const tplForm = document.getElementById('tpl-form-categoria');
  
  document.getElementById('modal-title').textContent = id ? 'Editar Categoria' : 'Nova Categoria';
  
  modalBody.innerHTML = '';
  modalBody.appendChild(tplForm.content.cloneNode(true));
  
  // Popula o select de Grupos (com nome do Centro de Custo para clareza na planilha)
  const [ccs, grupos, categorias] = await Promise.all([
    appState.fetchCentrosCusto(),
    appState.fetchGrupos(),
    id ? appState.fetchCategorias() : Promise.resolve([])
  ]);
  const ccMap = new Map(ccs.map((c) => [c.id_cc || c.id, c.centro_custo || c.nome]));
  const selectGrupo = document.getElementById('cat-grupo');
  grupos.forEach(g => {
    const opt = document.createElement('option');
    opt.value = g.id_grupo;
    const ccLabel = g.id_cc && ccMap.has(g.id_cc) ? `${ccMap.get(g.id_cc)} ▸ ` : '';
    opt.textContent = `${ccLabel}${g.grupo || g.nome}`;
    selectGrupo.appendChild(opt);
  });

  if (preselectedGrupoId) {
    selectGrupo.value = preselectedGrupoId;
  }

  if (id) {
    const current = categorias.find((c) => c.id_categoria === id);
    if (current) {
      document.getElementById('cat-nome').value = current.nome_categoria || '';
      if (current.id_grupo) selectGrupo.value = current.id_grupo;
    }
  }

  const form = document.getElementById('form-categoria');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button');
    btn.disabled = true;
    btn.textContent = 'Salvando...';

    const selectedGroupId = document.getElementById('cat-grupo').value || null;
    const payload = {
      nome_categoria: document.getElementById('cat-nome').value,
      id_grupo: selectedGroupId
    };

    try {
      await appState.salvarCategoria(payload, id);
      if (selectedGroupId && typeof window.expandSheetGroup === 'function') {
        const parentGroup = grupos.find((g) => g.id_grupo === selectedGroupId);
        window.expandSheetGroup(selectedGroupId, parentGroup?.id_cc);
      }
      modalBackdrop.style.display = 'none';
      
      // Forçar recarregamento da planilha
      const currentPath = window.location.hash.replace('#', '') || '/cadastros/categorias';
      const event = new CustomEvent('routeChanged', { detail: { path: currentPath } });
      document.dispatchEvent(event);
      
    } catch (err) {
      alert('Erro ao salvar: ' + err.message);
      btn.disabled = false;
      btn.textContent = 'Salvar Categoria';
    }
  });

  modalBackdrop.style.display = 'flex';
}

async function abrirModalNovoGrupo(id = null, preselectedCcId = null) {
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalBody = document.getElementById('modal-body-content');
  const tplForm = document.getElementById('tpl-form-grupo');
  
  document.getElementById('modal-title').textContent = id ? 'Editar Grupo' : 'Novo Grupo';
  modalBody.innerHTML = '';
  modalBody.appendChild(tplForm.content.cloneNode(true));
  
  // Popula o select de Centros de Custo (pré-selecionando o CC da linha clicada ou o padrão "Pessoal")
  const [ccs, grupos] = await Promise.all([
    appState.fetchCentrosCusto(),
    id ? appState.fetchGrupos() : Promise.resolve([])
  ]);
  const selectCC = document.getElementById('g-cc');
  let defaultCcId = null;
  ccs.forEach(c => {
    const opt = document.createElement('option');
    const ccId = c.id_cc || c.id;
    opt.value = ccId;
    opt.textContent = (c.centro_custo || c.nome) + (c.is_padrao ? ' (Padrão)' : '');
    if (c.is_padrao) defaultCcId = ccId;
    selectCC.appendChild(opt);
  });
  if (preselectedCcId) {
    selectCC.value = preselectedCcId;
  } else if (defaultCcId) {
    selectCC.value = defaultCcId;
  }

  if (id) {
    const current = grupos.find((g) => g.id_grupo === id);
    if (current) {
      document.getElementById('g-nome').value = current.grupo || '';
      if (current.id_cc) selectCC.value = current.id_cc;
    }
  }

  const form = document.getElementById('form-grupo');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button');
    btn.disabled = true;
    btn.textContent = 'Salvando...';

    const selectedCcId = document.getElementById('g-cc').value || null;
    const payload = {
      grupo: document.getElementById('g-nome').value,
      id_cc: selectedCcId
    };

    try {
      let savedGroup = null;
      if (!CONFIG.USE_MOCKS) {
        const endpoint = id ? `/auxiliary/grupos/${encodeURIComponent(id)}` : '/auxiliary/grupos';
        savedGroup = await appState.fetchAuth(endpoint, {
          method: id ? 'PUT' : 'POST',
          body: JSON.stringify(payload)
        });
      }
      if (typeof window.expandSheetGroup === 'function') {
        window.expandSheetGroup(savedGroup?.id_grupo || id, selectedCcId);
      }
      modalBackdrop.style.display = 'none';
      const currentPath = window.location.hash.replace('#', '') || '/cadastros/categorias';
      const event = new CustomEvent('routeChanged', { detail: { path: currentPath } });
      document.dispatchEvent(event);
    } catch (err) {
      alert('Erro: ' + err.message);
      btn.disabled = false;
      btn.textContent = 'Salvar Grupo';
    }
  });

  modalBackdrop.style.display = 'flex';
}

async function abrirModalNovaConta(id = null) {
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalBody = document.getElementById('modal-body-content');
  const tplForm = document.getElementById('tpl-form-conta');
  
  document.getElementById('modal-title').textContent = id ? 'Editar Conta' : 'Nova Conta';
  modalBody.innerHTML = '';
  modalBody.appendChild(tplForm.content.cloneNode(true));
  
  const [bancos, contas] = await Promise.all([
    appState.fetchBancos(),
    id ? appState.fetchContas() : Promise.resolve([])
  ]);
  const selectTipo = document.getElementById('c-tipo');
  const inputSaldo = document.getElementById('c-saldo-inicial');
  const chkPadrao = document.getElementById('c-padrao');
  const wrapBanco = document.getElementById('wrap-conta-banco');
  const wrapDados = document.getElementById('wrap-conta-dados');
  const inputBancoNome = document.getElementById('c-banco-nome');
  const inputBancoCodigo = document.getElementById('c-banco-codigo');
  const btnBuscarBanco = document.getElementById('btn-buscar-banco');
  const dropdown = document.getElementById('bancos-dropdown');
  const list = document.getElementById('bancos-list');

  const toggleBankVisibility = () => {
    const isCash = selectTipo.value === 'dinheiro';
    if (wrapBanco) wrapBanco.style.display = isCash ? 'none' : 'block';
    if (wrapDados) wrapDados.style.display = isCash ? 'none' : 'flex';
  };
  selectTipo.addEventListener('change', toggleBankVisibility);

  if (id) {
    const current = contas.find((c) => c.id_conta === id);
    if (current) {
      document.getElementById('c-nome').value = current.conta || '';
      selectTipo.value = current.tipo_conta || (String(current.conta || '').toLowerCase() === 'dinheiro físico' ? 'dinheiro' : 'corrente');
      inputSaldo.value = Number(current.saldo_inicial || 0).toFixed(2);
      chkPadrao.checked = Boolean(current.is_padrao);
      chkPadrao.disabled = Boolean(current.is_padrao);
      inputBancoNome.value = current.banco || '';
      inputBancoCodigo.value = current.codigo_banco || '';
      document.getElementById('c-agencia').value = current.agencia || '';
      document.getElementById('c-num').value = current.num_conta || '';
      document.getElementById('c-digito').value = current.digito || '';
    }
  }
  toggleBankVisibility();

  // Renderizar a lista de 28+ bancos com COMPE, ISPB e SWIFT no dropdown
  bancos.forEach(b => {
    const li = document.createElement('li');
    li.style.cssText = 'padding: 0.5rem 0.75rem; cursor: pointer; border-bottom: 1px solid var(--border-color); font-size: 0.85rem;';
    const swiftInfo = b.swift_bic ? ` · SWIFT: ${b.swift_bic}` : '';
    li.textContent = `${b.compe || ''} - ${b.nome_completo || b.nome_curto} (ISPB: ${b.ispb || '-'}${swiftInfo})`;
    li.addEventListener('click', () => {
      inputBancoNome.value = b.nome_completo || b.nome_curto;
      inputBancoCodigo.value = b.compe;
      dropdown.style.display = 'none';
    });
    list.appendChild(li);
  });

  btnBuscarBanco.addEventListener('click', () => {
    dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
  });

  inputBancoNome.addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    dropdown.style.display = 'block';
    inputBancoCodigo.value = '';
    const items = list.querySelectorAll('li');
    items.forEach(li => {
      const text = li.textContent.toLowerCase();
      li.style.display = text.includes(term) ? 'block' : 'none';
    });
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#bancos-dropdown') && e.target !== btnBuscarBanco && e.target !== inputBancoNome) {
      if (dropdown) dropdown.style.display = 'none';
    }
  });

  const form = document.getElementById('form-conta');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Salvando...';

    const isCash = selectTipo.value === 'dinheiro';
    const payload = {
      conta: document.getElementById('c-nome').value.trim(),
      tipo_conta: selectTipo.value,
      saldo_inicial: parseFloat(inputSaldo.value || '0'),
      ...(chkPadrao.checked ? { is_padrao: true } : {}),
      codigo_banco: isCash ? null : (inputBancoCodigo.value || null),
      banco: isCash ? null : (inputBancoNome.value.trim() || null),
      agencia: isCash ? null : (document.getElementById('c-agencia').value.trim() || null),
      num_conta: isCash ? null : (document.getElementById('c-num').value.trim() || null),
      digito: isCash ? null : (document.getElementById('c-digito').value.trim() || null)
    };

    try {
      if (!CONFIG.USE_MOCKS) {
        const endpoint = id ? `/auxiliary/contas/${encodeURIComponent(id)}` : '/auxiliary/contas';
        await appState.fetchAuth(endpoint, {
          method: id ? 'PUT' : 'POST',
          body: JSON.stringify(payload)
        });
      }
      modalBackdrop.style.display = 'none';
      const event = new CustomEvent('routeChanged', { detail: { path: '/cadastros/contas' } });
      document.dispatchEvent(event);
    } catch (err) {
      alert('Erro: ' + err.message);
      btn.disabled = false;
      btn.textContent = 'Salvar Conta';
    }
  });

  modalBackdrop.style.display = 'flex';
}

async function abrirModalCartao(id = null, preselectedContaId = null) {
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalBody = document.getElementById('modal-body-content');
  const tplForm = document.getElementById('tpl-form-cartao');
  if (!tplForm) return;

  const [contas, cartoes] = await Promise.all([
    appState.fetchContas(),
    id ? appState.fetchCartoes() : Promise.resolve([])
  ]);
  const eligibleAccounts = contas.filter((c) => c.tipo_conta !== 'dinheiro' && String(c.conta || '').trim().toLowerCase() !== 'dinheiro físico');
  if (eligibleAccounts.length === 0) {
    alert('Cadastre primeiro uma Conta Bancária / Digital para vincular cartões. A conta "Dinheiro Físico" não possui cartão.');
    return;
  }

  document.getElementById('modal-title').textContent = id ? 'Editar Cartão' : 'Novo Cartão';
  modalBody.innerHTML = '';
  modalBody.appendChild(tplForm.content.cloneNode(true));

  const selectConta = document.getElementById('k-conta');
  eligibleAccounts.forEach((c) => {
    const opt = document.createElement('option');
    opt.value = c.id_conta;
    opt.textContent = `${c.conta}${c.banco ? ` (${c.banco})` : ''}`;
    selectConta.appendChild(opt);
  });
  if (preselectedContaId) selectConta.value = preselectedContaId;

  const selectMod = document.getElementById('k-modalidade');
  const wrapCred = document.getElementById('wrap-cartao-credito');
  const toggleCredSection = () => {
    const hasCredit = selectMod.value === 'credito' || selectMod.value === 'multiplo';
    if (wrapCred) wrapCred.style.display = hasCredit ? 'block' : 'none';
  };
  selectMod.addEventListener('change', toggleCredSection);

  if (id) {
    const current = cartoes.find((k) => String(k.id_cartao) === String(id));
    if (current) {
      selectConta.value = current.id_conta;
      document.getElementById('k-nome').value = current.nome_cartao || '';
      if (current.bandeira) document.getElementById('k-bandeira').value = current.bandeira;
      document.getElementById('k-digitos').value = current.ultimos_digitos || '';
      selectMod.value = current.modalidade || 'multiplo';
      document.getElementById('k-limite').value = Number(current.limite_credito || 0).toFixed(2);
      document.getElementById('k-fechamento').value = current.dia_fechamento || '';
      document.getElementById('k-vencimento').value = current.dia_vencimento || '';
    }
  }
  toggleCredSection();

  const form = document.getElementById('form-cartao');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Salvando...';

    const modalidade = selectMod.value;
    const hasCredit = modalidade === 'credito' || modalidade === 'multiplo';
    const payload = {
      id_conta: selectConta.value,
      nome_cartao: document.getElementById('k-nome').value.trim(),
      bandeira: document.getElementById('k-bandeira').value || null,
      ultimos_digitos: document.getElementById('k-digitos').value.replace(/\D/g, '').slice(-4) || null,
      modalidade,
      limite_credito: hasCredit ? parseFloat(document.getElementById('k-limite').value || '0') : 0,
      dia_fechamento: hasCredit && document.getElementById('k-fechamento').value ? parseInt(document.getElementById('k-fechamento').value, 10) : null,
      dia_vencimento: hasCredit && document.getElementById('k-vencimento').value ? parseInt(document.getElementById('k-vencimento').value, 10) : null
    };

    try {
      const saved = await appState.salvarCartao(payload, id);
      if (typeof window.expandAccountSheetNode === 'function') {
        window.expandAccountSheetNode(payload.id_conta, saved?.id_cartao || id);
      }
      modalBackdrop.style.display = 'none';
      document.dispatchEvent(new CustomEvent('routeChanged', { detail: { path: '/cadastros/contas' } }));
    } catch (err) {
      alert('Erro ao salvar cartão: ' + err.message);
      btn.disabled = false;
      btn.textContent = 'Salvar Cartão';
    }
  });

  modalBackdrop.style.display = 'flex';
}

async function abrirModalBanco(compe = null) {
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalBody = document.getElementById('modal-body-content');
  const tplForm = document.getElementById('tpl-form-banco');
  if (!tplForm) return;

  document.getElementById('modal-title').textContent = compe ? `Editar Instituição (${compe})` : 'Nova Instituição Financeira';
  modalBody.innerHTML = '';
  modalBody.appendChild(tplForm.content.cloneNode(true));

  const inputCompe = document.getElementById('b-compe');
  if (compe) {
    const bancos = await appState.fetchBancos();
    const current = bancos.find((b) => String(b.compe) === String(compe));
    if (current) {
      inputCompe.value = current.compe;
      inputCompe.disabled = true;
      document.getElementById('b-ispb').value = current.ispb || '';
      document.getElementById('b-nome-completo').value = current.nome_completo || '';
      document.getElementById('b-nome-curto').value = current.nome_curto || '';
      document.getElementById('b-swift').value = current.swift_bic || '';
    }
  }

  const form = document.getElementById('form-banco');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Salvando...';

    const payload = {
      compe: inputCompe.value.trim(),
      ispb: document.getElementById('b-ispb').value.replace(/\D/g, ''),
      nome_completo: document.getElementById('b-nome-completo').value.trim(),
      nome_curto: document.getElementById('b-nome-curto').value.trim() || null,
      swift_bic: document.getElementById('b-swift').value.trim() || null
    };

    try {
      await appState.salvarBanco(payload, compe);
      modalBackdrop.style.display = 'none';
      document.dispatchEvent(new CustomEvent('routeChanged', { detail: { path: '/config/bancos' } }));
    } catch (err) {
      alert('Erro ao salvar instituição: ' + err.message);
      btn.disabled = false;
      btn.textContent = 'Salvar Instituição';
    }
  });

  modalBackdrop.style.display = 'flex';
}

async function abrirModalSimples(title, tipo, id = null) {
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalBody = document.getElementById('modal-body-content');
  const tplForm = document.getElementById('tpl-form-simples');
  
  document.getElementById('modal-title').textContent = title;
  modalBody.innerHTML = '';
  modalBody.appendChild(tplForm.content.cloneNode(true));
  
  document.getElementById('label-nome-simples').textContent = 'Nome (' + tipo + ')';
  const inputNome = document.getElementById('input-nome-simples');
  const wrapPadrao = document.getElementById('wrap-padrao-simples');
  const chkPadrao = document.getElementById('input-padrao-simples');
  const hintPadrao = document.getElementById('hint-padrao-simples');

  const fetchMap = {
    'Centros de Custo': () => appState.fetchCentrosCusto(),
    'Formas de Pagamento': () => appState.fetchFormasPgto(),
    'Tipos de Investimento': () => appState.fetchTiposInvestimento()
  };

  let currentItem = null;
  if (id && fetchMap[tipo]) {
    try {
      const list = await fetchMap[tipo]();
      currentItem = list.find((item) => String(item.id) === String(id)) || null;
      if (currentItem) {
        inputNome.value = currentItem.nome || '';
      }
    } catch (err) {
      console.error('Erro ao carregar item para edição:', err);
    }
  }

  if (tipo === 'Centros de Custo' && wrapPadrao && chkPadrao) {
    wrapPadrao.style.display = 'block';
    const alreadyDefault = Boolean(currentItem?.is_padrao);
    chkPadrao.checked = alreadyDefault;
    chkPadrao.disabled = alreadyDefault;
    if (hintPadrao) {
      hintPadrao.textContent = alreadyDefault
        ? 'Este já é o Centro de Custo padrão. Para substituí-lo, marque outro centro de custo como padrão.'
        : 'Se marcado, este passará a ser o Centro de Custo padrão pré-selecionado nos novos lançamentos.';
    }
  }
  
  const form = document.getElementById('form-simples');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    const nome = inputNome.value.trim();

    const routeMap = {
      'Centros de Custo': {
        endpoint: id ? `/auxiliary/centros-custo/${encodeURIComponent(id)}` : '/auxiliary/centros-custo',
        payload: {
          centro_custo: nome,
          ...(chkPadrao && chkPadrao.checked ? { is_padrao: true } : {})
        }
      },
      'Formas de Pagamento': {
        endpoint: id ? `/auxiliary/formas-pagamento/${encodeURIComponent(id)}` : '/auxiliary/formas-pagamento',
        payload: { forma_pagamento: nome }
      },
      'Tipos de Investimento': {
        endpoint: id ? `/auxiliary/tipos-investimento/${encodeURIComponent(id)}` : '/auxiliary/tipos-investimento',
        payload: { tipo: nome }
      }
    };

    try {
      const target = routeMap[tipo];
      if (target && !CONFIG.USE_MOCKS) {
        await appState.salvarEntidadeSimples(target.endpoint, target.payload, id ? 'PUT' : 'POST');
      }
      modalBackdrop.style.display = 'none';
      const event = new CustomEvent('routeChanged', { detail: { path: window.location.hash.replace('#', '') } });
      document.dispatchEvent(event);
    } catch (err) {
      alert('Erro ao salvar: ' + err.message);
      btn.disabled = false;
    }
  });

  modalBackdrop.style.display = 'flex';
}

function setupThemeToggle() {
  const btnTheme = document.getElementById('btn-theme-toggle');
  if (!btnTheme) return;
  
  const iconMoon = btnTheme.querySelector('.icon-moon');
  const iconSun = btnTheme.querySelector('.icon-sun');
  
  // Verifica localStorage ou preferência do sistema
  const currentTheme = localStorage.getItem('theme') || 
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    
  if (currentTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    iconMoon.style.display = 'none';
    iconSun.style.display = 'inline';
  }

  btnTheme.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('theme', 'light');
      iconMoon.style.display = 'inline';
      iconSun.style.display = 'none';
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
      iconMoon.style.display = 'none';
      iconSun.style.display = 'inline';
    }
    
    // Forçar atualização do gráfico se existir
    const event = new CustomEvent('themeChanged');
    document.dispatchEvent(event);
  });
}
