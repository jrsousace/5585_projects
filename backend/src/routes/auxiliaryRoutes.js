const express = require('express');
const router = express.Router();
const auxiliaryController = require('../controllers/auxiliaryController');
const authMiddleware = require('../middlewares/authMiddleware');
const { requirePermission } = require('../middlewares/permissionMiddleware');

router.use(authMiddleware);

router.get('/centros-custo', requirePermission('budget', 'read'), auxiliaryController.getCentrosCusto);
router.post('/centros-custo', requirePermission('budget', 'write'), auxiliaryController.createCentroCusto);
router.put('/centros-custo/:id', requirePermission('budget', 'write'), auxiliaryController.updateCentroCusto);

router.get('/grupos', requirePermission('budget', 'read'), auxiliaryController.getGrupos);
router.post('/grupos', requirePermission('budget', 'write'), auxiliaryController.createGrupo);
router.put('/grupos/:id', requirePermission('budget', 'write'), auxiliaryController.updateGrupo);

router.get('/categorias', requirePermission('budget', 'read'), auxiliaryController.getCategorias);
router.post('/categorias', requirePermission('budget', 'write'), auxiliaryController.createCategoria);
router.put('/categorias/:id', requirePermission('budget', 'write'), auxiliaryController.updateCategoria);

router.get('/formas-pagamento', requirePermission('budget', 'read'), auxiliaryController.getFormasPagamento);
router.post('/formas-pagamento', requirePermission('budget', 'write'), auxiliaryController.createFormaPagamento);
router.put('/formas-pagamento/:id', requirePermission('budget', 'write'), auxiliaryController.updateFormaPagamento);

router.get('/tipos-investimento', requirePermission('investments', 'read'), auxiliaryController.getTiposInvestimento);
router.post('/tipos-investimento', requirePermission('investments', 'write'), auxiliaryController.createTipoInvestimento);
router.put('/tipos-investimento/:id', requirePermission('investments', 'write'), auxiliaryController.updateTipoInvestimento);

router.get('/contas', requirePermission('budget', 'read'), auxiliaryController.getContas);
router.post('/contas', requirePermission('budget', 'write'), auxiliaryController.createConta);
router.put('/contas/:id', requirePermission('budget', 'write'), auxiliaryController.updateConta);

router.get('/cartoes', requirePermission('budget', 'read'), auxiliaryController.getCartoes);
router.post('/cartoes', requirePermission('budget', 'write'), auxiliaryController.createCartao);
router.put('/cartoes/:id', requirePermission('budget', 'write'), auxiliaryController.updateCartao);

router.get('/metas', requirePermission('budget', 'read'), auxiliaryController.getMetas);
router.post('/metas', requirePermission('budget', 'write'), auxiliaryController.createMeta);
router.put('/metas/:id', requirePermission('budget', 'write'), auxiliaryController.updateMeta);
router.delete('/metas/:id', requirePermission('budget', 'write'), auxiliaryController.deleteMeta);

router.get('/bancos', requirePermission('budget', 'read'), auxiliaryController.getBancos);
router.post('/bancos', requirePermission('budget', 'write'), auxiliaryController.upsertBanco);
router.put('/bancos/:compe', requirePermission('budget', 'write'), auxiliaryController.upsertBanco);
router.post('/bancos/sync', requirePermission('budget', 'write'), auxiliaryController.syncBancos);

module.exports = router;
