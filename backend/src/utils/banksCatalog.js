const CURATED_BRAZILIAN_BANKS = [
  { compe: '001', ispb: '00000000', nome_curto: 'Banco do Brasil', nome_completo: 'Banco do Brasil S.A.', swift_bic: 'BRASBRRJXXX' },
  { compe: '003', ispb: '04902979', nome_curto: 'BASA', nome_completo: 'Banco da Amazônia S.A. (BASA)', swift_bic: 'AMAZBRRJXXX' },
  { compe: '004', ispb: '07237373', nome_curto: 'BNB', nome_completo: 'Banco do Nordeste do Brasil S.A. (BNB)', swift_bic: 'BNBRBRRJXXX' },
  { compe: '033', ispb: '90400888', nome_curto: 'Santander', nome_completo: 'Banco Santander (Brasil) S.A.', swift_bic: 'BSCHBRSPXXX' },
  { compe: '041', ispb: '92702067', nome_curto: 'Banrisul', nome_completo: 'Banrisul (Banco do Estado do RS)', swift_bic: 'BRGSBRRSXXX' },
  { compe: '070', ispb: '00000208', nome_curto: 'BRB', nome_completo: 'BRB - Banco de Brasília S.A.', swift_bic: 'BRBSBRDFXXX' },
  { compe: '077', ispb: '00416968', nome_curto: 'Banco Inter', nome_completo: 'Banco Inter S.A.', swift_bic: 'ITEMBRSPXXX' },
  { compe: '102', ispb: '02332886', nome_curto: 'XP Investimentos', nome_completo: 'XP Investimentos CCTVM S.A.', swift_bic: 'XPINBRSPXXX' },
  { compe: '104', ispb: '00360305', nome_curto: 'Caixa Econômica Federal', nome_completo: 'Caixa Econômica Federal', swift_bic: 'CEFXBRSPXXX' },
  { compe: '121', ispb: '10664513', nome_curto: 'Agibank', nome_completo: 'Banco Agibank S.A.', swift_bic: 'Não possui próprio (opera via parceiros)' },
  { compe: '136', ispb: '00315557', nome_curto: 'Unicred', nome_completo: 'Unicred do Brasil', swift_bic: 'UCRD BRSPXXX' },
  { compe: '197', ispb: '16501555', nome_curto: 'Stone', nome_completo: 'Stone Pagamentos S.A.', swift_bic: 'Não possui próprio' },
  { compe: '208', ispb: '30306294', nome_curto: 'BTG Pactual', nome_completo: 'Banco BTG Pactual S.A.', swift_bic: 'BPACBRRJXXX' },
  { compe: '212', ispb: '92894922', nome_curto: 'Banco Original', nome_completo: 'Banco Original S.A.', swift_bic: 'ORGCBRSPXXX' },
  { compe: '218', ispb: '71027866', nome_curto: 'Banco BS2', nome_completo: 'Banco BS2 S.A.', swift_bic: 'BSCHBRSPXXX / BONSBRSPXXX' },
  { compe: '237', ispb: '60746948', nome_curto: 'Bradesco / Next', nome_completo: 'Banco Bradesco S.A. / Next', swift_bic: 'BBDEBRSPXXX' },
  { compe: '260', ispb: '18236120', nome_curto: 'Nubank', nome_completo: 'Nu Pagamentos S.A. (Nubank)', swift_bic: 'NUPABRSPXXX' },
  { compe: '290', ispb: '08561701', nome_curto: 'PagBank', nome_completo: 'PagBank (PagSeguro Internet S.A.)', swift_bic: 'Não possui próprio' },
  { compe: '323', ispb: '10573521', nome_curto: 'Mercado Pago', nome_completo: 'Mercado Pago IP Ltda.', swift_bic: 'Não possui próprio' },
  { compe: '335', ispb: '27098060', nome_curto: 'Banco Digio', nome_completo: 'Banco Digio S.A.', swift_bic: 'Opera via Bradesco (BBDEBRSPXXX)' },
  { compe: '336', ispb: '31872495', nome_curto: 'C6 Bank', nome_completo: 'Banco C6 S.A. (C6 Bank)', swift_bic: 'CSIXBRSPXXX' },
  { compe: '341', ispb: '60701190', nome_curto: 'Itaú / Iti', nome_completo: 'Itaú Unibanco S.A. / Iti', swift_bic: 'ITAUBRSPXXX' },
  { compe: '380', ispb: '22896431', nome_curto: 'PicPay Bank', nome_completo: 'PicPay Bank - Banco Múltiplo S.A.', swift_bic: 'Não possui próprio' },
  { compe: '422', ispb: '58160789', nome_curto: 'Banco Safra', nome_completo: 'Banco Safra S.A.', swift_bic: 'SAFRBRSPXXX' },
  { compe: '655', ispb: '59588111', nome_curto: 'Neon / Banco BV', nome_completo: 'Banco Neon / Votorantim (BV)', swift_bic: 'BVOTBRSPXXX' },
  { compe: '745', ispb: '33479023', nome_curto: 'Citibank', nome_completo: 'Banco Citibank S.A.', swift_bic: 'CITIBRSPXXX' },
  { compe: '748', ispb: '01181521', nome_curto: 'Sicredi', nome_completo: 'Banco Cooperativo Sicredi S.A.', swift_bic: 'BCSI BRRSXXX' },
  { compe: '756', ispb: '02038232', nome_curto: 'Sicoob', nome_completo: 'Banco Cooperativo Sicoob S.A.', swift_bic: 'BCOOBRSPXXX' }
];

async function upsertCuratedBanks(queryable) {
  for (const bank of CURATED_BRAZILIAN_BANKS) {
    await queryable.query(
      `INSERT INTO Bancos (compe, ispb, nome_curto, nome_completo, swift_bic, timestamp_atualizacao)
       VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
       ON CONFLICT (compe) DO UPDATE
       SET ispb = EXCLUDED.ispb,
           nome_curto = EXCLUDED.nome_curto,
           nome_completo = EXCLUDED.nome_completo,
           swift_bic = COALESCE(EXCLUDED.swift_bic, Bancos.swift_bic),
           timestamp_atualizacao = CURRENT_TIMESTAMP`,
      [bank.compe, bank.ispb, bank.nome_curto, bank.nome_completo, bank.swift_bic]
    );
  }
}

async function ensureDinheiroFisicoPreset(client, organizationId, userId = null) {
  // Replace untouched auto-seeded placeholders ('Carteira Principal', 'Conta Principal Loja') with 'Dinheiro Físico'
  await client.query(
    `UPDATE Conta c
     SET conta = 'Dinheiro Físico',
         tipo_conta = 'dinheiro',
         is_padrao = TRUE,
         id_cc = NULL,
         codigo_banco = NULL,
         banco = NULL,
         agencia = NULL,
         num_conta = NULL,
         digito = NULL
     WHERE c.id_organizacao = $1
       AND c.conta IN ('Carteira Principal', 'Conta Principal Loja')
       AND NOT EXISTS (SELECT 1 FROM Cartao k WHERE k.id_conta = c.id_conta)
       AND NOT EXISTS (SELECT 1 FROM Conta d WHERE d.id_organizacao = $1 AND d.tipo_conta = 'dinheiro' AND d.id_conta <> c.id_conta)`,
    [organizationId]
  );

  const existingCash = await client.query(
    `SELECT id_conta, is_padrao
     FROM Conta
     WHERE id_organizacao = $1
       AND (tipo_conta = 'dinheiro' OR LOWER(BTRIM(conta)) = 'dinheiro físico')
     ORDER BY is_padrao DESC, timestamp_criacao ASC
     LIMIT 1`,
    [organizationId]
  );

  if (existingCash.rows.length > 0) {
    const cashId = existingCash.rows[0].id_conta;
    const anyDefault = await client.query(
      'SELECT 1 FROM Conta WHERE id_organizacao = $1 AND is_padrao = TRUE LIMIT 1',
      [organizationId]
    );
    await client.query(
      `UPDATE Conta
       SET tipo_conta = 'dinheiro',
           id_cc = NULL,
           codigo_banco = NULL,
           banco = NULL,
           is_padrao = CASE WHEN $3 THEN TRUE ELSE is_padrao END
       WHERE id_conta = $1 AND id_organizacao = $2`,
      [cashId, organizationId, anyDefault.rows.length === 0]
    );
    return cashId;
  }

  const anyDefault = await client.query(
    'SELECT 1 FROM Conta WHERE id_organizacao = $1 AND is_padrao = TRUE LIMIT 1',
    [organizationId]
  );
  const makeDefault = anyDefault.rows.length === 0;

  const inserted = await client.query(
    `INSERT INTO Conta
       (conta, tipo_conta, saldo_inicial, is_padrao, id_cc, usuario_criacao, id_organizacao)
     VALUES ('Dinheiro Físico', 'dinheiro', 0.00, $1, NULL, $2, $3)
     RETURNING id_conta`,
    [makeDefault, userId, organizationId]
  );
  return inserted.rows[0]?.id_conta || null;
}

module.exports = {
  CURATED_BRAZILIAN_BANKS,
  upsertCuratedBanks,
  ensureDinheiroFisicoPreset
};
