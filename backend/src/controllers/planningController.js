const db = require('../config/db');
const { PESSOAL_PRESET_GROUPS } = require('../utils/pessoalPresetTaxonomy');

const PRESET_GROUP_ORDER = new Map(
  (PESSOAL_PRESET_GROUPS || []).map((g, idx) => [g.grupo.toLowerCase(), idx])
);

const isUuid = (val) =>
  typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val.trim());

const isIsoMonth = (val) =>
  typeof val === 'string' && /^[0-9]{4}-(0[1-9]|1[0-2])$/.test(val.trim());

function currentIsoMonth() {
  return new Date().toISOString().slice(0, 7);
}

function inferNatureFromGroupName(groupName) {
  const lower = String(groupName || '').trim().toLowerCase();
  return lower.startsWith('receita') || lower.includes('receitas') || lower.includes('entradas')
    ? 'receita'
    : 'despesa';
}

function expandMonthRange(startYm, endYm) {
  const [sy, sm] = startYm.split('-').map(Number);
  const [ey, em] = endYm.split('-').map(Number);
  const startTotal = sy * 12 + (sm - 1);
  const endTotal = ey * 12 + (em - 1);
  if (endTotal < startTotal) return [startYm];
  const cappedEnd = Math.min(endTotal, startTotal + 60); // máximo 60 meses por janela
  const out = [];
  for (let m = startTotal; m <= cappedEnd; m++) {
    const year = Math.floor(m / 12);
    const month = (m % 12) + 1;
    out.push(`${year}-${String(month).padStart(2, '0')}`);
  }
  return out;
}

function round2(n) {
  return Number((Number(n) || 0).toFixed(2));
}

function evaluateCategoryExecution(natureza, planejado, executado) {
  const pct = planejado > 0 ? round2((executado / planejado) * 100) : (executado > 0 ? 100 : 0);
  if (natureza === 'receita') {
    if (planejado <= 0 && executado <= 0) return { pct: 0, status: 'neutro' };
    if (planejado <= 0 && executado > 0) return { pct: 100, status: 'extra' };
    if (pct >= 100) return { pct, status: 'superado' };
    if (pct >= 70) return { pct, status: 'em_curso' };
    return { pct, status: 'abaixo' };
  }
  if (planejado <= 0 && executado <= 0) return { pct: 0, status: 'neutro' };
  if (planejado <= 0 && executado > 0) return { pct: 100, status: 'sem_orcamento' };
  if (executado > planejado + 0.009) return { pct, status: 'estourado' };
  if (pct >= 80) return { pct, status: 'atencao' };
  return { pct, status: 'ok' };
}

// GET /api/budget/planning?period=YYYY-MM | ?start=YYYY-MM&end=YYYY-MM | ?period=all [&id_cc=UUID]
exports.getPlanningOverview = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const rawPeriod = typeof req.query?.period === 'string' ? req.query.period.trim() : '';
    const rawStart = typeof req.query?.start === 'string' ? req.query.start.trim() : '';
    const rawEnd = typeof req.query?.end === 'string' ? req.query.end.trim() : '';
    const filterCcId = isUuid(req.query?.id_cc) ? req.query.id_cc.trim() : null;

    let months = [];
    let mode = 'month';

    if (rawPeriod === 'all') {
      mode = 'all';
      const distinctRes = await db.query(
        `SELECT DISTINCT COALESCE(NULLIF(BTRIM(competencia), ''), TO_CHAR(data_vencimento, 'YYYY-MM')) AS ym
         FROM Transacoes
         WHERE id_organizacao = $1
         ORDER BY ym ASC`,
        [organizationId]
      );
      months = distinctRes.rows
        .map((r) => r.ym)
        .filter((ym) => isIsoMonth(ym));
      if (months.length === 0) months = [currentIsoMonth()];
    } else if (isIsoMonth(rawStart) && isIsoMonth(rawEnd)) {
      months = expandMonthRange(rawStart, rawEnd);
      mode = months.length === 1 ? 'month' : 'range';
    } else if (/^[0-9]{4}$/.test(rawPeriod)) {
      months = expandMonthRange(`${rawPeriod}-01`, `${rawPeriod}-12`);
      mode = 'year';
    } else {
      const targetMonth = isIsoMonth(rawPeriod) ? rawPeriod : currentIsoMonth();
      months = [targetMonth];
      mode = 'month';
    }

    const [ccRes, grpRes, catRes, orcRes, txAggRes] = await Promise.all([
      db.query(
        `SELECT id_cc, centro_custo, is_padrao
         FROM Centro_Custo
         WHERE id_organizacao = $1
           AND ($2::uuid IS NULL OR id_cc = $2)
         ORDER BY is_padrao DESC, timestamp_criacao ASC, centro_custo ASC`,
        [organizationId, filterCcId]
      ),
      db.query(
        `SELECT id_grupo, id_cc, grupo
         FROM Grupo
         WHERE id_organizacao = $1
           AND ($2::uuid IS NULL OR id_cc = $2)
         ORDER BY timestamp_criacao ASC, grupo ASC`,
        [organizationId, filterCcId]
      ),
      db.query(
        `SELECT c.id_categoria, c.id_grupo, c.nome_categoria, g.grupo, g.id_cc
         FROM Categoria c
         LEFT JOIN Grupo g ON g.id_grupo = c.id_grupo AND g.id_organizacao = c.id_organizacao
         WHERE c.id_organizacao = $1
           AND ($2::uuid IS NULL OR g.id_cc = $2)
         ORDER BY c.timestamp_criacao ASC, c.nome_categoria ASC`,
        [organizationId, filterCcId]
      ),
      db.query(
        `SELECT id_orcamento, id_categoria, natureza, valor_limite, competencia
         FROM Orcamentos
         WHERE id_organizacao = $1
           AND (competencia IS NULL OR competencia = ANY($2::text[]))`,
        [organizationId, months]
      ),
      db.query(
        `SELECT
           d.id_categoria,
           g.id_cc,
           t.tipo,
           COALESCE(t.transacao_status, 'pago') AS status_tx,
           COALESCE(SUM(t.valor_total), 0)::numeric(15,2) AS total_valor,
           COUNT(*)::int AS qtd
         FROM Transacoes t
         LEFT JOIN Descricao d ON d.id_descricao = t.id_descricao AND d.id_organizacao = t.id_organizacao
         LEFT JOIN Categoria c ON c.id_categoria = d.id_categoria AND c.id_organizacao = t.id_organizacao
         LEFT JOIN Grupo g ON g.id_grupo = c.id_grupo AND g.id_organizacao = t.id_organizacao
         WHERE t.id_organizacao = $1
           AND ($2::text = 'all' OR COALESCE(NULLIF(BTRIM(t.competencia), ''), TO_CHAR(t.data_vencimento, 'YYYY-MM')) = ANY($3::text[]))
           AND ($4::uuid IS NULL OR g.id_cc = $4)
         GROUP BY d.id_categoria, g.id_cc, t.tipo, COALESCE(t.transacao_status, 'pago')`,
        [organizationId, mode, months, filterCcId]
      )
    ]);

    // Ordena grupos respeitando a taxonomia Pessoal 1..7
    const sortedGroups = [...grpRes.rows].sort((a, b) => {
      const oa = PRESET_GROUP_ORDER.get(String(a.grupo || '').trim().toLowerCase());
      const ob = PRESET_GROUP_ORDER.get(String(b.grupo || '').trim().toLowerCase());
      if (oa !== undefined && ob !== undefined) return oa - ob;
      if (oa !== undefined) return -1;
      if (ob !== undefined) return 1;
      return String(a.grupo || '').localeCompare(String(b.grupo || ''), 'pt-BR');
    });

    // Indexa orçamentos base e por competência
    const baseByCat = new Map();
    const monthOverridesByCat = new Map(); // catId -> Map(ym -> row)
    for (const row of orcRes.rows) {
      const entry = {
        id_orcamento: row.id_orcamento,
        natureza: row.natureza,
        valor_limite: round2(row.valor_limite)
      };
      if (row.competencia === null) {
        baseByCat.set(row.id_categoria, entry);
      } else {
        if (!monthOverridesByCat.has(row.id_categoria)) {
          monthOverridesByCat.set(row.id_categoria, new Map());
        }
        monthOverridesByCat.get(row.id_categoria).set(row.competencia, entry);
      }
    }

    // Indexa transações realizadas por categoria (e sem categoria)
    const txByCat = new Map();
    let uncategorizedReceitaPago = 0;
    let uncategorizedReceitaPendente = 0;
    let uncategorizedDespesaPago = 0;
    let uncategorizedDespesaPendente = 0;
    let uncategorizedCount = 0;

    for (const r of txAggRes.rows) {
      const val = round2(r.total_valor);
      const isPaid = r.status_tx === 'pago';
      if (!r.id_categoria) {
        uncategorizedCount += Number(r.qtd || 0);
        if (r.tipo === 'receita') {
          if (isPaid) uncategorizedReceitaPago += val;
          else uncategorizedReceitaPendente += val;
        } else {
          if (isPaid) uncategorizedDespesaPago += val;
          else uncategorizedDespesaPendente += val;
        }
        continue;
      }
      if (!txByCat.has(r.id_categoria)) {
        txByCat.set(r.id_categoria, {
          recPago: 0, recPend: 0, despPago: 0, despPend: 0, qtd: 0
        });
      }
      const bucket = txByCat.get(r.id_categoria);
      bucket.qtd += Number(r.qtd || 0);
      if (r.tipo === 'receita') {
        if (isPaid) bucket.recPago += val;
        else bucket.recPend += val;
      } else {
        if (isPaid) bucket.despPago += val;
        else bucket.despPend += val;
      }
    }

    const alerts = [];
    let totalRecPlan = 0;
    let totalRecPago = round2(uncategorizedReceitaPago);
    let totalRecPend = round2(uncategorizedReceitaPendente);
    let totalDespPlan = 0;
    let totalDespPago = round2(uncategorizedDespesaPago);
    let totalDespPend = round2(uncategorizedDespesaPendente);

    const groupsByCc = new Map();
    const catsByGroup = new Map();
    for (const c of catRes.rows) {
      const gKey = c.id_grupo || '__ungrouped__';
      if (!catsByGroup.has(gKey)) catsByGroup.set(gKey, []);
      catsByGroup.get(gKey).push(c);
    }

    for (const g of sortedGroups) {
      const ccKey = g.id_cc || '__no_cc__';
      if (!groupsByCc.has(ccKey)) groupsByCc.set(ccKey, []);
      groupsByCc.get(ccKey).push(g);
    }

    const buildCategoryNode = (cat, groupName) => {
      const baseEntry = baseByCat.get(cat.id_categoria) || null;
      const monthMap = monthOverridesByCat.get(cat.id_categoria) || null;
      const singleYm = months.length === 1 ? months[0] : null;
      const singleMonthEntry = singleYm && monthMap ? (monthMap.get(singleYm) || null) : null;

      const inferredNature = inferNatureFromGroupName(groupName);
      const natureza = singleMonthEntry?.natureza || baseEntry?.natureza || inferredNature;

      let planejado = 0;
      for (const ym of months) {
        const mEntry = monthMap ? monthMap.get(ym) : undefined;
        if (mEntry !== undefined) {
          planejado += mEntry.valor_limite;
        } else if (baseEntry) {
          planejado += baseEntry.valor_limite;
        }
      }
      planejado = round2(planejado);

      let origem = 'nao_definido';
      if (months.length === 1) {
        if (singleMonthEntry) origem = 'mes';
        else if (baseEntry && baseEntry.valor_limite > 0) origem = 'base';
      } else if (planejado > 0) {
        origem = 'soma_periodo';
      }

      const tx = txByCat.get(cat.id_categoria) || { recPago: 0, recPend: 0, despPago: 0, despPend: 0, qtd: 0 };
      const execPago = round2(natureza === 'receita' ? (tx.recPago - tx.despPago) : (tx.despPago));
      const execPend = round2(natureza === 'receita' ? (tx.recPend - tx.despPend) : (tx.despPend));
      const executado = Math.max(0, round2(
        natureza === 'receita'
          ? (tx.recPago + tx.recPend)
          : (tx.despPago + tx.despPend)
      ));

      // Também contabiliza nos totais gerais exatamente a natureza real de cada lançamento
      totalRecPago = round2(totalRecPago + tx.recPago);
      totalRecPend = round2(totalRecPend + tx.recPend);
      totalDespPago = round2(totalDespPago + tx.despPago);
      totalDespPend = round2(totalDespPend + tx.despPend);

      if (natureza === 'receita') {
        totalRecPlan = round2(totalRecPlan + planejado);
      } else {
        totalDespPlan = round2(totalDespPlan + planejado);
      }

      const desvio = natureza === 'receita'
        ? round2(executado - planejado)
        : round2(planejado - executado);
      const { pct, status } = evaluateCategoryExecution(natureza, planejado, executado);

      if (natureza === 'despesa' && status === 'estourado') {
        alerts.push({
          tipo: 'estourado',
          categoria: cat.nome_categoria,
          grupo: groupName,
          planejado,
          executado,
          excesso: round2(executado - planejado)
        });
      } else if (natureza === 'despesa' && status === 'sem_orcamento') {
        alerts.push({
          tipo: 'sem_orcamento',
          categoria: cat.nome_categoria,
          grupo: groupName,
          planejado: 0,
          executado,
          excesso: executado
        });
      }

      return {
        id_categoria: cat.id_categoria,
        nome_categoria: cat.nome_categoria,
        id_grupo: cat.id_grupo,
        natureza,
        valor_base: baseEntry ? baseEntry.valor_limite : 0,
        valor_mes: singleMonthEntry ? singleMonthEntry.valor_limite : null,
        tem_ajuste_mes: Boolean(singleMonthEntry),
        origem_planejamento: origem,
        planejado,
        executado_pago: Math.max(0, execPago),
        executado_pendente: Math.max(0, execPend),
        executado_total: executado,
        desvio_saldo: desvio,
        percentual: pct,
        status_execucao: status,
        qtd_lancamentos: tx.qtd
      };
    };

    const buildGroupNode = (grp) => {
      const groupNature = inferNatureFromGroupName(grp.grupo);
      const catNodes = (catsByGroup.get(grp.id_grupo) || []).map((c) => buildCategoryNode(c, grp.grupo));
      const planejado = round2(catNodes.reduce((s, c) => s + c.planejado, 0));
      const execPago = round2(catNodes.reduce((s, c) => s + c.executado_pago, 0));
      const execPend = round2(catNodes.reduce((s, c) => s + c.executado_pendente, 0));
      const executado = round2(catNodes.reduce((s, c) => s + c.executado_total, 0));
      const desvio = groupNature === 'receita'
        ? round2(executado - planejado)
        : round2(planejado - executado);
      const { pct, status } = evaluateCategoryExecution(groupNature, planejado, executado);

      return {
        id_grupo: grp.id_grupo,
        id_cc: grp.id_cc,
        grupo: grp.grupo,
        natureza: groupNature,
        planejado,
        executado_pago: execPago,
        executado_pendente: execPend,
        executado_total: executado,
        desvio_saldo: desvio,
        percentual: pct,
        status_execucao: status,
        categorias: catNodes
      };
    };

    const tree = ccRes.rows.map((cc) => {
      const grpNodes = (groupsByCc.get(cc.id_cc) || []).map(buildGroupNode);
      const recPlanCc = round2(grpNodes.filter((g) => g.natureza === 'receita').reduce((s, g) => s + g.planejado, 0));
      const recExecCc = round2(grpNodes.filter((g) => g.natureza === 'receita').reduce((s, g) => s + g.executado_total, 0));
      const despPlanCc = round2(grpNodes.filter((g) => g.natureza === 'despesa').reduce((s, g) => s + g.planejado, 0));
      const despExecCc = round2(grpNodes.filter((g) => g.natureza === 'despesa').reduce((s, g) => s + g.executado_total, 0));
      const { pct, status } = evaluateCategoryExecution('despesa', despPlanCc, despExecCc);

      return {
        id_cc: cc.id_cc,
        centro_custo: cc.centro_custo,
        is_padrao: cc.is_padrao === true,
        receita_planejada: recPlanCc,
        receita_executada: recExecCc,
        despesa_planejada: despPlanCc,
        despesa_executada: despExecCc,
        folga_despesa: round2(despPlanCc - despExecCc),
        percentual_despesa: pct,
        status_execucao: status,
        grupos: grpNodes
      };
    });

    const receitaExecutadaTotal = round2(totalRecPago + totalRecPend);
    const despesaExecutadaTotal = round2(totalDespPago + totalDespPend);
    const margemPlanejada = round2(totalRecPlan - totalDespPlan);
    const resultadoExecutado = round2(receitaExecutadaTotal - despesaExecutadaTotal);
    const folgaOrcamentaria = round2(totalDespPlan - despesaExecutadaTotal);
    const pctDespesaGlobal = totalDespPlan > 0
      ? round2((despesaExecutadaTotal / totalDespPlan) * 100)
      : (despesaExecutadaTotal > 0 ? 100 : 0);
    const pctReceitaGlobal = totalRecPlan > 0
      ? round2((receitaExecutadaTotal / totalRecPlan) * 100)
      : (receitaExecutadaTotal > 0 ? 100 : 0);

    let validacaoPlanejamento = 'equilibrado';
    if (totalRecPlan === 0 && totalDespPlan === 0) {
      validacaoPlanejamento = 'nao_elaborado';
    } else if (totalDespPlan > totalRecPlan + 0.009) {
      validacaoPlanejamento = 'deficit_planejado';
    }

    let validacaoExecucao = 'sem_movimento';
    if (totalDespPlan === 0 && despesaExecutadaTotal > 0) {
      validacaoExecucao = 'gasto_sem_orcamento';
    } else if (totalDespPlan > 0 && despesaExecutadaTotal > totalDespPlan + 0.009) {
      validacaoExecucao = 'estourado';
    } else if (totalDespPlan > 0 && pctDespesaGlobal >= 80) {
      validacaoExecucao = 'atencao';
    } else if (totalDespPlan > 0) {
      validacaoExecucao = 'dentro_do_plano';
    }

    alerts.sort((a, b) => b.excesso - a.excesso);

    return res.json({
      periodo: {
        modo: mode,
        competencia_referencia: months.length === 1 ? months[0] : `${months[0]}..${months[months.length - 1]}`,
        meses: months,
        qtd_meses: months.length,
        id_cc: filterCcId
      },
      resumo: {
        receita_planejada: totalRecPlan,
        receita_executada: receitaExecutadaTotal,
        receita_paga: totalRecPago,
        receita_pendente: totalRecPend,
        percentual_execucao_receita: pctReceitaGlobal,
        despesa_planejada: totalDespPlan,
        despesa_executada: despesaExecutadaTotal,
        despesa_paga: totalDespPago,
        despesa_pendente: totalDespPend,
        percentual_execucao_despesa: pctDespesaGlobal,
        margem_planejada: margemPlanejada,
        resultado_executado: resultadoExecutado,
        folga_orcamentaria: folgaOrcamentaria,
        sem_categoria: {
          receita: round2(uncategorizedReceitaPago + uncategorizedReceitaPendente),
          despesa: round2(uncategorizedDespesaPago + uncategorizedDespesaPendente),
          qtd_lancamentos: uncategorizedCount
        },
        validacao_planejamento: validacaoPlanejamento,
        validacao_execucao: validacaoExecucao,
        qtd_alertas: alerts.length
      },
      alertas: alerts.slice(0, 15),
      arvore: tree
    });
  } catch (error) {
    console.error('Erro ao consolidar planejamento orçamentário:', error);
    return res.status(500).json({ message: 'Erro ao carregar o planejamento orçamentário do período.' });
  }
};

// PUT /api/budget/planning/batch
exports.upsertPlanningBatch = async (req, res) => {
  let client;
  let started = false;
  try {
    const organizationId = req.user.organizationId;
    const userId = req.user.userId;
    const body = req.body || {};

    const escopo = body.escopo === 'base' ? 'base' : 'mes';
    const competencia = escopo === 'mes'
      ? (isIsoMonth(body.competencia) ? body.competencia.trim() : null)
      : null;

    if (escopo === 'mes' && !competencia) {
      return res.status(400).json({ message: 'Informe uma competência válida no formato YYYY-MM para salvar o planejamento do mês.' });
    }

    const rawItems = Array.isArray(body.itens) ? body.itens : [];
    if (rawItems.length === 0 || rawItems.length > 500) {
      return res.status(400).json({ message: 'Envie entre 1 e 500 categorias para atualizar o planejamento.' });
    }

    client = await db.connect();
    await client.query('BEGIN');
    started = true;

    const validCatsRes = await client.query(
      `SELECT c.id_categoria, g.grupo
       FROM Categoria c
       LEFT JOIN Grupo g ON g.id_grupo = c.id_grupo AND g.id_organizacao = c.id_organizacao
       WHERE c.id_organizacao = $1`,
      [organizationId]
    );
    const validCatMap = new Map(validCatsRes.rows.map((r) => [r.id_categoria, r.grupo]));

    let savedCount = 0;
    let clearedCount = 0;

    for (const item of rawItems) {
      const catId = isUuid(item?.id_categoria) ? item.id_categoria.trim() : null;
      if (!catId || !validCatMap.has(catId)) {
        await client.query('ROLLBACK');
        started = false;
        return res.status(400).json({ message: 'Uma ou mais categorias informadas não pertencem a esta organização.' });
      }

      if (escopo === 'mes' && item.limpar_ajuste_mes === true) {
        const del = await client.query(
          'DELETE FROM Orcamentos WHERE id_organizacao = $1 AND id_categoria = $2 AND competencia = $3',
          [organizationId, catId, competencia]
        );
        clearedCount += del.rowCount;
        continue;
      }

      const valor = Number(item?.valor_limite);
      if (!Number.isFinite(valor) || valor < 0 || valor > 999999999.99) {
        await client.query('ROLLBACK');
        started = false;
        return res.status(400).json({ message: 'Informe valores orçamentários numéricos maiores ou iguais a zero.' });
      }

      const defaultNature = inferNatureFromGroupName(validCatMap.get(catId));
      const natureza = ['receita', 'despesa'].includes(item?.natureza) ? item.natureza : defaultNature;
      const valorRounded = round2(valor);

      if (escopo === 'base') {
        if (valorRounded === 0) {
          await client.query(
            'DELETE FROM Orcamentos WHERE id_organizacao = $1 AND id_categoria = $2 AND competencia IS NULL',
            [organizationId, catId]
          );
          clearedCount++;
        } else {
          await client.query(
            `INSERT INTO Orcamentos
               (id_organizacao, usuario_criacao, usuario_atualizacao, id_categoria, natureza, valor_limite, competencia, timestamp_atualizacao)
             VALUES ($1, $2, $2, $3, $4, $5, NULL, CURRENT_TIMESTAMP)
             ON CONFLICT (id_organizacao, id_categoria) WHERE competencia IS NULL
             DO UPDATE SET
               valor_limite = EXCLUDED.valor_limite,
               natureza = EXCLUDED.natureza,
               usuario_atualizacao = EXCLUDED.usuario_atualizacao,
               timestamp_atualizacao = CURRENT_TIMESTAMP`,
            [organizationId, userId, catId, natureza, valorRounded]
          );
          savedCount++;
        }
      } else {
        await client.query(
          `INSERT INTO Orcamentos
             (id_organizacao, usuario_criacao, usuario_atualizacao, id_categoria, natureza, valor_limite, competencia, timestamp_atualizacao)
           VALUES ($1, $2, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
           ON CONFLICT (id_organizacao, id_categoria, competencia) WHERE competencia IS NOT NULL
           DO UPDATE SET
             valor_limite = EXCLUDED.valor_limite,
             natureza = EXCLUDED.natureza,
             usuario_atualizacao = EXCLUDED.usuario_atualizacao,
             timestamp_atualizacao = CURRENT_TIMESTAMP`,
          [organizationId, userId, catId, natureza, valorRounded, competencia]
        );
        savedCount++;
      }
    }

    await client.query('COMMIT');
    started = false;

    return res.json({
      escopo,
      competencia,
      savedCount,
      clearedCount,
      message: escopo === 'base'
        ? `Orçamento Base Mensal atualizado (${savedCount} categoria(s) gravada(s)).`
        : `Planejamento de ${competencia} salvo com sucesso (${savedCount} categoria(s) atualizada(s)).`
    });
  } catch (error) {
    if (started && client) await client.query('ROLLBACK').catch(() => {});
    console.error('Erro ao salvar lote de planejamento:', error);
    return res.status(500).json({ message: 'Não foi possível salvar o planejamento orçamentário.' });
  } finally {
    if (client) client.release();
  }
};

// POST /api/budget/planning/copy
exports.copyPlanningPeriod = async (req, res) => {
  let client;
  let started = false;
  try {
    const organizationId = req.user.organizationId;
    const userId = req.user.userId;
    const origem = typeof req.body?.origem === 'string' ? req.body.origem.trim() : '';
    const destino = typeof req.body?.destino === 'string' ? req.body.destino.trim() : '';

    const origemIsBase = origem === 'base';
    const destinoIsBase = destino === 'base';
    if ((!origemIsBase && !isIsoMonth(origem)) || (!destinoIsBase && !isIsoMonth(destino)) || origem === destino) {
      return res.status(400).json({ message: 'Informe origem e destino válidos (YYYY-MM ou "base") e distintos.' });
    }

    client = await db.connect();
    await client.query('BEGIN');
    started = true;

    // Carrega o planejamento efetivo da origem (se for um mês YYYY-MM, combina ajuste do mês + herança base!)
    let sourceRows = [];
    if (origemIsBase) {
      const r = await client.query(
        'SELECT id_categoria, natureza, valor_limite FROM Orcamentos WHERE id_organizacao = $1 AND competencia IS NULL AND valor_limite > 0',
        [organizationId]
      );
      sourceRows = r.rows;
    } else {
      const r = await client.query(
        `SELECT DISTINCT ON (id_categoria)
           id_categoria, natureza, valor_limite
         FROM Orcamentos
         WHERE id_organizacao = $1
           AND (competencia = $2 OR competencia IS NULL)
         ORDER BY id_categoria, (competencia IS NULL) ASC`,
        [organizationId, origem]
      );
      sourceRows = r.rows.filter((x) => Number(x.valor_limite) > 0);
    }

    if (sourceRows.length === 0) {
      await client.query('ROLLBACK');
      started = false;
      return res.status(404).json({ message: 'Não há valores planejados na origem selecionada para copiar.' });
    }

    for (const row of sourceRows) {
      if (destinoIsBase) {
        await client.query(
          `INSERT INTO Orcamentos
             (id_organizacao, usuario_criacao, usuario_atualizacao, id_categoria, natureza, valor_limite, competencia, timestamp_atualizacao)
           VALUES ($1, $2, $2, $3, $4, $5, NULL, CURRENT_TIMESTAMP)
           ON CONFLICT (id_organizacao, id_categoria) WHERE competencia IS NULL
           DO UPDATE SET
             valor_limite = EXCLUDED.valor_limite,
             natureza = EXCLUDED.natureza,
             usuario_atualizacao = EXCLUDED.usuario_atualizacao,
             timestamp_atualizacao = CURRENT_TIMESTAMP`,
          [organizationId, userId, row.id_categoria, row.natureza, row.valor_limite]
        );
      } else {
        await client.query(
          `INSERT INTO Orcamentos
             (id_organizacao, usuario_criacao, usuario_atualizacao, id_categoria, natureza, valor_limite, competencia, timestamp_atualizacao)
           VALUES ($1, $2, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
           ON CONFLICT (id_organizacao, id_categoria, competencia) WHERE competencia IS NOT NULL
           DO UPDATE SET
             valor_limite = EXCLUDED.valor_limite,
             natureza = EXCLUDED.natureza,
             usuario_atualizacao = EXCLUDED.usuario_atualizacao,
             timestamp_atualizacao = CURRENT_TIMESTAMP`,
          [organizationId, userId, row.id_categoria, row.natureza, row.valor_limite, destino]
        );
      }
    }

    await client.query('COMMIT');
    started = false;

    return res.json({
      copiedCount: sourceRows.length,
      origem,
      destino,
      message: `${sourceRows.length} categoria(s) copiada(s) de ${origem === 'base' ? 'Base Mensal' : origem} para ${destino === 'base' ? 'Base Mensal' : destino}.`
    });
  } catch (error) {
    if (started && client) await client.query('ROLLBACK').catch(() => {});
    console.error('Erro ao copiar planejamento entre períodos:', error);
    return res.status(500).json({ message: 'Erro ao copiar planejamento entre períodos.' });
  } finally {
    if (client) client.release();
  }
};
