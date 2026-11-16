const db = require('../config/db');
const {
  validateProduct,
  validateRecipe,
  validateProduction,
  validateLoss,
  validateStockMovement,
  validateSale
} = require('../validation/kitchenInventoryValidation');

const quantityNumber = (value) => Number(Number(value).toFixed(3));
const costNumber = (value) => Number(Number(value).toFixed(4));

function mapProduct(row) {
  return {
    id: row.id_produto,
    name: row.nome,
    kind: row.tipo,
    stock: Number(row.estoque_atual),
    unit: row.unidade_estoque,
    purchaseUnit: row.unidade_compra,
    conversion: Number(row.fator_conversao),
    purchasePrice: Number(row.custo_compra),
    createdAt: row.timestamp_criacao
  };
}

function mapMovement(row) {
  return {
    id: row.id_movimento,
    productId: row.id_produto,
    productName: row.nome_produto,
    type: row.tipo_movimentacao,
    quantity: Math.abs(Number(row.quantidade_delta)),
    quantityDelta: Number(row.quantidade_delta),
    unit: row.unidade_estoque,
    purchaseQuantity: row.quantidade_compra === null ? null : Number(row.quantidade_compra),
    purchaseUnit: row.unidade_compra,
    unitCost: Number(row.custo_unitario || 0),
    balanceAfter: Number(row.saldo_apos),
    reason: row.motivo,
    createdAt: row.timestamp_criacao
  };
}

function mapRecipe(row) {
  return {
    id: row.id_ficha,
    productId: row.id_produto,
    name: row.nome,
    yieldQty: Number(row.rendimento),
    items: (row.items || []).map((item) => ({
      productId: item.productId,
      name: item.name,
      qty: Number(item.qty),
      unit: item.unit
    })),
    createdAt: row.timestamp_criacao
  };
}

function isoDate(value) {
  return value ? new Date(value).toISOString().slice(0, 10) : null;
}

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function lockIdempotencyKey(client, organizationId, key) {
  await client.query(
    'SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))',
    [organizationId, key]
  );
}

async function getRecipe(client, organizationId, recipeId, lock = false) {
  const result = await client.query(
    `SELECT id_ficha, id_produto, nome, rendimento, timestamp_criacao
     FROM Kitchen_Fichas_Tecnicas
     WHERE id_organizacao = $1 AND id_ficha = $2
     ${lock ? 'FOR UPDATE' : ''}`,
    [organizationId, recipeId]
  );
  if (!result.rowCount) return null;

  const items = await client.query(
    `SELECT i.id_produto AS "productId", p.nome AS name,
            i.quantidade_por_lote AS qty, p.unidade_estoque AS unit
     FROM Kitchen_Ficha_Itens i
     JOIN Kitchen_Produtos p
       ON p.id_produto = i.id_produto AND p.id_organizacao = i.id_organizacao
     WHERE i.id_organizacao = $1 AND i.id_ficha = $2
     ORDER BY p.nome`,
    [organizationId, recipeId]
  );
  return mapRecipe({ ...result.rows[0], items: items.rows });
}

async function withTransaction(res, operation, work, successStatus = 200) {
  let client;
  let started = false;
  try {
    client = await db.connect();
    await client.query('BEGIN');
    started = true;
    const result = await work(client);
    await client.query('COMMIT');
    started = false;
    return res.status(result.status || successStatus)
      .set('Cache-Control', 'no-store')
      .json(result.body);
  } catch (error) {
    if (started && client) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error(`Falha ao desfazer ${operation}:`, rollbackError);
      }
    }
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    if (error.code === '23505') {
      return res.status(409).json({ message: 'Já existe um registro equivalente nesta organização.' });
    }
    console.error(`Erro em ${operation}:`, error);
    return res.status(500).json({ message: 'Não foi possível concluir a operação de estoque.' });
  } finally {
    if (client) client.release();
  }
}

async function findProduct(client, organizationId, productId, lock = false) {
  const result = await client.query(
    `SELECT id_produto, id_organizacao, nome, tipo, unidade_estoque,
            unidade_compra, fator_conversao, estoque_atual, custo_compra
     FROM Kitchen_Produtos
     WHERE id_organizacao = $1 AND id_produto = $2 AND ativo = TRUE
     ${lock ? 'FOR UPDATE' : ''}`,
    [organizationId, productId]
  );
  return result.rows[0] || null;
}

async function productUnitCost(client, organizationId, product) {
  if (product.tipo !== 'finished') {
    return Number(product.custo_compra) / Number(product.fator_conversao);
  }
  const result = await client.query(
    `SELECT COALESCE((
       SELECT SUM(i.quantidade_por_lote * ingrediente.custo_compra / NULLIF(ingrediente.fator_conversao, 0))
                / NULLIF(f.rendimento, 0)
       FROM Kitchen_Fichas_Tecnicas f
       JOIN Kitchen_Ficha_Itens i
         ON i.id_ficha = f.id_ficha AND i.id_organizacao = f.id_organizacao
       JOIN Kitchen_Produtos ingrediente
         ON ingrediente.id_produto = i.id_produto
        AND ingrediente.id_organizacao = i.id_organizacao
       WHERE f.id_organizacao = $1 AND f.id_produto = $2
       GROUP BY f.rendimento
       LIMIT 1
     ), $3::numeric) AS custo_unitario`,
    [organizationId, product.id_produto, Number(product.custo_compra) / Number(product.fator_conversao)]
  );
  return Number(result.rows[0]?.custo_unitario || 0);
}

async function insertMovement(client, {
  organizationId,
  userId,
  product,
  type,
  delta,
  balance,
  unitCost,
  reason,
  referenceType = null,
  referenceId = null,
  purchaseQuantity = null,
  idempotencyKey = null
}) {
  const { rows } = await client.query(
    `INSERT INTO Kitchen_Movimentacoes
       (id_organizacao, id_produto, usuario_criacao, tipo_movimentacao,
        quantidade_delta, saldo_apos, unidade_estoque, quantidade_compra,
        unidade_compra, custo_unitario, motivo, tipo_referencia,
        id_referencia, idempotency_key)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
     RETURNING id_movimento, id_produto, tipo_movimentacao, quantidade_delta,
               saldo_apos, unidade_estoque, quantidade_compra, unidade_compra,
               custo_unitario, motivo, timestamp_criacao`,
    [
      organizationId,
      product.id_produto,
      userId,
      type,
      delta,
      balance,
      product.unidade_estoque,
      purchaseQuantity,
      purchaseQuantity === null ? null : product.unidade_compra,
      unitCost,
      reason,
      referenceType,
      referenceId,
      idempotencyKey
    ]
  );
  return mapMovement({ ...rows[0], nome_produto: product.nome });
}

async function getExistingByIdempotency(client, table, organizationId, key) {
  const allowedTables = new Set([
    'Kitchen_Produtos',
    'Kitchen_Fichas_Tecnicas',
    'Kitchen_Ordens_Producao',
    'Kitchen_Perdas',
    'Kitchen_Movimentacoes'
  ]);
  if (!allowedTables.has(table)) throw new Error('Tabela de idempotência inválida.');
  const { rows } = await client.query(
    `SELECT * FROM ${table} WHERE id_organizacao = $1 AND idempotency_key = $2 LIMIT 1`,
    [organizationId, key]
  );
  return rows[0] || null;
}

async function getMovementByIdempotency(client, organizationId, key) {
  const { rows } = await client.query(
    `SELECT m.id_movimento, m.id_produto, p.nome AS nome_produto,
            m.tipo_movimentacao, m.quantidade_delta, m.saldo_apos,
            m.unidade_estoque, m.quantidade_compra, m.unidade_compra,
            m.custo_unitario, m.motivo, m.timestamp_criacao
     FROM Kitchen_Movimentacoes m
     JOIN Kitchen_Produtos p
       ON p.id_produto = m.id_produto AND p.id_organizacao = m.id_organizacao
     WHERE m.id_organizacao = $1 AND m.idempotency_key = $2
     LIMIT 1`,
    [organizationId, key]
  );
  return rows[0] ? mapMovement(rows[0]) : null;
}

exports.getInventory = async (req, res) => {
  const organizationId = req.user.organizationId;
  try {
    const [products, recipes, movements, losses, productionOrders] = await Promise.all([
      db.query(
        `SELECT id_produto, nome, tipo, unidade_estoque, unidade_compra,
                fator_conversao, estoque_atual, custo_compra, timestamp_criacao
         FROM Kitchen_Produtos
         WHERE id_organizacao = $1 AND ativo = TRUE
         ORDER BY nome`,
        [organizationId]
      ),
      db.query(
        `SELECT f.id_ficha, f.id_produto, f.nome, f.rendimento, f.timestamp_criacao,
                COALESCE(
                  json_agg(json_build_object(
                    'productId', i.id_produto,
                    'name', p.nome,
                    'qty', i.quantidade_por_lote,
                    'unit', p.unidade_estoque
                  ) ORDER BY p.nome) FILTER (WHERE i.id_produto IS NOT NULL),
                  '[]'::json
                ) AS items
         FROM Kitchen_Fichas_Tecnicas f
         LEFT JOIN Kitchen_Ficha_Itens i
           ON i.id_ficha = f.id_ficha AND i.id_organizacao = f.id_organizacao
         LEFT JOIN Kitchen_Produtos p
           ON p.id_produto = i.id_produto AND p.id_organizacao = i.id_organizacao
         WHERE f.id_organizacao = $1
         GROUP BY f.id_ficha
         ORDER BY f.nome`,
        [organizationId]
      ),
      db.query(
        `SELECT m.id_movimento, m.id_produto, p.nome AS nome_produto,
                m.tipo_movimentacao, m.quantidade_delta, m.saldo_apos,
                m.unidade_estoque, m.quantidade_compra, m.unidade_compra,
                m.custo_unitario, m.motivo, m.timestamp_criacao
         FROM Kitchen_Movimentacoes m
         JOIN Kitchen_Produtos p
           ON p.id_produto = m.id_produto AND p.id_organizacao = m.id_organizacao
         WHERE m.id_organizacao = $1
         ORDER BY m.timestamp_criacao DESC, m.id_movimento DESC
         LIMIT 200`,
        [organizationId]
      ),
      db.query(
        `SELECT l.id_perda, l.id_produto, p.nome AS nome_produto,
                l.quantidade, l.motivo, l.custo_total, l.timestamp_criacao
         FROM Kitchen_Perdas l
         JOIN Kitchen_Produtos p
           ON p.id_produto = l.id_produto AND p.id_organizacao = l.id_organizacao
         WHERE l.id_organizacao = $1
         ORDER BY l.timestamp_criacao DESC
         LIMIT 200`,
        [organizationId]
      ),
      db.query(
        `SELECT o.id_ordem, o.id_ficha, f.nome AS nome_ficha, o.lotes,
                o.quantidade_produzida, o.timestamp_criacao
         FROM Kitchen_Ordens_Producao o
         JOIN Kitchen_Fichas_Tecnicas f
           ON f.id_ficha = o.id_ficha AND f.id_organizacao = o.id_organizacao
         WHERE o.id_organizacao = $1
         ORDER BY o.timestamp_criacao DESC
         LIMIT 100`,
        [organizationId]
      )
    ]);

    return res.set('Cache-Control', 'no-store').json({
      products: products.rows.map(mapProduct),
      recipes: recipes.rows.map(mapRecipe),
      movements: movements.rows.map(mapMovement),
      losses: losses.rows.map((row) => ({
        id: row.id_perda,
        productId: row.id_produto,
        productName: row.nome_produto,
        qty: Number(row.quantidade),
        reason: row.motivo,
        cost: Number(row.custo_total),
        date: isoDate(row.timestamp_criacao)
      })),
      productionOrders: productionOrders.rows.map((row) => ({
        id: row.id_ordem,
        recipeId: row.id_ficha,
        recipeName: row.nome_ficha,
        batches: Number(row.lotes),
        outputQty: Number(row.quantidade_produzida),
        createdAt: row.timestamp_criacao
      }))
    });
  } catch (error) {
    console.error('Erro ao carregar estoque Kitchen:', error);
    return res.status(500).json({ message: 'Não foi possível carregar o estoque.' });
  }
};

exports.createProduct = (req, res) => {
  let input;
  try {
    input = validateProduct(req.body);
  } catch (error) {
    return res.status(error.statusCode || 400).json({ message: error.message });
  }
  const { organizationId, userId } = req.user;
  return withTransaction(res, 'cadastro de produto', async (client) => {
    await lockIdempotencyKey(client, organizationId, input.idempotencyKey);
    const existing = await getExistingByIdempotency(client, 'Kitchen_Produtos', organizationId, input.idempotencyKey);
    if (existing) return { status: 200, body: { product: mapProduct(existing), replayed: true } };

    const { rows } = await client.query(
      `INSERT INTO Kitchen_Produtos
         (id_organizacao, nome, tipo, unidade_estoque, unidade_compra,
          fator_conversao, estoque_atual, custo_compra, usuario_criacao,
          idempotency_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id_produto, nome, tipo, unidade_estoque, unidade_compra,
                 fator_conversao, estoque_atual, custo_compra, timestamp_criacao`,
      [
        organizationId, input.name, input.kind, input.unit, input.purchaseUnit,
        input.conversion, input.stock, input.purchasePrice, userId, input.idempotencyKey
      ]
    );
    const product = rows[0];
    if (input.stock > 0) {
      await insertMovement(client, {
        organizationId, userId, product, type: 'opening',
        delta: input.stock, balance: input.stock,
        unitCost: input.purchasePrice / input.conversion,
        reason: 'Saldo inicial do cadastro'
      });
    }
    return { status: 201, body: { product: mapProduct(product) } };
  }, 201);
};

exports.createRecipe = (req, res) => {
  let input;
  try {
    input = validateRecipe(req.body);
  } catch (error) {
    return res.status(error.statusCode || 400).json({ message: error.message });
  }
  const { organizationId, userId } = req.user;
  return withTransaction(res, 'cadastro de ficha técnica', async (client) => {
    await lockIdempotencyKey(client, organizationId, input.idempotencyKey);
    const existing = await getExistingByIdempotency(client, 'Kitchen_Fichas_Tecnicas', organizationId, input.idempotencyKey);
    if (existing) {
      const recipe = await getRecipe(client, organizationId, existing.id_ficha);
      return { status: 200, body: { recipe, replayed: true } };
    }

    const productIds = [input.productId, ...input.items.map((item) => item.productId)];
    const products = await client.query(
      `SELECT id_produto, tipo
       FROM Kitchen_Produtos
       WHERE id_organizacao = $1 AND id_produto = ANY($2::uuid[]) AND ativo = TRUE`,
      [organizationId, productIds]
    );
    const productTypes = new Map(products.rows.map((product) => [product.id_produto, product.tipo]));
    if (productTypes.size !== new Set(productIds).size) {
      throw createHttpError(400, 'Um ou mais produtos não pertencem a esta organização ou estão inativos.');
    }
    if (productTypes.get(input.productId) !== 'finished' ||
        input.items.some((item) => productTypes.get(item.productId) !== 'ingredient')) {
      throw createHttpError(400, 'A ficha precisa ter um produto acabado e somente insumos/embalagens.');
    }

    const inserted = await client.query(
      `INSERT INTO Kitchen_Fichas_Tecnicas
         (id_organizacao, id_produto, nome, rendimento, usuario_criacao, idempotency_key)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id_ficha`,
      [organizationId, input.productId, input.name, input.yieldQty, userId, input.idempotencyKey]
    );
    for (const item of input.items) {
      await client.query(
        `INSERT INTO Kitchen_Ficha_Itens
           (id_organizacao, id_ficha, id_produto, quantidade_por_lote)
         VALUES ($1, $2, $3, $4)`,
        [organizationId, inserted.rows[0].id_ficha, item.productId, item.qty]
      );
    }
    const recipe = await getRecipe(client, organizationId, inserted.rows[0].id_ficha);
    return { status: 201, body: { recipe } };
  }, 201);
};

exports.createProductionOrder = (req, res) => {
  let input;
  try {
    input = validateProduction(req.body);
  } catch (error) {
    return res.status(error.statusCode || 400).json({ message: error.message });
  }
  const { organizationId, userId } = req.user;
  return withTransaction(res, 'ordem de produção', async (client) => {
    await lockIdempotencyKey(client, organizationId, input.idempotencyKey);
    const existing = await getExistingByIdempotency(client, 'Kitchen_Ordens_Producao', organizationId, input.idempotencyKey);
    if (existing) {
      return {
        status: 200,
        body: {
          order: {
            id: existing.id_ordem,
            recipeId: existing.id_ficha,
            batches: Number(existing.lotes),
            outputQty: Number(existing.quantidade_produzida),
            createdAt: existing.timestamp_criacao
          },
          replayed: true
        }
      };
    }

    const recipe = await getRecipe(client, organizationId, input.recipeId, true);
    if (!recipe) throw createHttpError(404, 'Ficha técnica não encontrada nesta organização.');
    const outputQty = quantityNumber(recipe.yieldQty * input.batches);
    const requirements = new Map();
    for (const item of recipe.items) {
      const total = quantityNumber((requirements.get(item.productId) || 0) + item.qty * input.batches);
      requirements.set(item.productId, total);
    }
    const snapshot = recipe.items.map((item) => ({
      productId: item.productId,
      name: item.name,
      qtyPerBatch: item.qty,
      totalQty: quantityNumber(item.qty * input.batches),
      unit: item.unit
    }));
    const orderResult = await client.query(
      `INSERT INTO Kitchen_Ordens_Producao
         (id_organizacao, id_ficha, usuario_criacao, lotes,
          quantidade_produzida, ficha_snapshot, idempotency_key)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
       RETURNING id_ordem, id_ficha, lotes, quantidade_produzida, timestamp_criacao`,
      [
        organizationId, input.recipeId, userId, input.batches,
        outputQty, JSON.stringify(snapshot), input.idempotencyKey
      ]
    );
    const order = orderResult.rows[0];
    const productIds = [...requirements.keys(), recipe.productId];
    const lockedProducts = await client.query(
      `SELECT id_produto, nome, tipo, unidade_estoque, unidade_compra,
              fator_conversao, estoque_atual, custo_compra
       FROM Kitchen_Produtos
       WHERE id_organizacao = $1 AND id_produto = ANY($2::uuid[]) AND ativo = TRUE
       ORDER BY id_produto
       FOR UPDATE`,
      [organizationId, productIds]
    );
    const productsById = new Map(lockedProducts.rows.map((product) => [product.id_produto, product]));
    if (productsById.size !== new Set(productIds).size) {
      throw createHttpError(409, 'Um ou mais itens da ficha não estão mais disponíveis.');
    }
    for (const [productId, needed] of requirements) {
      const product = productsById.get(productId);
      if (product.tipo !== 'ingredient') {
        throw createHttpError(409, `O item "${product.nome}" não está classificado como insumo.`);
      }
      if (Number(product.estoque_atual) < needed) {
        throw createHttpError(409, `Estoque insuficiente de ${product.nome}. Necessário: ${needed} ${product.unidade_estoque}; disponível: ${Number(product.estoque_atual)} ${product.unidade_estoque}.`);
      }
    }
    const finished = productsById.get(recipe.productId);
    if (!finished || finished.tipo !== 'finished') {
      throw createHttpError(409, 'O produto acabado da ficha não está disponível.');
    }

    for (const [productId, needed] of requirements) {
      const product = productsById.get(productId);
      const balance = quantityNumber(Number(product.estoque_atual) - needed);
      await client.query(
        `UPDATE Kitchen_Produtos SET estoque_atual = $1, timestamp_atualizacao = CURRENT_TIMESTAMP
         WHERE id_organizacao = $2 AND id_produto = $3`,
        [balance, organizationId, productId]
      );
      await insertMovement(client, {
        organizationId, userId, product, type: 'production_out',
        delta: -needed, balance, unitCost: Number(product.custo_compra) / Number(product.fator_conversao),
        reason: `Consumo da ordem ${order.id_ordem}`,
        referenceType: 'production', referenceId: order.id_ordem
      });
    }
    const finishedBalance = quantityNumber(Number(finished.estoque_atual) + outputQty);
    await client.query(
      `UPDATE Kitchen_Produtos SET estoque_atual = $1, timestamp_atualizacao = CURRENT_TIMESTAMP
       WHERE id_organizacao = $2 AND id_produto = $3`,
      [finishedBalance, organizationId, recipe.productId]
    );
    await insertMovement(client, {
      organizationId, userId, product: finished, type: 'production_in',
      delta: outputQty, balance: finishedBalance,
      unitCost: await productUnitCost(client, organizationId, finished),
      reason: `Produção da ordem ${order.id_ordem}`,
      referenceType: 'production', referenceId: order.id_ordem
    });
    return {
      status: 201,
      body: {
        order: {
          id: order.id_ordem,
          recipeId: order.id_ficha,
          batches: Number(order.lotes),
          outputQty: Number(order.quantidade_produzida),
          createdAt: order.timestamp_criacao
        },
        replayed: false
      }
    };
  }, 201);
};

exports.createLoss = (req, res) => {
  let input;
  try {
    input = validateLoss(req.body);
  } catch (error) {
    return res.status(error.statusCode || 400).json({ message: error.message });
  }
  const { organizationId, userId } = req.user;
  return withTransaction(res, 'registro de perda', async (client) => {
    await lockIdempotencyKey(client, organizationId, input.idempotencyKey);
    const existing = await getExistingByIdempotency(client, 'Kitchen_Perdas', organizationId, input.idempotencyKey);
    if (existing) {
      return {
        status: 200,
        body: {
          loss: {
            id: existing.id_perda,
            productId: existing.id_produto,
            qty: Number(existing.quantidade),
            reason: existing.motivo,
            cost: Number(existing.custo_total),
            date: isoDate(existing.timestamp_criacao)
          },
          replayed: true
        }
      };
    }

    const product = await findProduct(client, organizationId, input.productId, true);
    if (!product) throw createHttpError(404, 'Produto não encontrado nesta organização.');
    const currentStock = Number(product.estoque_atual);
    if (currentStock < input.qty) {
      throw createHttpError(409, `Estoque insuficiente de ${product.nome}. Disponível: ${currentStock} ${product.unidade_estoque}.`);
    }
    const unitCost = await productUnitCost(client, organizationId, product);
    const totalCost = costNumber(unitCost * input.qty);
    const lossResult = await client.query(
      `INSERT INTO Kitchen_Perdas
         (id_organizacao, id_produto, usuario_criacao, quantidade, motivo,
          custo_total, idempotency_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id_perda, id_produto, quantidade, motivo, custo_total, timestamp_criacao`,
      [organizationId, input.productId, userId, input.qty, input.reason, totalCost, input.idempotencyKey]
    );
    const loss = lossResult.rows[0];
    const balance = quantityNumber(currentStock - input.qty);
    await client.query(
      `UPDATE Kitchen_Produtos SET estoque_atual = $1, timestamp_atualizacao = CURRENT_TIMESTAMP
       WHERE id_organizacao = $2 AND id_produto = $3`,
      [balance, organizationId, input.productId]
    );
    await insertMovement(client, {
      organizationId, userId, product, type: 'loss',
      delta: -input.qty, balance, unitCost, reason: input.reason,
      referenceType: 'loss', referenceId: loss.id_perda
    });
    return {
      status: 201,
      body: {
        loss: {
          id: loss.id_perda,
          productId: loss.id_produto,
          qty: Number(loss.quantidade),
          reason: loss.motivo,
          cost: Number(loss.custo_total),
          date: loss.timestamp_criacao
        }
      }
    };
  }, 201);
};

exports.createStockMovement = (req, res) => {
  let input;
  try {
    input = validateStockMovement(req.body);
  } catch (error) {
    return res.status(error.statusCode || 400).json({ message: error.message });
  }
  const { organizationId, userId } = req.user;
  return withTransaction(res, 'movimentação manual de estoque', async (client) => {
    await lockIdempotencyKey(client, organizationId, input.idempotencyKey);
    const existing = await getMovementByIdempotency(client, organizationId, input.idempotencyKey);
    if (existing) return { status: 200, body: { movement: existing, replayed: true } };

    const product = await findProduct(client, organizationId, input.productId, true);
    if (!product) throw createHttpError(404, 'Produto não encontrado nesta organização.');
    let delta;
    let purchaseQuantity = null;
    let unitCost = Number(product.custo_compra) / Number(product.fator_conversao);
    let movementUnitCost = unitCost;
    if (input.type === 'receipt') {
      purchaseQuantity = input.purchaseQuantity;
      delta = quantityNumber(input.purchaseQuantity * Number(product.fator_conversao));
      const purchasePrice = input.purchasePrice === null ? Number(product.custo_compra) : input.purchasePrice;
      const currentStock = Number(product.estoque_atual);
      const currentValue = currentStock * unitCost;
      const incomingValue = purchaseQuantity * purchasePrice;
      const newBalance = quantityNumber(currentStock + delta);
      movementUnitCost = purchasePrice / Number(product.fator_conversao);
      unitCost = newBalance > 0 ? (currentValue + incomingValue) / newBalance : 0;
      const averagePurchasePrice = costNumber(unitCost * Number(product.fator_conversao));
      await client.query(
        `UPDATE Kitchen_Produtos
         SET estoque_atual = $1, custo_compra = $2, timestamp_atualizacao = CURRENT_TIMESTAMP
         WHERE id_organizacao = $3 AND id_produto = $4`,
        [newBalance, averagePurchasePrice, organizationId, input.productId]
      );
      product.estoque_atual = newBalance;
      product.custo_compra = averagePurchasePrice;
    } else {
      delta = input.direction === 'in' ? input.qty : -input.qty;
      const newBalance = quantityNumber(Number(product.estoque_atual) + delta);
      if (newBalance < 0) {
        throw createHttpError(409, `Estoque insuficiente de ${product.nome}. Disponível: ${Number(product.estoque_atual)} ${product.unidade_estoque}.`);
      }
      await client.query(
        `UPDATE Kitchen_Produtos SET estoque_atual = $1, timestamp_atualizacao = CURRENT_TIMESTAMP
         WHERE id_organizacao = $2 AND id_produto = $3`,
        [newBalance, organizationId, input.productId]
      );
      product.estoque_atual = newBalance;
    }
    const balance = Number(product.estoque_atual);
    const movement = await insertMovement(client, {
      organizationId, userId, product,
      type: input.type === 'receipt' ? 'receipt' : `adjustment_${input.direction}`,
      delta, balance, unitCost: movementUnitCost,
      reason: input.reason,
      purchaseQuantity, idempotencyKey: input.idempotencyKey
    });
    return { status: 201, body: { movement } };
  }, 201);
};

exports.createSaleMovement = (req, res) => {
  let input;
  try {
    input = validateSale(req.body);
  } catch (error) {
    return res.status(error.statusCode || 400).json({ message: error.message });
  }
  const { organizationId, userId } = req.user;
  return withTransaction(res, 'baixa de venda no estoque', async (client) => {
    await lockIdempotencyKey(client, organizationId, input.idempotencyKey);
    const existing = await getMovementByIdempotency(client, organizationId, input.idempotencyKey);
    if (existing) return { status: 200, body: { movement: existing, replayed: true } };

    const product = await findProduct(client, organizationId, input.productId, true);
    if (!product || product.tipo !== 'finished') {
      throw createHttpError(404, 'Produto acabado não encontrado nesta organização.');
    }
    const currentStock = Number(product.estoque_atual);
    if (currentStock < input.qty) {
      throw createHttpError(409, `Estoque insuficiente de ${product.nome}. Disponível: ${currentStock} ${product.unidade_estoque}.`);
    }
    const balance = quantityNumber(currentStock - input.qty);
    await client.query(
      `UPDATE Kitchen_Produtos SET estoque_atual = $1, timestamp_atualizacao = CURRENT_TIMESTAMP
       WHERE id_organizacao = $2 AND id_produto = $3`,
      [balance, organizationId, input.productId]
    );
    const movement = await insertMovement(client, {
      organizationId, userId, product, type: 'sale',
      delta: -input.qty, balance,
      unitCost: await productUnitCost(client, organizationId, product),
      reason: 'Venda no PDV',
      referenceType: 'sale',
      referenceId: input.idempotencyKey,
      idempotencyKey: input.idempotencyKey
    });
    return { status: 201, body: { movement } };
  }, 201);
};
