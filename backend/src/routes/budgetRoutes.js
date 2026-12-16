const express = require('express');
const router = express.Router();
const budgetController = require('../controllers/budgetController');
const authMiddleware = require('../middlewares/authMiddleware');
const { requirePermission } = require('../middlewares/permissionMiddleware');

router.use(authMiddleware);

router.get('/transactions', requirePermission('budget', 'read'), budgetController.getTransactions);
router.post('/transactions', requirePermission('budget', 'write'), budgetController.createTransaction);
router.put('/transactions/:id', requirePermission('budget', 'write'), budgetController.updateTransaction);
router.get('/faturas', requirePermission('budget', 'read'), budgetController.getFaturas);
router.get('/assinaturas', requirePermission('budget', 'read'), budgetController.getAssinaturas);

module.exports = router;
