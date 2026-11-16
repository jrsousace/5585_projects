const express = require('express');
const router = express.Router();
const kitchenInventoryController = require('../controllers/kitchenInventoryController');
const authMiddleware = require('../middlewares/authMiddleware');
const { requirePermission } = require('../middlewares/permissionMiddleware');

router.use(authMiddleware);

router.get(
  '/inventory',
  requirePermission('kitchen', 'read'),
  kitchenInventoryController.getInventory
);
router.post(
  '/inventory/products',
  requirePermission('kitchen', 'write'),
  kitchenInventoryController.createProduct
);
router.post(
  '/inventory/recipes',
  requirePermission('kitchen', 'write'),
  kitchenInventoryController.createRecipe
);
router.post(
  '/inventory/production',
  requirePermission('kitchen', 'write'),
  kitchenInventoryController.createProductionOrder
);
router.post(
  '/inventory/losses',
  requirePermission('kitchen', 'write'),
  kitchenInventoryController.createLoss
);
router.post(
  '/inventory/movements',
  requirePermission('kitchen', 'write'),
  kitchenInventoryController.createStockMovement
);
router.post(
  '/inventory/sales',
  requirePermission('kitchen', 'write'),
  kitchenInventoryController.createSaleMovement
);

module.exports = router;
