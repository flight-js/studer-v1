-- Huset. Merket ligger i merke_fremgang fra før. Behold eksisterende palasser.
insert into public.escape_plasser (kart, rom, plass, navn, hvor, gjenstand) values
  ('huset', 1, 1, 'støvlene', 'i støvlene', 'To gule gummistøvler med våte såler'),
  ('huset', 1, 2, 'knaggen', 'på knaggen', 'En lilla vindjakke med striper'),
  ('huset', 1, 3, 'telefonen', 'ved telefonen', 'En grønn telefon med dreieskive'),
  ('huset', 1, 4, 'nøkkelskapet', 'i nøkkelskapet', 'Et lite skap med en ugle på døra'),
  ('huset', 1, 5, 'skolesekken', 'i skolesekken', 'En rød sekk med blanke spenner'),
  ('huset', 2, 1, 'kalenderen', 'på kalenderen', 'En veggkalender fra 1986'),
  ('huset', 2, 2, 'brødboksen', 'i brødboksen', 'En kremgul metallboks med rullelokk'),
  ('huset', 2, 3, 'vaffeljernet', 'i vaffeljernet', 'Et oppslått jern med fem hjerter'),
  ('huset', 2, 4, 'kjøkkenvekta', 'på kjøkkenvekta', 'En rund vekt med et grønt eple'),
  ('huset', 2, 5, 'matpakka', 'i matpakka', 'En pakke i papir med blå strikk'),
  ('huset', 3, 1, 'bilderørs-TV-en', 'på TV-en', 'Et buet glass med et prøvebilde'),
  ('huset', 3, 2, 'platespilleren', 'på platespilleren', 'En svart plate med rød etikett'),
  ('huset', 3, 3, 'sofaen', 'i sofaen', 'En brun sofa med et heklet teppe'),
  ('huset', 3, 4, 'lysbildefremviseren', 'ved lysbildefremviseren', 'Et lite apparat med rundt magasin'),
  ('huset', 3, 5, 'lerretet', 'på lerretet', 'Et feriebilde av et rødt naust'),
  ('huset', 4, 1, 'kofferten', 'i kofferten', 'En grønn reisekoffert med klistremerker'),
  ('huset', 4, 2, 'skiene', 'mellom skiene', 'To treski lent mot skråtaket'),
  ('huset', 4, 3, 'globusen', 'på globusen', 'En globus med lys inni'),
  ('huset', 4, 4, 'kassettstativet', 'i kassettstativet', 'Et stativ med én gul kassett'),
  ('huset', 4, 5, 'spilleren', 'i spilleren', 'En åpen kassettspiller med skumputer på hodetelefonene')
on conflict (kart, rom, plass) do nothing;
