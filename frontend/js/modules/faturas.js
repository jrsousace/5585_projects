// faturas.js - Módulo de Faturas e Documentos Importados (OCR / OFX / CSV)

const DOC_TYPE_LABELS = {
  cartao: '💳 Fatura de Cartão',
  nota_fiscal: '🧾 Nota / Cupom Fiscal',
  consumo: '⚡ Conta de Consumo',
  extrato: '🏦 Extrato Bancário',
  contracheque: '💼 Contracheque'
};

document.addEventListener('routeChanged', (e) => {
  const { path } = e.detail;
  if (path === '/faturas' && appState.hasModuleAccess('premium')) {
    initFaturasView();
  }
});

async function initFaturasView() {
  const tbody = document.getElementById('lista-faturas');
  if (!tbody) return;

  let docs = [];
  try {
    docs = await appState.fetchFaturas();
  } catch (err) {
    console.error('Erro ao carregar faturas/documentos importados:', err);
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Erro ao carregar documentos importados.</td></tr>';
    return;
  }

  tbody.replaceChildren();
  if (!Array.isArray(docs) || docs.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Nenhum documento importado ainda. Clique em "Importar Documento (OCR / OFX / CSV)" para começar.</td></tr>';
    return;
  }

  const fragment = document.createDocumentFragment();
  docs.forEach((d) => {
    const tr = document.createElement('tr');
    tr.className = 'sheet-row-categoria';

    const docId = d.id_documento || d.id;
    const vencStr = d.data_vencimento || d.vencimento;
    const tdVenc = document.createElement('td');
    const strongVenc = document.createElement('strong');
    strongVenc.textContent = vencStr
      ? new Date(vencStr).toLocaleDateString('pt-BR', { timeZone: 'UTC' })
      : '-';
    tdVenc.appendChild(strongVenc);

    const tdRef = document.createElement('td');
    const divEmissor = document.createElement('div');
    divEmissor.style.fontWeight = '600';
    divEmissor.textContent = d.emissor || d.referencia || d.nome_arquivo || 'Documento';
    const smallMeta = document.createElement('small');
    smallMeta.className = 'text-muted';
    smallMeta.textContent = `${DOC_TYPE_LABELS[d.tipo_documento] || 'Documento'} · ${d.nome_arquivo || ''} (${d.motor_ocr || 'OCR'})`;
    tdRef.append(divEmissor, smallMeta);

    const tdOrigem = document.createElement('td');
    tdOrigem.style.fontSize = '0.84rem';
    if (d.nome_cartao) {
      const mod = d.modalidade_cartao === 'debito' ? 'Débito' : 'Crédito';
      tdOrigem.textContent = `💳 ${d.nome_cartao}${d.cartao_ultimos_digitos ? ' •••• ' + d.cartao_ultimos_digitos : ''} (${mod})`;
    } else if (d.nome_conta) {
      tdOrigem.textContent = `🏦 ${d.nome_conta}`;
    } else {
      tdOrigem.className = 'text-muted';
      tdOrigem.textContent = '—';
    }

    const tdQtd = document.createElement('td');
    tdQtd.style.textAlign = 'center';
    tdQtd.textContent = String(d.qtd_itens ?? '-');

    const tdVal = document.createElement('td');
    tdVal.style.fontWeight = '600';
    const val = Number(d.valor_total_importado ?? d.valor ?? 0);
    tdVal.textContent = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

    const tdStatus = document.createElement('td');
    const st = d.status_documento || d.status || 'importado';
    const pill = document.createElement('span');
    pill.className = 'sheet-level-pill ' + (st === 'pago' || st === 'Paga' ? 'sheet-level-cc' : 'sheet-level-grupo');
    pill.textContent = st === 'pago' ? 'Liquidado' : (st === 'importado' ? 'Em Fatura / Aberto' : st);
    tdStatus.appendChild(pill);

    const tdAct = document.createElement('td');
    const divAct = document.createElement('div');
    divAct.className = 'sheet-actions';

    const btnVer = document.createElement('button');
    btnVer.type = 'button';
    btnVer.className = 'btn btn-outline sheet-btn-inline';
    btnVer.dataset.action = 'ver-itens-fatura';
    btnVer.dataset.id = docId;
    btnVer.title = 'Ver lançamentos deste documento';
    btnVer.textContent = '🔍 Itens';

    const btnEstornar = document.createElement('button');
    btnEstornar.type = 'button';
    btnEstornar.className = 'btn btn-outline sheet-btn-inline';
    btnEstornar.style.color = 'var(--error-color)';
    btnEstornar.dataset.action = 'estornar-fatura';
    btnEstornar.dataset.id = docId;
    btnEstornar.title = 'Estornar e excluir todos os lançamentos deste lote';
    btnEstornar.textContent = '↩️ Estornar';

    divAct.append(btnVer, btnEstornar);
    tdAct.appendChild(divAct);

    tr.append(tdVenc, tdRef, tdOrigem, tdQtd, tdVal, tdStatus, tdAct);
    fragment.appendChild(tr);
  });

  tbody.appendChild(fragment);
}
