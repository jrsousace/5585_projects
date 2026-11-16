const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const stockUnits = new Set(['g', 'ml', 'un', 'kg', 'l']);
const productKinds = new Set(['ingredient', 'finished']);
const lossReasons = new Set(['validade', 'avaria', 'producao', 'outro']);

function invalid(message) {
  const error = new Error(message);
  error.statusCode = 400;
  throw error;
}

function record(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    invalid('Envie os dados do estoque em formato válido.');
  }
  return body;
}

function text(value, label, maxLength, required = true) {
  if (typeof value !== 'string') {
    if (!required && (value === undefined || value === null)) return '';
    invalid(`${label} inválido.`);
  }
  const normalized = value.trim();
  if ((required && !normalized) || normalized.length > maxLength) {
    invalid(`${label} inválido.`);
  }
  return normalized;
}

function quantity(value, label, { minimum = 0, maximum = 1_000_000_000, decimals = 3 } = {}) {
  const parsed = Number(value);
  const precision = 10 ** decimals;
  if (!Number.isFinite(parsed) || parsed < minimum || parsed > maximum ||
      Math.abs(parsed * precision - Math.round(parsed * precision)) > 0.000001) {
    invalid(`${label} deve ser um número entre ${minimum} e ${maximum} com até ${decimals} casas decimais.`);
  }
  return parsed;
}

function uuid(value, label) {
  if (typeof value !== 'string' || !uuidPattern.test(value)) invalid(`${label} inválido.`);
  return value.toLowerCase();
}

function idempotencyKey(body) {
  return uuid(body.idempotencyKey, 'Chave da operação');
}

function validateProduct(body) {
  const input = record(body);
  const kind = input.kind;
  const unit = input.unit;
  if (!productKinds.has(kind)) invalid('Classificação do produto inválida.');
  if (!stockUnits.has(unit)) invalid('Unidade de estoque inválida.');
  return {
    idempotencyKey: idempotencyKey(input),
    name: text(input.name, 'Nome do produto', 80),
    kind,
    unit,
    purchaseUnit: text(input.purchaseUnit, 'Unidade de compra', 25),
    conversion: quantity(input.conversion, 'Fator de conversão', { minimum: 0.001, maximum: 1_000_000 }),
    stock: quantity(input.stock ?? 0, 'Estoque inicial'),
    purchasePrice: quantity(input.purchasePrice ?? 0, 'Custo da unidade de compra', { maximum: 1_000_000_000, decimals: 2 })
  };
}

function validateRecipe(body) {
  const input = record(body);
  const items = input.items;
  if (!Array.isArray(items) || items.length < 1 || items.length > 100) {
    invalid('A ficha técnica deve conter entre 1 e 100 insumos.');
  }
  const quantities = new Map();
  for (const item of items) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) invalid('Insumo inválido na ficha técnica.');
    const productId = uuid(item.productId, 'Produto da ficha técnica');
    const amount = quantity(item.qty, 'Quantidade do insumo', { minimum: 0.001, maximum: 1_000_000 });
    const total = (quantities.get(productId) || 0) + amount;
    if (total > 1_000_000_000) invalid('A quantidade total de um insumo excede o limite permitido.');
    quantities.set(productId, total);
  }
  return {
    idempotencyKey: idempotencyKey(input),
    productId: uuid(input.productId, 'Produto acabado'),
    name: text(input.name, 'Nome da ficha técnica', 80),
    yieldQty: quantity(input.yieldQty, 'Rendimento por lote', { minimum: 1, maximum: 1_000_000, decimals: 0 }),
    items: [...quantities].map(([productId, qty]) => ({ productId, qty }))
  };
}

function validateProduction(body) {
  const input = record(body);
  return {
    idempotencyKey: idempotencyKey(input),
    recipeId: uuid(input.recipeId, 'Ficha técnica'),
    batches: quantity(input.batches, 'Número de lotes', { minimum: 1, maximum: 1_000_000, decimals: 0 })
  };
}

function validateLoss(body) {
  const input = record(body);
  if (!lossReasons.has(input.reason)) invalid('Motivo da perda inválido.');
  return {
    idempotencyKey: idempotencyKey(input),
    productId: uuid(input.productId, 'Produto'),
    qty: quantity(input.qty, 'Quantidade perdida', { minimum: 0.001 }),
    reason: input.reason
  };
}

function validateStockMovement(body) {
  const input = record(body);
  if (!['receipt', 'adjustment'].includes(input.type)) invalid('Tipo de movimentação inválido.');
  if (!['in', 'out'].includes(input.direction)) invalid('Direção da movimentação inválida.');
  if (input.type === 'receipt' && input.direction !== 'in') invalid('Recebimentos devem adicionar saldo ao estoque.');
  const reason = text(input.reason, 'Motivo da movimentação', 160);
  return {
    idempotencyKey: idempotencyKey(input),
    productId: uuid(input.productId, 'Produto'),
    type: input.type,
    direction: input.direction,
    reason,
    purchaseQuantity: input.type === 'receipt'
      ? quantity(input.purchaseQuantity, 'Quantidade comprada', { minimum: 0.001, maximum: 1_000_000 })
      : null,
    qty: input.type === 'adjustment'
      ? quantity(input.qty, 'Quantidade ajustada', { minimum: 0.001 })
      : null,
    purchasePrice: input.type === 'receipt' && input.purchasePrice !== undefined
      ? quantity(input.purchasePrice, 'Custo da unidade de compra', { maximum: 1_000_000_000, decimals: 2 })
      : null
  };
}

function validateSale(body) {
  const input = record(body);
  return {
    idempotencyKey: idempotencyKey(input),
    productId: uuid(input.productId, 'Produto acabado'),
    qty: quantity(input.qty, 'Quantidade vendida', { minimum: 1, maximum: 1_000_000, decimals: 0 })
  };
}

module.exports = {
  validateProduct,
  validateRecipe,
  validateProduction,
  validateLoss,
  validateStockMovement,
  validateSale
};
