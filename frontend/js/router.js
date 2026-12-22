// router.js - Roteador Vanilla (Fase 2)

const router = {
  routes: {
    '/': { templateId: 'tpl-dashboard', title: 'Dashboard', module: null },
    '/transacoes': { templateId: 'tpl-orcamento', title: 'Transações', module: 'budget' },
    '/metas': { templateId: 'tpl-metas', title: 'Orçamentos e Metas', module: 'premium' },
    '/faturas': { templateId: 'tpl-faturas', title: 'Faturas e Contas', module: 'premium' },
    '/assinaturas': { templateId: 'tpl-assinaturas', title: 'Assinaturas', module: 'premium' },
    '/investimentos': { templateId: 'tpl-investimentos', title: 'Investimentos', module: 'investments' },
    '/relatorios/fluxo': { templateId: 'tpl-relatorios', title: 'Fluxo de Caixa', module: 'premium' },
    '/relatorios/despesas': { templateId: 'tpl-relatorios', title: 'Análise de Despesas', module: 'premium' },
    '/relatorios/patrimonio': { templateId: 'tpl-relatorios', title: 'Evolução Patrimonial', module: 'premium' },
    '/relatorios/performance': { templateId: 'tpl-relatorios', title: 'Performance de Investimentos', module: 'premium' },
    '/tools/juros': { templateId: 'tpl-tools-juros', title: 'Juros Compostos', module: null },
    '/tools/independencia': { templateId: 'tpl-tools-independencia', title: 'Independência Financeira', module: null },
    '/tools/amortizacao': { templateId: 'tpl-tools-amortizacao', title: 'Calculadora de Amortização', module: null },
    '/irpf/resumo': { templateId: 'tpl-irpf-resumo', title: 'Resumo IRPF', module: 'premium' },
    '/irpf/apuracao': { templateId: 'tpl-irpf-apuracao', title: 'Apuração IRPF', module: 'premium' },
    '/config/bancos': { templateId: 'tpl-cadastros-bancos', title: 'Bancos', module: null },
    '/cadastros/contas': { templateId: 'tpl-cadastros-contas', title: 'Contas e Cartões', module: null },
    '/cadastros/categorias': { templateId: 'tpl-cadastros-categorias', title: 'Centros, Grupos e Categorias', module: null },
    '/cadastros/centros-custo': { templateId: 'tpl-cadastros-categorias', title: 'Centros, Grupos e Categorias', module: null },
    '/cadastros/formas-pgto': { templateId: 'tpl-cadastros-simples', title: 'Formas de Pagamento', module: null },
    '/cadastros/tipos-invest': { templateId: 'tpl-cadastros-simples', title: 'Tipos de Investimento', module: null },
    '/config/perfil': { templateId: 'tpl-config-perfil', title: 'Perfil do Titular', module: null },
    '/config/dependentes': { templateId: 'tpl-config-dependentes', title: 'Dependentes', module: null },
    '/config/assinatura': { templateId: 'tpl-config-assinatura', title: 'Assinatura', module: null }
  },

  init() {
    // Escutar botão de voltar/avançar do navegador
    window.addEventListener('popstate', () => this.handleRoute());
    
    // Interceptar cliques em links de navegação
    document.body.addEventListener('click', e => {
      if (e.target.matches('[data-link]')) {
        e.preventDefault();
        this.navigateTo(e.target.getAttribute('href'));
      }
    });

    // Roteamento inicial
    this.handleRoute();
  },

  navigateTo(url) {
    history.pushState(null, null, url);
    this.handleRoute();
  },

  handleRoute() {
    const path = window.location.hash.replace('#', '') || '/';
    const route = this.routes[path] || this.routes['/'];
    
    const appContainer = document.getElementById('app');
    
    // Verificação de permissões (Fase 3)
    if (route.module && !appState.hasModuleAccess(route.module)) {
      this.renderTemplate('tpl-upsell', appContainer);
      return;
    }

    this.renderTemplate(route.templateId, appContainer);
    
    // Disparar evento para inicializar scripts específicos da página
    const event = new CustomEvent('routeChanged', { detail: { path, route } });
    document.dispatchEvent(event);
    
    // Atualizar links ativos
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    const activeLink = document.querySelector(`.nav-item[href="#${path}"]`);
    if (activeLink) activeLink.classList.add('active');
  },

  renderTemplate(templateId, container) {
    const template = document.getElementById(templateId);
    if (!template) {
      container.innerHTML = '<h2>Página não encontrada</h2>';
      return;
    }
    
    container.innerHTML = '';
    const clone = template.content.cloneNode(true);
    container.appendChild(clone);
  }
};
