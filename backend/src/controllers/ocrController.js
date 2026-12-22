const crypto = require('crypto');
const db = require('../config/db');

const MAX_BINARY_BYTES = 8 * 1024 * 1024; // 8 MB
const VALID_DOC_TYPES = new Set(['cartao', 'consumo', 'nota_fiscal', 'extrato', 'contracheque']);
const VISION_MIMES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);

const isUuid = (val) =>
  typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val.trim());

const optionalUuid = (val) => (isUuid(val) ? val.trim() : null);

let customGeminiFetcher = null;
exports._setGeminiFetcherForTests = (fn) => {
  customGeminiFetcher = typeof fn === 'function' ? fn : null;
};

const KEYWORD_CATEGORY_RULES = [
  { pattern: /\b(salario|pro[\s-]?labore|vencimento\s+basico|adiantamento\s+salarial|13o?\s+salario)\b/i, target: 'Salário / Pró-labore' },
  { pattern: /\b(dividendo|jcp|rendimento|cdi|selic)\b/i, target: 'Rendimentos de Investimentos / Dividendos' },
  { pattern: /\b(reembolso|restituicao|estorno)\b/i, target: 'Reembolsos e Restituições' },
  { pattern: /\b(inss|irrf|imposto|darf|carne[\s-]?leao)\b/i, target: 'Impostos (IRPF / Carnê-Leão)' },
  { pattern: /\b(uber|99app|99\s*\*|99\s+pop|cabify|indrive)\b/i, target: 'Transporte por Aplicativo (Uber / 99)' },
  { pattern: /\b(posto|ipiranga|shell|petrobras|ale\s+comb|combustivel|gasolina|etanol)\b/i, target: 'Combustível' },
  { pattern: /\b(sem\s+parar|veloe|conectcar|pedagio|estacionamento|estapar)\b/i, target: 'Estacionamento e Pedágio' },
  { pattern: /\b(ifood|rappi|ze\s+delivery|aiqfome)\b/i, target: 'Delivery / iFood' },
  { pattern: /\b(restaurante|bar\s+|lanchonete|outback|madero|mc\s*donalds|burger\s*king|habibs)\b/i, target: 'Restaurantes e Bares' },
  { pattern: /\b(supermercado|mercado|atacadao|assai|carrefour|pao\s+de\s+acucar|extra|dia\s+%|mateus|guanabara)\b/i, target: 'Supermercado / Mercearia' },
  { pattern: /\b(padaria|panificadora|cafe|cafeteria)\b/i, target: 'Padaria e Lanches Rápidos' },
  { pattern: /\b(acougue|hortifruti|sacolao|feira)\b/i, target: 'Açougue / Feira / Hortifrúti' },
  { pattern: /\b(farmacia|drogaria|droga\s*raia|drogasil|pague\s+menos|panvel|ultrafarma)\b/i, target: 'Farmácia e Medicamentos' },
  { pattern: /\b(enel|energia|cpfl|cemig|copel|celesc|equatorial|coelce|light|neoenergia)\b/i, target: 'Energia Elétrica' },
  { pattern: /\b(sabesp|cagece|copasa|sanepar|embasa|cedae|saneamento|agua)\b/i, target: 'Água e Saneamento' },
  { pattern: /\b(comgas|ultragaz|supergasbras|liquigas|botijao)\b/i, target: 'Gás' },
  { pattern: /\b(vivo|claro|tim\s+|oi\s+fibra|algar|brisanet|internet)\b/i, target: 'Internet e Telefonia Fixa' },
  { pattern: /\b(condominio)\b/i, target: 'Condomínio' },
  { pattern: /\b(aluguel|quinto\s*andar)\b/i, target: 'Aluguel / Financiamento Imobiliário' },
  { pattern: /\b(unimed|hapvida|amil|bradesco\s+saude|sulamerica|odontoprev|plano\s+de\s+saude)\b/i, target: 'Plano de Saúde / Odontológico' },
  { pattern: /\b(netflix|spotify|amazon\s+prime|aws|google\s+one|icloud|youtube|disney|hbo|max|smart\s*fit|academia|chatgpt)\b/i, target: 'Mensalidades e Assinaturas (Streaming, Nuvem, Academia)' },
  { pattern: /\b(petz|cobasi|petlove|veterinari|racao)\b/i, target: 'Pets (Ração, Veterinário, Banho e Tosa)' },
  { pattern: /\b(tarifa|anuidade|iof)\b/i, target: 'Tarifas Bancárias e Anuidades' },
  { pattern: /\b(juros|multa\s+atraso|encargos)\b/i, target: 'Juros e Multas por Atraso' }
];

function matchCategoryId(suggestedName, description, tipo, categories) {
  if (!Array.isArray(categories) || categories.length === 0) return null;
  const byLower = new Map(categories.map((c) => [String(c.nome_categoria || '').trim().toLowerCase(), c.id_categoria]));

  if (suggestedName) {
    const exact = byLower.get(String(suggestedName).trim().toLowerCase());
    if (exact) return exact;
    const partial = categories.find((c) =>
      String(c.nome_categoria || '').toLowerCase().includes(String(suggestedName).trim().toLowerCase()) ||
      String(suggestedName).trim().toLowerCase().includes(String(c.nome_categoria || '').toLowerCase())
    );
    if (partial) return partial.id_categoria;
  }

  const desc = String(description || '');
  for (const rule of KEYWORD_CATEGORY_RULES) {
    if (rule.pattern.test(desc)) {
      const hit = byLower.get(rule.target.toLowerCase());
      if (hit) return hit;
    }
  }

  if (tipo === 'receita') {
    return byLower.get('outras receitas') || byLower.get('salário / pró-labore') || categories[0].id_categoria;
  }
  return byLower.get('supermercado / mercearia') || categories[0].id_categoria;
}

function normalizeIsoDate(rawDate, fallbackDate) {
  if (typeof rawDate === 'string') {
    const trimmed = rawDate.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const br = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (br) return `${br[3]}-${br[2]}-${br[1]}`;
    const brShort = trimmed.match(/^(\d{2})\/(\d{2})$/);
    if (brShort) {
      const year = (fallbackDate || new Date().toISOString().slice(0, 10)).slice(0, 4);
      return `${year}-${brShort[2]}-${brShort[1]}`;
    }
    const ofx = trimmed.match(/^(\d{4})(\d{2})(\d{2})/);
    if (ofx) return `${ofx[1]}-${ofx[2]}-${ofx[3]}`;
  }
  return fallbackDate || new Date().toISOString().slice(0, 10);
}

function parseOfxContent(text) {
  const items = [];
  const blocks = text.split(/<STMTTRN>/i).slice(1);
  for (const rawBlock of blocks) {
    const block = rawBlock.split(/<\/STMTTRN>/i)[0] || rawBlock;
    const getTag = (tag) => {
      const m = block.match(new RegExp(`<${tag}>([^<\\r\\n]+)`, 'i'));
      return m ? m[1].trim() : '';
    };
    const dt = normalizeIsoDate(getTag('DTPOSTED'));
    const amtRaw = parseFloat(getTag('TRNAMT').replace(',', '.'));
    if (!Number.isFinite(amtRaw) || amtRaw === 0) continue;
    const memo = getTag('MEMO') || getTag('NAME') || 'Lançamento OFX';
    items.push({
      data: dt,
      descricao: memo.slice(0, 160),
      valor: Math.abs(Number(amtRaw.toFixed(2))),
      tipo: amtRaw < 0 ? 'despesa' : 'receita',
      categoria_sugerida: null,
      parcela_atual: 1,
      total_parcelas: 1,
      confianca: 1.0,
      incluir: true
    });
  }
  const orgMatch = text.match(/<ORG>([^<\r\n]+)/i);
  return {
    emissor: orgMatch ? orgMatch[1].trim() : 'Extrato Bancário (OFX)',
    data_vencimento: items[0]?.data || new Date().toISOString().slice(0, 10),
    valor_total_documento: null,
    ultimos_digitos_cartao: null,
    itens: items
  };
}

function parseCsvContent(text, docType) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return { emissor: 'Arquivo CSV', data_vencimento: null, valor_total_documento: null, ultimos_digitos_cartao: null, itens: [] };

  const sep = lines[0].includes(';') ? ';' : ',';
  const headers = lines[0].split(sep).map((h) => h.replace(/^"|"$/g, '').trim().toLowerCase());
  const dateIdx = headers.findIndex((h) => /data|date|venc/.test(h));
  const descIdx = headers.findIndex((h) => /desc|hist|estabelecimento|titulo|lancamento|memo|nome/.test(h));
  const valIdx = headers.findIndex((h) => /valor|amount|quantia|total/.test(h));

  const dCol = dateIdx >= 0 ? dateIdx : 0;
  const sCol = descIdx >= 0 ? descIdx : 1;
  const vCol = valIdx >= 0 ? valIdx : Math.min(2, headers.length - 1);

  const items = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(sep).map((c) => c.replace(/^"|"$/g, '').trim());
    if (cols.length < 2) continue;
    let rawVal = cols[vCol] || '';
    if (rawVal.includes(',') && rawVal.includes('.')) {
      rawVal = rawVal.lastIndexOf(',') > rawVal.lastIndexOf('.')
        ? rawVal.replace(/\./g, '').replace(',', '.')
        : rawVal.replace(/,/g, '');
    } else if (rawVal.includes(',')) {
      rawVal = rawVal.replace(',', '.');
    }
    const num = parseFloat(rawVal.replace(/[^\d.-]/g, ''));
    if (!Number.isFinite(num) || num === 0) continue;

    const isCardStatement = docType === 'cartao';
    const tipo = isCardStatement
      ? (num < 0 ? 'receita' : 'despesa')
      : (num < 0 ? 'despesa' : 'receita');

    items.push({
      data: normalizeIsoDate(cols[dCol]),
      descricao: (cols[sCol] || 'Lançamento CSV').slice(0, 160),
      valor: Math.abs(Number(num.toFixed(2))),
      tipo,
      categoria_sugerida: null,
      parcela_atual: 1,
      total_parcelas: 1,
      confianca: 0.98,
      incluir: !(isCardStatement && /pagamento\s+(de\s+)?fatura|pagamento\s+recebido/i.test(cols[sCol] || ''))
    });
  }

  return {
    emissor: isCardCsv(docType) ? 'Fatura Importada (CSV)' : 'Extrato Importado (CSV)',
    data_vencimento: items[0]?.data || new Date().toISOString().slice(0, 10),
    valor_total_documento: null,
    ultimos_digitos_cartao: null,
    itens: items
  };
}

function isCardCsv(docType) {
  return docType === 'cartao';
}

async function callGeminiVision({ apiKey, model, mimeType, base64Data, docType, categoryNames, cardsSummary }) {
  const docInstructions = {
    cartao: 'Trata-se de uma FATURA DE CARTÃO DE CRÉDITO. Extraia o banco/emissor, data de vencimento da fatura, valor total da fatura, os 4 últimos dígitos do cartão (se visível) e cada compra individual. Se houver linha de "Pagamento da fatura anterior / crédito de pagamento", marque incluir=false nessa linha para evitar duplicidade.',
    consumo: 'Trata-se de uma CONTA DE CONSUMO (luz, água, gás, internet, condomínio). Extraia a concessionária/emissor, data de vencimento, valor total a pagar e gere 1 lançamento principal (ou itens separados caso seja boleto detalhado de condomínio).',
    nota_fiscal: 'Trata-se de uma NOTA FISCAL ou CUPOM FISCAL de compra. Extraia o estabelecimento como emissor, a data da compra e os itens comprados (ou o lançamento consolidado caso os itens sejam ilegíveis), todos como despesa.',
    extrato: 'Trata-se de um EXTRATO BANCÁRIO. Extraia cada movimentação: saídas/débitos/PIX enviados como tipo="despesa" e entradas/créditos/PIX recebidos como tipo="receita", sempre com valor positivo.',
    contracheque: 'Trata-se de um CONTRACHEQUE / HOLERITE. Extraia cada rubrica de provento/salário como tipo="receita" e cada rubrica de desconto (INSS, IRRF, plano de saúde, vale, pensão) como tipo="despesa", sempre com valor positivo. Ignore linhas de totais/líquido resumo para não somar dobrado.'
  };

  const prompt = [
    'Você é um extrator contábil de alta precisão para um sistema brasileiro de finanças domésticas.',
    docInstructions[docType] || docInstructions.nota_fiscal,
    `Data atual de referência (caso o documento mostre apenas DD/MM sem ano): ${new Date().toISOString().slice(0, 10)}.`,
    `Categorias disponíveis na conta do usuário (escolha SEMPRE o nome exato mais adequado desta lista para categoria_sugerida): ${JSON.stringify(categoryNames)}.`,
    cardsSummary.length > 0
      ? `Cartões cadastrados do usuário (para ajudar a identificar ultimos_digitos_cartao): ${JSON.stringify(cardsSummary)}.`
      : '',
    'Retorne exclusivamente o JSON estruturado solicitado, com datas no formato YYYY-MM-DD e valores numéricos positivos em reais (ex: 145.20).'
  ].filter(Boolean).join('\n\n');

  const requestBody = {
    contents: [
      {
        role: 'user',
        parts: [
          { text: prompt },
          {
            inline_data: {
              mime_type: mimeType,
              data: base64Data
            }
          }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          emissor: { type: 'STRING' },
          data_vencimento: { type: 'STRING' },
          competencia: { type: 'STRING' },
          valor_total_documento: { type: 'NUMBER', nullable: true },
          ultimos_digitos_cartao: { type: 'STRING', nullable: true },
          itens: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                data: { type: 'STRING' },
                descricao: { type: 'STRING' },
                valor: { type: 'NUMBER' },
                tipo: { type: 'STRING', enum: ['despesa', 'receita'] },
                categoria_sugerida: { type: 'STRING', nullable: true },
                parcela_atual: { type: 'INTEGER', nullable: true },
                total_parcelas: { type: 'INTEGER', nullable: true },
                confianca: { type: 'NUMBER' },
                incluir: { type: 'BOOLEAN' }
              },
              required: ['data', 'descricao', 'valor', 'tipo', 'confianca', 'incluir']
            }
          }
        },
        required: ['emissor', 'itens']
      }
    }
  };

  if (customGeminiFetcher) {
    const customParsed = await customGeminiFetcher({ model, mimeType, docType, requestBody });
    return { parsed: customParsed, usedModel: model };
  }

  const candidateModels = [model];
  if (!candidateModels.includes('gemini-3.5-flash-lite')) candidateModels.push('gemini-3.5-flash-lite');
  if (!candidateModels.includes('gemini-flash-lite-latest')) candidateModels.push('gemini-flash-lite-latest');

  let response = null;
  let usedModel = model;
  for (let idx = 0; idx < candidateModels.length; idx++) {
    const candidate = candidateModels[idx];
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(candidate)}:generateContent`;
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(45000)
    });
    usedModel = candidate;
    if (response.status !== 404 || idx === candidateModels.length - 1) {
      break;
    }
  }

  if (!response.ok) {
    const errPayload = await response.json().catch(() => ({}));
    const upstreamMsg = errPayload?.error?.message || `HTTP ${response.status}`;
    const err = new Error(`Falha na leitura pelo Gemini API: ${upstreamMsg}`);
    err.statusCode = response.status === 429 ? 429 : 502;
    throw err;
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    const err = new Error('O motor Gemini não retornou dados estruturados para este arquivo.');
    err.statusCode = 422;
    throw err;
  }

  return { parsed: JSON.parse(rawText), usedModel };
}

// POST /api/budget/ocr/extract
exports.extractDocument = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const isMaster = req.user.accessRole === 'master';
    const body = req.body || {};

    const tipoDocumento = typeof body.tipo_documento === 'string' && VALID_DOC_TYPES.has(body.tipo_documento)
      ? body.tipo_documento
      : null;
    const nomeArquivo = typeof body.nome_arquivo === 'string' && body.nome_arquivo.trim()
      ? body.nome_arquivo.trim().slice(0, 255)
      : 'documento';
    const mimeTypeRaw = typeof body.mime_type === 'string' ? body.mime_type.trim().toLowerCase() : '';
    const base64Raw = typeof body.base64_data === 'string'
      ? body.base64_data.replace(/^data:[^;]+;base64,/, '').trim()
      : '';

    if (!tipoDocumento || !base64Raw) {
      return res.status(400).json({ message: 'Envie o arquivo e selecione o tipo de documento.' });
    }

    const buffer = Buffer.from(base64Raw, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_BINARY_BYTES) {
      return res.status(400).json({ message: 'O arquivo deve ter no máximo 8 MB.' });
    }

    // 1. Verificação Anti-Duplicidade (SHA-256) ANTES de gastar chamada da API Gemini
    const hashSha256 = crypto.createHash('sha256').update(buffer).digest('hex');
    const duplicateCheck = await db.query(
      `SELECT id_documento, nome_arquivo, emissor, valor_total_importado, timestamp_criacao
       FROM Documentos_Importados
       WHERE id_organizacao = $1 AND hash_sha256 = $2 AND status_documento <> 'estornado'
       LIMIT 1`,
      [organizationId, hashSha256]
    );
    if (duplicateCheck.rowCount > 0) {
      const dup = duplicateCheck.rows[0];
      const dtFmt = new Date(dup.timestamp_criacao).toLocaleDateString('pt-BR');
      return res.status(409).json({
        code: 'DUPLICATE_DOCUMENT',
        existingDocument: dup,
        message: `Este arquivo já foi importado em ${dtFmt} (${dup.emissor || dup.nome_arquivo}). Estorne o lote anterior em "Faturas" caso deseje reimportá-lo.`
      });
    }

    const lowerExt = nomeArquivo.toLowerCase();
    const isOfx = lowerExt.endsWith('.ofx') || mimeTypeRaw.includes('ofx');
    const isCsv = lowerExt.endsWith('.csv') || mimeTypeRaw === 'text/csv';

    let resolvedMime = mimeTypeRaw;
    if (!isOfx && !isCsv) {
      if (lowerExt.endsWith('.pdf')) resolvedMime = 'application/pdf';
      else if (lowerExt.endsWith('.png')) resolvedMime = 'image/png';
      else if (lowerExt.endsWith('.webp')) resolvedMime = 'image/webp';
      else if (lowerExt.endsWith('.jpg') || lowerExt.endsWith('.jpeg')) resolvedMime = 'image/jpeg';
      if (!VISION_MIMES.has(resolvedMime)) {
        return res.status(400).json({
          message: 'Formato não suportado. Envie PDF, JPG, PNG, WEBP, OFX ou CSV.'
        });
      }
    }

    // 2. Carrega categorias e cartões da organização para pré-classificação contextual
    const [catsRes, cardsRes, accountsRes] = await Promise.all([
      db.query(
        `SELECT c.id_categoria, c.nome_categoria, g.grupo
         FROM Categoria c
         LEFT JOIN Grupo g ON g.id_grupo = c.id_grupo AND g.id_organizacao = c.id_organizacao
         WHERE c.id_organizacao = $1
         ORDER BY c.timestamp_criacao ASC, c.nome_categoria ASC`,
        [organizationId]
      ),
      db.query(
        `SELECT id_cartao, id_conta, nome_cartao, bandeira, ultimos_digitos, modalidade
         FROM Cartao
         WHERE id_organizacao = $1 AND ativo = TRUE`,
        [organizationId]
      ),
      db.query(
        `SELECT id_conta, conta, tipo_conta, is_padrao
         FROM Conta
         WHERE id_organizacao = $1
         ORDER BY is_padrao DESC, timestamp_criacao ASC`,
        [organizationId]
      )
    ]);

    let rawExtraction;
    let motorOcr;

    if (isOfx) {
      motorOcr = 'parser-ofx-local';
      rawExtraction = parseOfxContent(buffer.toString('utf8'));
    } else if (isCsv) {
      motorOcr = 'parser-csv-local';
      rawExtraction = parseCsvContent(buffer.toString('utf8'), tipoDocumento);
    } else {
      const apiKey = (process.env.GEMINI_OCR_API_KEY || process.env.GEMINI_API_KEY || '').trim();
      const model = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
      if (!apiKey && !customGeminiFetcher) {
        return res.status(503).json({
          code: 'GEMINI_KEY_MISSING',
          message: 'Chave GEMINI_API_KEY ainda não configurada no servidor. Adicione GEMINI_API_KEY no backend/.env (ou envie um arquivo .OFX / .CSV para importação imediata sem IA).'
        });
      }

      // 3. Cota mensal de segurança de custo
      const monthlyLimit = isMaster
        ? Number(process.env.OCR_MASTER_MONTHLY_LIMIT || 500)
        : Number(process.env.OCR_PRO_MONTHLY_LIMIT || 60);
      const quotaRes = await db.query(
        `SELECT COUNT(*)::int AS used
         FROM Documentos_Importados
         WHERE id_organizacao = $1
           AND motor_ocr LIKE 'gemini%'
           AND timestamp_criacao >= date_trunc('month', CURRENT_TIMESTAMP)`,
        [organizationId]
      );
      if (quotaRes.rows[0].used >= monthlyLimit) {
        return res.status(429).json({
          message: `Limite mensal de ${monthlyLimit} leituras por IA atingido nesta organização.`
        });
      }

      const visionOut = await callGeminiVision({
        apiKey,
        model,
        mimeType: resolvedMime,
        base64Data: base64Raw,
        docType: tipoDocumento,
        categoryNames: catsRes.rows.map((c) => c.nome_categoria),
        cardsSummary: cardsRes.rows.map((k) => ({
          nome: k.nome_cartao,
          bandeira: k.bandeira,
          final: k.ultimos_digitos
        }))
      });
      rawExtraction = visionOut.parsed;
      motorOcr = String(visionOut.usedModel || model).slice(0, 40);
    }

    const fallbackDate = normalizeIsoDate(rawExtraction?.data_vencimento);
    const items = (Array.isArray(rawExtraction?.itens) ? rawExtraction.itens : [])
      .filter((it) => it && Number(it.valor) > 0)
      .map((it, idx) => {
        const tipo = it.tipo === 'receita' ? 'receita' : 'despesa';
        const valor = Math.abs(Number(Number(it.valor).toFixed(2)));
        const idCategoria = matchCategoryId(it.categoria_sugerida, it.descricao, tipo, catsRes.rows);
        return {
          temp_id: `ocr-item-${idx + 1}`,
          incluir: it.incluir !== false,
          data_vencimento: normalizeIsoDate(it.data, fallbackDate),
          descricao: String(it.descricao || 'Item extraído').trim().slice(0, 200),
          valor_total: valor,
          tipo,
          id_categoria: idCategoria,
          categoria_sugerida: it.categoria_sugerida || null,
          parcela_atual: Number.isInteger(Number(it.parcela_atual)) && Number(it.parcela_atual) > 0 ? Number(it.parcela_atual) : 1,
          total_parcelas: Number.isInteger(Number(it.total_parcelas)) && Number(it.total_parcelas) > 0 ? Number(it.total_parcelas) : 1,
          confianca: Number.isFinite(Number(it.confianca)) ? Math.max(0, Math.min(1, Number(it.confianca))) : 0.9
        };
      });

    if (items.length === 0) {
      return res.status(422).json({
        message: 'Nenhum lançamento financeiro válido foi identificado neste documento. Verifique a nitidez do arquivo.'
      });
    }

    // Sugere automaticamente o cartão pelo final de 4 dígitos (quando for fatura de cartão) ou a conta padrão
    let suggestedCardId = null;
    let suggestedAccountId = null;
    let suggestedModality = null;

    const detectedLast4 = String(rawExtraction?.ultimos_digitos_cartao || '').replace(/\D/g, '').slice(-4);
    if (tipoDocumento === 'cartao') {
      const matchedCard = (detectedLast4 && cardsRes.rows.find((k) => k.ultimos_digitos === detectedLast4))
        || cardsRes.rows.find((k) => k.modalidade === 'credito' || k.modalidade === 'multiplo')
        || null;
      if (matchedCard) {
        suggestedCardId = matchedCard.id_cartao;
        suggestedAccountId = matchedCard.id_conta;
        suggestedModality = 'credito';
      }
    }
    if (!suggestedCardId && accountsRes.rows.length > 0) {
      const nonCash = accountsRes.rows.find((a) => a.tipo_conta !== 'dinheiro');
      const defAcc = accountsRes.rows.find((a) => a.is_padrao) || accountsRes.rows[0];
      suggestedAccountId = (tipoDocumento === 'extrato' || tipoDocumento === 'contracheque') && nonCash
        ? nonCash.id_conta
        : defAcc.id_conta;
    }

    const somaIncluida = Number(
      items.filter((i) => i.incluir).reduce((acc, i) => acc + (i.tipo === 'receita' ? -i.valor_total : i.valor_total), 0).toFixed(2)
    );
    const somaAbsoluta = Number(
      items.filter((i) => i.incluir).reduce((acc, i) => acc + i.valor_total, 0).toFixed(2)
    );
    const totalDeclarado = rawExtraction?.valor_total_documento != null && Number.isFinite(Number(rawExtraction.valor_total_documento))
      ? Number(Number(rawExtraction.valor_total_documento).toFixed(2))
      : null;

    return res.json({
      tipo_documento: tipoDocumento,
      nome_arquivo: nomeArquivo,
      hash_sha256: hashSha256,
      motor_ocr: motorOcr,
      emissor: String(rawExtraction?.emissor || nomeArquivo).trim().slice(0, 160),
      data_vencimento: fallbackDate,
      competencia: (rawExtraction?.competencia && /^\d{4}-\d{2}$/.test(rawExtraction.competencia))
        ? rawExtraction.competencia
        : fallbackDate.slice(0, 7),
      valor_total_declarado: totalDeclarado,
      soma_itens_incluidos: tipoDocumento === 'cartao' ? somaIncluida : somaAbsoluta,
      ultimos_digitos_cartao: detectedLast4 || null,
      sugestao_destino: {
        id_conta: suggestedAccountId,
        id_cartao: suggestedCardId,
        modalidade_cartao: suggestedModality,
        transacao_status: tipoDocumento === 'cartao' ? 'pendente' : 'pago'
      },
      itens: items
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error('Erro na extração OCR:', error);
    return res.status(500).json({ message: 'Não foi possível processar o documento enviado.' });
  }
};

// POST /api/budget/ocr/commit
exports.commitDocument = async (req, res) => {
  let client;
  let started = false;
  try {
    const organizationId = req.user.organizationId;
    const userId = req.user.userId;
    const body = req.body || {};

    const tipoDocumento = typeof body.tipo_documento === 'string' && VALID_DOC_TYPES.has(body.tipo_documento)
      ? body.tipo_documento
      : null;
    const nomeArquivo = typeof body.nome_arquivo === 'string' && body.nome_arquivo.trim()
      ? body.nome_arquivo.trim().slice(0, 255)
      : null;
    const hashSha256 = typeof body.hash_sha256 === 'string' && /^[a-f0-9]{64}$/i.test(body.hash_sha256.trim())
      ? body.hash_sha256.trim().toLowerCase()
      : null;
    const emissor = typeof body.emissor === 'string' && body.emissor.trim()
      ? body.emissor.trim().slice(0, 160)
      : nomeArquivo;
    const dataVencimentoDoc = typeof body.data_vencimento === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.data_vencimento)
      ? body.data_vencimento
      : new Date().toISOString().slice(0, 10);
    const competenciaDoc = typeof body.competencia === 'string' && /^\d{4}-\d{2}$/.test(body.competencia)
      ? body.competencia
      : dataVencimentoDoc.slice(0, 7);
    const valorDeclarado = body.valor_total_declarado != null && Number.isFinite(Number(body.valor_total_declarado))
      ? Number(body.valor_total_declarado)
      : null;
    const motorOcr = typeof body.motor_ocr === 'string' && body.motor_ocr.trim()
      ? body.motor_ocr.trim().slice(0, 40)
      : 'gemini-3.5-flash-lite';

    const idContaRaw = optionalUuid(body.id_conta);
    const idCartaoRaw = optionalUuid(body.id_cartao);
    const defaultStatus = typeof body.transacao_status === 'string' && ['pago', 'pendente', 'atrasado'].includes(body.transacao_status)
      ? body.transacao_status
      : (tipoDocumento === 'cartao' ? 'pendente' : 'pago');

    const rawItems = Array.isArray(body.itens) ? body.itens : [];
    if (!tipoDocumento || !nomeArquivo || !hashSha256) {
      return res.status(400).json({ message: 'Metadados do documento importado inválidos.' });
    }
    if (rawItems.length < 1 || rawItems.length > 500) {
      return res.status(400).json({ message: 'Selecione entre 1 e 500 lançamentos para gravar.' });
    }

    client = await db.connect();
    await client.query('BEGIN');
    started = true;

    // Resolve Conta / Cartão e modalidade Débito vs Crédito
    let idConta = idContaRaw;
    let idCartao = null;
    let modalidadeCartao = null;

    if (idCartaoRaw) {
      const cardRes = await client.query(
        'SELECT id_cartao, id_conta, modalidade FROM Cartao WHERE id_cartao = $1 AND id_organizacao = $2',
        [idCartaoRaw, organizationId]
      );
      if (cardRes.rowCount === 0) {
        await client.query('ROLLBACK');
        started = false;
        return res.status(400).json({ message: 'O cartão selecionado não pertence a esta organização.' });
      }
      const card = cardRes.rows[0];
      idCartao = card.id_cartao;
      idConta = card.id_conta;
      if (card.modalidade === 'debito') modalidadeCartao = 'debito';
      else if (card.modalidade === 'credito') modalidadeCartao = 'credito';
      else {
        modalidadeCartao = ['debito', 'credito'].includes(body.modalidade_cartao)
          ? body.modalidade_cartao
          : 'credito';
      }
    } else if (idConta) {
      const accRes = await client.query(
        'SELECT 1 FROM Conta WHERE id_conta = $1 AND id_organizacao = $2',
        [idConta, organizationId]
      );
      if (accRes.rowCount === 0) {
        await client.query('ROLLBACK');
        started = false;
        return res.status(400).json({ message: 'A conta selecionada não pertence a esta organização.' });
      }
    }

    // Valida categorias informadas
    const validCatRes = await client.query(
      'SELECT id_categoria FROM Categoria WHERE id_organizacao = $1',
      [organizationId]
    );
    const validCatIds = new Set(validCatRes.rows.map((r) => r.id_categoria));

    const preparedItems = [];
    let sumImported = 0;

    for (const item of rawItems) {
      const valor = Number(item?.valor_total);
      const tipo = item?.tipo === 'receita' ? 'receita' : (item?.tipo === 'despesa' ? 'despesa' : null);
      const descricao = typeof item?.descricao === 'string' ? item.descricao.trim().slice(0, 255) : '';
      const dtVenc = normalizeIsoDate(item?.data_vencimento, dataVencimentoDoc);
      const idCat = optionalUuid(item?.id_categoria);

      if (!Number.isFinite(valor) || valor <= 0 || !tipo || !descricao) {
        await client.query('ROLLBACK');
        started = false;
        return res.status(400).json({ message: 'Um ou mais itens revisados possuem descrição, tipo ou valor inválido.' });
      }
      if (idCat && !validCatIds.has(idCat)) {
        await client.query('ROLLBACK');
        started = false;
        return res.status(400).json({ message: 'Uma categoria selecionada não pertence a esta organização.' });
      }

      const itemStatus = typeof item?.transacao_status === 'string' && ['pago', 'pendente', 'atrasado'].includes(item.transacao_status)
        ? item.transacao_status
        : defaultStatus;

      sumImported += valor;
      preparedItems.push({
        descricao,
        valor_total: Number(valor.toFixed(2)),
        tipo,
        id_categoria: idCat,
        data_vencimento: dtVenc,
        data_pagamento: itemStatus === 'pago' ? (item?.data_pagamento || dtVenc) : null,
        competencia: dtVenc.slice(0, 7),
        transacao_status: itemStatus,
        parcela_atual: Number.isInteger(Number(item?.parcela_atual)) && Number(item.parcela_atual) > 0 ? Number(item.parcela_atual) : 1,
        total_parcelas: Number.isInteger(Number(item?.total_parcelas)) && Number(item.total_parcelas) > 0 ? Number(item.total_parcelas) : 1,
        observacao: `Importado via OCR (${emissor})`
      });
    }

    const docStatus = defaultStatus === 'pago' ? 'pago' : 'importado';
    const docInsert = await client.query(
      `INSERT INTO Documentos_Importados
         (id_organizacao, usuario_criacao, tipo_documento, nome_arquivo, hash_sha256,
          emissor, competencia, data_vencimento, valor_total_declarado, valor_total_importado,
          qtd_itens, id_conta, id_cartao, modalidade_cartao, status_documento, motor_ocr)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       RETURNING *`,
      [
        organizationId, userId, tipoDocumento, nomeArquivo, hashSha256,
        emissor, competenciaDoc, dataVencimentoDoc, valorDeclarado, Number(sumImported.toFixed(2)),
        preparedItems.length, idConta, idCartao, modalidadeCartao, docStatus, motorOcr
      ]
    );
    const doc = docInsert.rows[0];

    for (const it of preparedItems) {
      const descIns = await client.query(
        `INSERT INTO Descricao (descricao, id_categoria, usuario_criacao, id_organizacao)
         VALUES ($1, $2, $3, $4)
         RETURNING id_descricao`,
        [it.descricao, it.id_categoria, userId, organizationId]
      );
      await client.query(
        `INSERT INTO Transacoes
           (id_organizacao, usuario_insercao, data_vencimento, data_pagamento, competencia,
            id_descricao, valor_total, tipo, transacao_status, id_conta, id_cartao,
            modalidade_cartao, id_documento_importado, parcela_atual, total_parcelas, observacao)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
        [
          organizationId, userId, it.data_vencimento, it.data_pagamento, it.competencia,
          descIns.rows[0].id_descricao, it.valor_total, it.tipo, it.transacao_status,
          idConta, idCartao, modalidadeCartao, doc.id_documento,
          it.parcela_atual, it.total_parcelas, it.observacao
        ]
      );
    }

    await client.query('COMMIT');
    started = false;

    return res.status(201).json({
      document: doc,
      importedCount: preparedItems.length,
      totalImported: Number(sumImported.toFixed(2)),
      message: `${preparedItems.length} lançamento(s) gravado(s) com sucesso no orçamento!`
    });
  } catch (error) {
    if (started && client) await client.query('ROLLBACK').catch(() => {});
    if (error.code === '23505') {
      return res.status(409).json({
        code: 'DUPLICATE_DOCUMENT',
        message: 'Este documento já foi gravado nesta organização.'
      });
    }
    console.error('Erro ao confirmar lote OCR:', error);
    return res.status(500).json({ message: 'Erro ao gravar os lançamentos do documento.' });
  } finally {
    if (client) client.release();
  }
};

// GET /api/budget/faturas
exports.listImportedDocuments = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const { rows } = await db.query(
      `SELECT d.*,
              ct.conta AS nome_conta,
              k.nome_cartao,
              k.ultimos_digitos AS cartao_ultimos_digitos
       FROM Documentos_Importados d
       LEFT JOIN Conta ct ON ct.id_conta = d.id_conta AND ct.id_organizacao = d.id_organizacao
       LEFT JOIN Cartao k ON k.id_cartao = d.id_cartao AND k.id_organizacao = d.id_organizacao
       WHERE d.id_organizacao = $1 AND d.status_documento <> 'estornado'
       ORDER BY d.timestamp_criacao DESC`,
      [organizationId]
    );
    return res.json(rows);
  } catch (error) {
    console.error('Erro ao listar documentos importados:', error);
    return res.status(500).json({ message: 'Erro ao listar faturas e documentos importados.' });
  }
};

// GET /api/budget/faturas/:id/itens
exports.getImportedDocumentItems = async (req, res) => {
  const docId = optionalUuid(req.params?.id);
  if (!docId) return res.status(400).json({ message: 'Identificador de documento inválido.' });

  try {
    const organizationId = req.user.organizationId;
    const docRes = await db.query(
      `SELECT d.*, ct.conta AS nome_conta, k.nome_cartao
       FROM Documentos_Importados d
       LEFT JOIN Conta ct ON ct.id_conta = d.id_conta AND ct.id_organizacao = d.id_organizacao
       LEFT JOIN Cartao k ON k.id_cartao = d.id_cartao AND k.id_organizacao = d.id_organizacao
       WHERE d.id_documento = $1 AND d.id_organizacao = $2`,
      [docId, organizationId]
    );
    if (docRes.rowCount === 0) {
      return res.status(404).json({ message: 'Documento não encontrado nesta organização.' });
    }

    const itemsRes = await db.query(
      `SELECT t.id_transacao, t.data_vencimento, t.data_pagamento, t.valor_total,
              t.tipo, t.transacao_status, t.modalidade_cartao,
              dsc.descricao, cat.nome_categoria AS categoria
       FROM Transacoes t
       LEFT JOIN Descricao dsc ON dsc.id_descricao = t.id_descricao AND dsc.id_organizacao = t.id_organizacao
       LEFT JOIN Categoria cat ON cat.id_categoria = dsc.id_categoria AND cat.id_organizacao = t.id_organizacao
       WHERE t.id_organizacao = $1 AND t.id_documento_importado = $2
       ORDER BY t.data_vencimento ASC, t.timestamp_insercao ASC`,
      [organizationId, docId]
    );

    return res.json({
      document: docRes.rows[0],
      items: itemsRes.rows
    });
  } catch (error) {
    console.error('Erro ao buscar itens do documento importado:', error);
    return res.status(500).json({ message: 'Erro ao buscar itens do documento.' });
  }
};

// DELETE /api/budget/faturas/:id (Estorno completo do lote importado)
exports.reverseImportedDocument = async (req, res) => {
  const docId = optionalUuid(req.params?.id);
  if (!docId) return res.status(400).json({ message: 'Identificador de documento inválido.' });

  let client;
  let started = false;
  try {
    const organizationId = req.user.organizationId;
    client = await db.connect();
    await client.query('BEGIN');
    started = true;

    const docCheck = await client.query(
      `SELECT id_documento, status_documento
       FROM Documentos_Importados
       WHERE id_documento = $1 AND id_organizacao = $2
       FOR UPDATE`,
      [docId, organizationId]
    );
    if (docCheck.rowCount === 0) {
      await client.query('ROLLBACK');
      started = false;
      return res.status(404).json({ message: 'Documento não encontrado nesta organização.' });
    }

    const txDeleted = await client.query(
      `DELETE FROM Transacoes
       WHERE id_organizacao = $1 AND id_documento_importado = $2
       RETURNING id_descricao`,
      [organizationId, docId]
    );
    const descIds = txDeleted.rows.map((r) => r.id_descricao).filter(Boolean);
    if (descIds.length > 0) {
      await client.query(
        'DELETE FROM Descricao WHERE id_organizacao = $1 AND id_descricao = ANY($2::uuid[])',
        [organizationId, descIds]
      );
    }

    await client.query(
      `UPDATE Documentos_Importados
       SET status_documento = 'estornado'
       WHERE id_documento = $1 AND id_organizacao = $2`,
      [docId, organizationId]
    );

    await client.query('COMMIT');
    started = false;
    return res.json({
      reversedTransactions: txDeleted.rowCount,
      message: `Importação estornada (${txDeleted.rowCount} lançamento(s) removido(s)).`
    });
  } catch (error) {
    if (started && client) await client.query('ROLLBACK').catch(() => {});
    console.error('Erro ao estornar documento importado:', error);
    return res.status(500).json({ message: 'Não foi possível estornar o documento.' });
  } finally {
    if (client) client.release();
  }
};
