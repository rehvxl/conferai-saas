-- Alterações na cópia do banco oficial para a segunda bateria do Simples (`alterar.ts`).
-- A tabela oficial só tem vigências abertas desde 2027-01-01, nenhum empate e nenhum fim de vigência: sem estas
-- alterações a bateria não discrimina a lógica de vigência do motor. O JAR responde sobre o banco alterado e o
-- motor recebe as mesmas tabelas alteradas; os dois têm de continuar idênticos.
pragma foreign_keys = off;

-- A situação tributária da classificação 000001 vence em 2027-12-31 (a crítica de NCM/NBS depois dela vira FALHA_TECNICA).
update SITUACAO_TRIBUTARIA set SITR_FIM_VIGENCIA = '2027-12-31'
  where SITR_ID = (select CLTR_SITR_ID from CLASSIFICACAO_TRIBUTARIA where CLTR_CD = '000001' limit 1);
-- Metade dos tratamentos com ajuste (VSN-027) termina em 2028-12-31.
update TRATAMENTO_TRIBUTARIO set TRTR_FIM_VIGENCIA = '2028-12-31' where TRTR_IN_POSSUI_AJUSTE = 1 and TRTR_ID % 2 = 0;
-- Transição de compra governamental sobreposta: vale a de início mais recente.
insert into TRANSICAO_ALIQUOTA_COMPRA_GOV_SIMPLES_NACIONAL (TACG_FATOR, TACG_INICIO_VIGENCIA, TACG_FIM_VIGENCIA)
  values (0.5, '2027-06-01', '2029-12-31');
-- Um quinto dos NCM e das NBS deixa de vigorar em 2028-12-31.
update NCM set NCM_FIM_VIGENCIA = '2028-12-31' where rowid % 5 = 0;
update NBS set NBS_FIM_VIGENCIA = '2028-12-31' where rowid % 5 = 0;
-- Um terço dos vínculos atividade × documento termina em 2029-12-31.
update TIPO_DFE_ATIVIDADE_SIMPLES_NACIONAL set TDAS_FIM_VIGENCIA = '2029-12-31' where TDAS_ID % 3 = 0;
-- O regime de excesso de sublimite e um enquadramento de CRT terminam.
update REGIME_APURACAO_SIMPLES_NACIONAL set RASN_FIM_VIGENCIA = '2028-12-31' where RASN_CD = 'SN_SUBLIMITE';
update ENQUADRAMENTO_REGIME_SIMPLES_NACIONAL set ERSN_FIM_VIGENCIA = '2030-12-31' where ERSN_ID = 4;
-- A atividade 05 termina em 2028-12-31.
update ATIVIDADE_SIMPLES_NACIONAL set ATSN_FIM_VIGENCIA = '2028-12-31' where ATSN_CATIVSN = '05';
-- Um quarto dos vínculos classificação × documento e um nono das classificações terminam.
update TIPO_DFE_CLASSIFICACAO set TDCL_FIM_VIGENCIA = '2029-12-31' where TDCL_ID % 4 = 0;
update CLASSIFICACAO_TRIBUTARIA set CLTR_FIM_VIGENCIA = '2030-12-31' where CLTR_ID % 9 = 0;
-- Linha do tipo de receita 1 com o vocabulário CRT a partir de 2030: ela passa a valer antes da linha padrão.
insert into TIPO_RECEITA_BRUTA_SIMPLES_NACIONAL
  (TRBS_CD, TRBS_DESCRICAO, TRBS_IN_COMPOE_RECEITA, TRBS_IN_IS_COMPOE_RECEITA, TRBS_FATOR_RECEITA,
   TRBS_IN_PENDENTE_SUSPENSO, TRBS_IN_EXIGE_ALIQUOTA, TRBS_IN_VEDADO_NAO_TRIBUTAVEL, TRBS_INICIO_VIGENCIA,
   TRBS_VOCABULARIO_REGIME)
  values (1, 'Receita bruta - interna (alterada)', 1, 0, 0.5, 0, 1, 1, '2030-01-01', 'CRT');
