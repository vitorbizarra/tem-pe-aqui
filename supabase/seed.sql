-- Seed: common species in Brazil, with popular names, aliases and uses.
--
-- Scientific names were checked against currently accepted nomenclature (POWO / Flora
-- e Funga do Brasil) where there was confidence. Where there is real doubt the line
-- has "-- TODO: verify" and, if the doubt is about the species itself, the
-- scientific name is left null instead of made up.
--
-- Tags: cha, tempero, panc, fruta, medicinal, religioso, ornamental.
-- "medicinal" means traditional folk use, not a recommendation of use.

create function pg_temp.add_species(
  common_name text,
  scientific text,
  aliases text[],
  tag_list text[],
  descr text default null,
  yoruba text[] default '{}'
)
returns void
language plpgsql
as $$
declare
  sid uuid;
begin
  insert into public.species (scientific_name, main_common_name, description, status)
  values (scientific, common_name, descr, 'approved')
  returning id into sid;

  insert into public.species_names (species_id, name, kind)
  select sid, a, 'alias' from unnest(aliases) a
  on conflict (species_id, normalized_name) do nothing;

  insert into public.species_names (species_id, name, kind)
  select sid, y, 'yoruba' from unnest(yoruba) y
  on conflict (species_id, normalized_name) do nothing;

  insert into public.species_tags (species_id, tag_slug)
  select sid, t from unnest(tag_list) t;
end;
$$;

-- Tea, seasoning and religious-use herbs ---------------------------------------------

select pg_temp.add_species('Arruda', 'Ruta graveolens',
  array['ruta', 'arruda-fêmea', 'arruda-macho'],
  array['medicinal', 'religioso']);

select pg_temp.add_species('Guiné', 'Petiveria alliacea',
  array['erva-guiné', 'tipi', 'amansa-senhor', 'pipi', 'erva-de-alho'],
  array['medicinal', 'religioso'],
  'Tóxica se ingerida em grande quantidade.');

select pg_temp.add_species('Alecrim', 'Salvia rosmarinus',
  array['Rosmarinus officinalis', 'alecrim-de-horta', 'rosmarinho'],
  array['tempero', 'cha', 'medicinal', 'religioso']);

select pg_temp.add_species('Manjericão', 'Ocimum basilicum',
  array['basílico', 'manjericão-de-folha-larga', 'alfavaca-de-folha-larga'],
  array['tempero', 'religioso']);

select pg_temp.add_species('Alfavaca', 'Ocimum gratissimum',
  array['alfavacão', 'alfavaca-cravo', 'manjericão-cravo'],
  array['tempero', 'medicinal', 'religioso']);

select pg_temp.add_species('Boldo', 'Plectranthus barbatus',
  array['boldo-brasileiro', 'falso-boldo', 'boldo-de-jardim', 'tapete-de-oxalá', 'Coleus barbatus'],
  array['cha', 'medicinal', 'religioso']);

select pg_temp.add_species('Boldo-miúdo', 'Plectranthus neochilus',
  array['boldo-gambá', 'boldinho', 'boldo-rasteiro'],
  array['cha', 'medicinal', 'religioso']);

select pg_temp.add_species('Melissa', 'Melissa officinalis',
  array['erva-cidreira', 'erva-cidreira-verdadeira', 'cidreira'],
  array['cha', 'medicinal']);

select pg_temp.add_species('Erva-cidreira-de-arbusto', 'Lippia alba',
  array['erva-cidreira', 'cidreira', 'falsa-melissa', 'cidrão', 'alecrim-do-campo'],  -- TODO: verify "alecrim-do-campo" (also used for Baccharis dracunculifolia)
  array['cha', 'medicinal', 'religioso']);

select pg_temp.add_species('Capim-santo', 'Cymbopogon citratus',
  array['capim-limão', 'capim-cidreira', 'capim-cheiroso', 'erva-cidreira-de-capim', 'capim-cidrão'],
  array['cha', 'medicinal', 'religioso']);

select pg_temp.add_species('Hortelã', 'Mentha spicata',
  array['hortelã-comum', 'hortelã-verde', 'menta'],
  array['cha', 'tempero', 'medicinal']);

select pg_temp.add_species('Hortelã-pimenta', 'Mentha × piperita',
  array['menta-piperita', 'hortelã-apimentada'],
  array['cha', 'tempero', 'medicinal']);

select pg_temp.add_species('Poejo', 'Mentha pulegium',
  array['hortelã-do-campo'],
  array['cha', 'medicinal', 'religioso'],
  'Tóxico em doses altas; evitar na gravidez.');

-- TODO: verify. "Levante" is used for more than one mint; the most cited
-- scientific name is Mentha × piperita var. citrata (hortelã-levante), but
-- there is no consensus. Left without a scientific name on purpose.
select pg_temp.add_species('Levante', null,
  array['alevante', 'hortelã-levante', 'elevante'],
  array['religioso', 'cha']);

select pg_temp.add_species('Malvarisco', 'Plectranthus amboinicus',
  array['malvariço', 'hortelã-grosso', 'hortelã-da-folha-grossa', 'orégano-cubano', 'Coleus amboinicus'],
  array['medicinal', 'tempero', 'cha']);

select pg_temp.add_species('Colônia', 'Alpinia zerumbet',
  array['alpínia', 'gengibre-concha', 'flor-de-colônia', 'vindicá'],
  array['cha', 'medicinal', 'religioso', 'ornamental']);

select pg_temp.add_species('Louro', 'Laurus nobilis',
  array['loureiro', 'louro-de-tempero'],
  array['tempero', 'religioso']);

select pg_temp.add_species('Funcho', 'Foeniculum vulgare',
  array['erva-doce', 'erva-doce-de-horta'],
  array['tempero', 'cha']);

select pg_temp.add_species('Camomila', 'Matricaria chamomilla',
  array['maçanilha', 'camomila-alemã'],
  array['cha', 'medicinal']);

select pg_temp.add_species('Sálvia', 'Salvia officinalis',
  array['salva', 'sálvia-de-jardim'],
  array['tempero', 'cha', 'medicinal']);

select pg_temp.add_species('Orégano', 'Origanum vulgare',
  array['orégão'],
  array['tempero']);

select pg_temp.add_species('Cebolinha', 'Allium fistulosum',
  array['cebolinha-verde', 'cebolinha-de-cheiro'],
  array['tempero']);

select pg_temp.add_species('Salsa', 'Petroselinum crispum',
  array['salsinha', 'cheiro-verde'],
  array['tempero']);

select pg_temp.add_species('Coentro', 'Coriandrum sativum',
  array['coendro'],
  array['tempero']);

select pg_temp.add_species('Gengibre', 'Zingiber officinale',
  array['mangarataia'],
  array['tempero', 'cha', 'medicinal']);

select pg_temp.add_species('Açafrão-da-terra', 'Curcuma longa',
  array['cúrcuma', 'açafrão', 'gengibre-amarelo'],
  array['tempero', 'medicinal']);

-- Backyard medicinal plants -----------------------------------------------------------

select pg_temp.add_species('Babosa', 'Aloe vera',
  array['aloe', 'aloe-vera', 'Aloe barbadensis'],
  array['medicinal', 'ornamental'],
  'Uso tradicional externo; a ingestão do látex pode ser tóxica.');

select pg_temp.add_species('Saião', 'Kalanchoe crenata',  -- TODO: verify (also identified as Kalanchoe brasiliensis)
  array['folha-da-costa', 'erva-da-costa', 'coerana'],  -- TODO: verify "coerana"
  array['medicinal', 'religioso'],
  null,
  array['òdúndún']);  -- TODO: verify Yoruba spelling

select pg_temp.add_species('Folha-da-fortuna', 'Kalanchoe pinnata',
  array['coirama', 'milagre-de-são-joaquim', 'folha-grossa', 'Bryophyllum pinnatum'],
  array['medicinal', 'ornamental']);

select pg_temp.add_species('Mastruz', 'Dysphania ambrosioides',
  array['mastruço', 'erva-de-santa-maria', 'Chenopodium ambrosioides'],
  array['medicinal'],
  'Tóxico em doses altas.');

select pg_temp.add_species('Picão', 'Bidens pilosa',
  array['picão-preto', 'carrapicho', 'cuambu'],
  array['medicinal', 'panc', 'cha']);

select pg_temp.add_species('Tanchagem', 'Plantago major',
  array['tansagem', 'transagem', 'tanchás', 'plantago'],
  array['medicinal', 'panc', 'cha']);

select pg_temp.add_species('Pata-de-vaca', 'Bauhinia forficata',
  array['unha-de-vaca', 'casco-de-vaca'],
  array['cha', 'medicinal']);

select pg_temp.add_species('Espinheira-santa', 'Monteverdia ilicifolia',
  array['Maytenus ilicifolia', 'cancerosa', 'espinheira-divina'],
  array['cha', 'medicinal']);

select pg_temp.add_species('Aroeira', 'Schinus terebinthifolia',
  array['aroeira-vermelha', 'aroeira-pimenteira', 'pimenta-rosa', 'aroeira-mansa', 'Schinus terebinthifolius'],
  array['medicinal', 'religioso', 'tempero']);

-- Religious use and ornamentals ---------------------------------------------------------

select pg_temp.add_species('Espada-de-são-jorge', 'Dracaena trifasciata',
  array['espada-de-ogum', 'espada-de-iansã', 'espada-de-santa-bárbara', 'língua-de-sogra', 'Sansevieria trifasciata'],
  array['religioso', 'ornamental'],
  'Tóxica para pets se ingerida.');

select pg_temp.add_species('Lança-de-são-jorge', 'Dracaena angolensis',
  array['lança-de-ogum', 'espada-redonda', 'Sansevieria cylindrica'],
  array['religioso', 'ornamental']);

select pg_temp.add_species('Comigo-ninguém-pode', 'Dieffenbachia seguine',
  array['aningapara', 'Dieffenbachia picta'],
  array['religioso', 'ornamental'],
  'Tóxica: não ingerir; a seiva irrita pele e mucosas.');

select pg_temp.add_species('Peregum', 'Dracaena fragrans',
  array['pau-d''água', 'nativo', 'coqueiro-de-vênus'],  -- TODO: verify "coqueiro-de-vênus"
  array['religioso', 'ornamental'],
  null,
  array['pèrègún']);  -- TODO: verify Yoruba spelling

select pg_temp.add_species('Pinhão-roxo', 'Jatropha gossypiifolia',
  array['pião-roxo', 'peão-roxo', 'batata-de-téu'],  -- TODO: verify "batata-de-téu"
  array['religioso', 'ornamental'],
  'Tóxico: sementes e seiva não devem ser ingeridas.');

-- PANC -------------------------------------------------------------------------------

select pg_temp.add_species('Ora-pro-nóbis', 'Pereskia aculeata',
  array['lobrobô', 'carne-de-pobre', 'orabrobó'],
  array['panc', 'medicinal']);

select pg_temp.add_species('Taioba', 'Xanthosoma taioba',  -- TODO: verify (many sources still use Xanthosoma sagittifolium)
  array['taiova', 'mangarito-gigante'],  -- TODO: verify "mangarito-gigante"
  array['panc'],
  'As folhas só podem ser consumidas cozidas.');

select pg_temp.add_species('Peixinho', 'Stachys byzantina',
  array['peixinho-da-horta', 'lambari', 'orelha-de-coelho', 'orelha-de-lebre'],
  array['panc', 'ornamental']);

select pg_temp.add_species('Vinagreira', 'Hibiscus sabdariffa',
  array['hibisco', 'caruru-azedo', 'rosela', 'azedinha', 'quiabo-roxo'],
  array['panc', 'cha']);

select pg_temp.add_species('Beldroega', 'Portulaca oleracea',
  array['bredo-de-porco', 'onze-horas-da-horta'],  -- TODO: verify "onze-horas-da-horta"
  array['panc']);

select pg_temp.add_species('Serralha', 'Sonchus oleraceus',
  array['chicória-brava', 'serralha-lisa'],
  array['panc']);

select pg_temp.add_species('Bertalha', 'Basella alba',
  array['espinafre-indiano', 'bertalha-verde'],
  array['panc']);

select pg_temp.add_species('Capuchinha', 'Tropaeolum majus',
  array['chagas', 'nastúrcio', 'flor-de-chagas'],
  array['panc', 'ornamental']);

-- Fruits ------------------------------------------------------------------------------

select pg_temp.add_species('Pitanga', 'Eugenia uniflora',
  array['pitangueira', 'pitanga-vermelha'],
  array['fruta', 'cha', 'medicinal']);

select pg_temp.add_species('Amora', 'Morus nigra',  -- TODO: verify (street mulberries may also be Morus alba)
  array['amoreira', 'amora-preta', 'amora-de-árvore'],
  array['fruta', 'cha']);

select pg_temp.add_species('Goiaba', 'Psidium guajava',
  array['goiabeira', 'goiaba-vermelha', 'goiaba-branca'],
  array['fruta', 'cha', 'medicinal']);

select pg_temp.add_species('Jabuticaba', 'Plinia cauliflora',
  array['jabuticabeira', 'jaboticaba', 'Myrciaria cauliflora'],
  array['fruta']);

select pg_temp.add_species('Manga', 'Mangifera indica',
  array['mangueira'],
  array['fruta']);

select pg_temp.add_species('Acerola', 'Malpighia emarginata',
  array['aceroleira', 'cereja-das-antilhas'],
  array['fruta']);

select pg_temp.add_species('Jambo', 'Syzygium malaccense',
  array['jambo-vermelho', 'jambeiro'],
  array['fruta']);

select pg_temp.add_species('Caju', 'Anacardium occidentale',
  array['cajueiro'],
  array['fruta']);

select pg_temp.add_species('Banana', 'Musa × paradisiaca',  -- TODO: verify (backyard varieties are Musa acuminata × M. balbisiana hybrids)
  array['bananeira', 'pacova'],
  array['fruta', 'panc']);
