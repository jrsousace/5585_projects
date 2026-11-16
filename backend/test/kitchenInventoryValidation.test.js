const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateProduct,
  validateRecipe,
  validateProduction,
  validateStockMovement,
  validateSale
} = require('../src/validation/kitchenInventoryValidation');

const productId = 'c5b40a38-f854-4b6d-a2f0-7da506984db3';
const recipeId = 'b7be8178-73f3-4f13-a768-9d8a53d2be2b';
const operationId = '4c4fc1bc-5045-4fad-9f62-2fd318169e85';

test('product validation bounds stock, unit conversion, and cost precision', () => {
  const product = validateProduct({
    idempotencyKey: operationId,
    name: 'Leite condensado',
    kind: 'ingredient',
    unit: 'g',
    purchaseUnit: 'caixa',
    conversion: 4740,
    stock: 0,
    purchasePrice: 42
  });
  assert.equal(product.stock, 0);
  assert.equal(product.conversion, 4740);
  assert.throws(() => validateProduct({
    idempotencyKey: operationId,
    name: 'Item inválido',
    kind: 'ingredient',
    unit: 'g',
    purchaseUnit: 'caixa',
    conversion: 0,
    stock: 0,
    purchasePrice: 1
  }), /Fator de conversão/);
});

test('recipe validation merges duplicate ingredients and rejects excessive decimal places', () => {
  const recipe = validateRecipe({
    idempotencyKey: operationId,
    productId,
    name: 'Brigadeiro',
    yieldQty: 10,
    items: [
      { productId: productId.toUpperCase(), qty: 100 },
      { productId, qty: 25 }
    ]
  });
  assert.deepEqual(recipe.items, [{ productId, qty: 125 }]);
  assert.throws(() => validateRecipe({
    idempotencyKey: operationId,
    productId,
    name: 'Receita',
    yieldQty: 10,
    items: [{ productId, qty: 0.0001 }]
  }), /Quantidade do insumo/);
});

test('production and stock operations require UUID idempotency keys and positive quantities', () => {
  assert.deepEqual(validateProduction({
    idempotencyKey: operationId,
    recipeId,
    batches: 2
  }), { idempotencyKey: operationId, recipeId, batches: 2 });
  assert.throws(() => validateSale({
    idempotencyKey: operationId,
    productId,
    qty: 0
  }), /Quantidade vendida/);
  assert.throws(() => validateStockMovement({
    idempotencyKey: operationId,
    productId,
    type: 'receipt',
    direction: 'out',
    purchaseQuantity: 1,
    reason: 'Compra'
  }), /Recebimentos devem adicionar saldo/);
});
