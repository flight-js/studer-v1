-- Salen. Merket ligger i merke_fremgang fra før. Behold eksisterende palasser.
insert into public.escape_plasser (kart, rom, plass, navn, hvor, gjenstand) values
  ('salen', 1, 1, 'billettluka', 'i billettluka', 'En buet messingluke med en blå billettrull'),
  ('salen', 1, 2, 'garderoben', 'i garderoben', 'En enslig rød regnfrakk på en krok'),
  ('salen', 1, 3, 'bysten', 'ved bysten', 'Et marmorhode på en grønn sokkel'),
  ('salen', 1, 4, 'trappa', 'i trappa', 'En bred steintrapp med et gyllent gelender'),
  ('salen', 1, 5, 'klokka', 'under klokka', 'Et rundt ur med svarte romertall'),
  ('salen', 2, 1, 'fløyelstauet', 'ved fløyelstauet', 'To stolper med et rødt tau mellom'),
  ('salen', 2, 2, 'den tomme plassen', 'på den tomme plassen', 'Et lyst rektangel på den røde veggen'),
  ('salen', 2, 3, 'vaktstolen', 'på vaktstolen', 'En høy eikestol med en blå uniformslue'),
  ('salen', 2, 4, 'radioen', 'ved radioen', 'En bærbar radio på en smal hylle'),
  ('salen', 2, 5, 'avisa', 'i avisa', 'En oppslått avis fra 1911 i en glassmonter'),
  ('salen', 3, 1, 'staffeliet', 'på staffeliet', 'En halvferdig kopi av et landskap'),
  ('salen', 3, 2, 'penselglasset', 'i penselglasset', 'Et glass med fem lange pensler'),
  ('salen', 3, 3, 'forstørrelsesglasset', 'under forstørrelsesglasset', 'En stor linse på en svingarm'),
  ('salen', 3, 4, 'gullbladene', 'på gullbladene', 'Et åpent hefte med flak av bladgull'),
  ('salen', 3, 5, 'rammestativet', 'i rammestativet', 'Tre utskårne rammer på høykant'),
  ('salen', 4, 1, 'transportkassa', 'i transportkassa', 'En tom trekasse med fôr av filt'),
  ('salen', 4, 2, 'gardinen', 'bak gardinen', 'Et grønt silkeforheng med snor'),
  ('salen', 4, 3, 'Mona Lisa', 'foran Mona Lisa', 'En gjengivelse av portrettet i forgylt ramme'),
  ('salen', 4, 4, 'benken', 'på benken', 'En lang benk trukket i mørkt skinn'),
  ('salen', 4, 5, 'gjesteboka', 'i gjesteboka', 'Ei bok med et rødt lesebånd')
on conflict (kart, rom, plass) do nothing;
