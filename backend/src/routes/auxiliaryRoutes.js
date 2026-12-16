const express = require('express');
const router = express.Router();
const auxiliaryController = require('../controllers/auxiliaryController');
const authMiddleware = require('../middlewares/authMiddleware');
const { requirePermission } = require('../middlewares/permissionMiddleware');

router.use(authMiddleware);

router.get('/centros-custo', requirePermission('budget', 'read'), auxiliaryController.getCentrosCusto);
router.post('/centros-custo', requirePermission('budget', 'write'), auxiliaryController.createCentroCusto);

router.get('/grupos', requirePermission('budget', 'read'), auxiliaryController.getGrupos);
router.post('/grupos', requirePermission('budget', 'write'), auxiliaryController.createGrupo);

router.get('/categorias', requirePermission('budget', 'read'), auxiliaryController.getCategorias);
router.post('/categorias', requirePermission('budget', 'write'), auxiliaryController.createCategoria);

router.get('/formas-pagamento', requirePermission('budget', 'read'), auxiliaryController.getFormasPagamento);
router.post('/formas-pagamento', requirePermission('budget', 'write'), auxiliaryController.createFormaPagamento);

router.get('/tipos-investimento', requirePermission('investments', 'read'), auxiliaryController.getTiposInvestimento);
router.post('/tipos-investimento', requirePermission('investments', 'write'), auxiliaryController.createTipoInvestimento);

router.get('/contas', requirePermission('budget', 'read'), auxiliaryController.getContas);
router.post('/contas', requirePermission('budget', 'write'), auxiliaryController.createConta);

router.get('/metas', requirePermission('budget', 'read'), auxiliaryController.getMetas);
router.post('/metas', requirePermission('budget', 'write'), auxiliaryController.createMeta);

router.get('/bancos', requirePermission('budget', 'read'), auxiliaryController.getBancos);

module.exports = router;
