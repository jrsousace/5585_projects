const express = require('express');
const router = express.Router();
const budgetController = require('../controllers/budgetController');
const ocrController = require('../controllers/ocrController');
const planningController = require('../controllers/planningController');
const authMiddleware = require('../middlewares/authMiddleware');
const { requirePermission } = require('../middlewares/permissionMiddleware');

router.use(authMiddleware);

router.get('/transactions', requirePermission('budget', 'read'), budgetController.getTransactions);
router.post('/transactions', requirePermission('budget', 'write'), budgetController.createTransaction);
router.put('/transactions/:id', requirePermission('budget', 'write'), budgetController.updateTransaction);

router.get('/planning', requirePermission('budget', 'read'), planningController.getPlanningOverview);
router.put('/planning/batch', requirePermission('budget', 'write'), planningController.upsertPlanningBatch);
router.post('/planning/copy', requirePermission('budget', 'write'), planningController.copyPlanningPeriod);

router.post('/ocr/extract', requirePermission('budget', 'write'), ocrController.extractDocument);
router.post('/ocr/commit', requirePermission('budget', 'write'), ocrController.commitDocument);

router.get('/faturas', requirePermission('budget', 'read'), ocrController.listImportedDocuments);
router.get('/faturas/:id/itens', requirePermission('budget', 'read'), ocrController.getImportedDocumentItems);
router.delete('/faturas/:id', requirePermission('budget', 'write'), ocrController.reverseImportedDocument);

router.get('/assinaturas', requirePermission('budget', 'read'), budgetController.getAssinaturas);

module.exports = router;
