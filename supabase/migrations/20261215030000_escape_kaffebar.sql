-- Kaffebaren. Merket ligger i merke_fremgang fra før. Behold eksisterende palasser.
insert into public.escape_plasser (kart, rom, plass, navn, hvor, gjenstand) values
  ('kaffebar', 1, 1, 'dørbjella', 'under dørbjella', 'En liten messingklokke på en fjær'),
  ('kaffebar', 1, 2, 'avisbunten', 'i avisbunten', 'Ferske aviser med hyssing rundt'),
  ('kaffebar', 1, 3, 'paraplystativet', 'i paraplystativet', 'En rød paraply i et høyt stativ'),
  ('kaffebar', 1, 4, 'menytavla', 'på menytavla', 'En svart tavle med en kritttegning av en kopp'),
  ('kaffebar', 1, 5, 'stumtjeneren', 'på stumtjeneren', 'En hattehylle på fot med en stråhatt'),
  ('kaffebar', 2, 1, 'kverna', 'i kverna', 'En glassbeholder med mørke bønner'),
  ('kaffebar', 2, 2, 'espressomaskinen', 'ved espressomaskinen', 'En kobbermaskin med to runde målere'),
  ('kaffebar', 2, 3, 'melkekanna', 'i melkekanna', 'Ei blank stålkanne med melkeskum'),
  ('kaffebar', 2, 4, 'koppetårnet', 'i koppetårnet', 'Fem skjeve kopper med blå kant'),
  ('kaffebar', 2, 5, 'kassa', 'i kassa', 'Et grønt kasseapparat med runde taster'),
  ('kaffebar', 3, 1, 'melsekken', 'i melsekken', 'En åpen sekk med en trespade'),
  ('kaffebar', 3, 2, 'eltebollen', 'i eltebollen', 'En gul bolle med hevet deig'),
  ('kaffebar', 3, 3, 'kjevla', 'under kjevla', 'Ei kjevle over et stykke deig'),
  ('kaffebar', 3, 4, 'ovnen', 'i ovnen', 'En steinovn med rund åpning'),
  ('kaffebar', 3, 5, 'bakerista', 'på bakerista', 'Ei rist med nystekte horn'),
  ('kaffebar', 4, 1, 'sitrontreet', 'i sitrontreet', 'Et lite tre med tre gule sitroner'),
  ('kaffebar', 4, 2, 'avisbordet', 'på avisbordet', 'En vifte av aviser i treholdere'),
  ('kaffebar', 4, 3, 'kurvstolen', 'i kurvstolen', 'En flettet stol med en stripete pute'),
  ('kaffebar', 4, 4, 'marmorbordet', 'på marmorbordet', 'Et rundt bord med en kopp og lesebriller'),
  ('kaffebar', 4, 5, 'fontenen', 'i fontenen', 'Et lite steinbasseng med en fisk av bronse')
on conflict (kart, rom, plass) do nothing;
