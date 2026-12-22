# Zárobky 6.1

[Otvoriť aplikáciu](https://jakubfarkas-gwtweblease.github.io/Zarobky-6/)

Slovenský denník smien a objednávok pre Bolt, Wolt a Bistro. Funguje bez účtu a bez externých knižníc. Záznamy zostávajú v zariadení. Repozitár ani GitHub Pages ich neprijímajú.

## Prvé spustenie

1. V Safari otvor odkaz, ťukni na Zdieľať a vyber Pridať na plochu.
2. Prvýkrát otvor aplikáciu z plochy s internetom. V nastaveniach počkaj na „Pripravené aj bez internetu“. Potom ju môžeš otvoriť aj bez pripojenia, pokiaľ systém nevymaže uložené súbory.
3. V pôvodnej aplikácii vyber Export CSV. V novej aplikácii z plochy použi Nastavenia → Importovať CSV. Skontroluj súčty a potvrď. Identické objednávky a samostatné príplatky zo starej verzie sa vynechajú. Kompenzácia na objednávke zostáva zahrnutá raz.
4. Pravidelne si ulož úplnú zálohu do Súborov. CSV obsahuje len objednávky. Úplná záloha obsahuje aj jednotlivé smeny a pauzy. Lokálne kópie neprežijú vymazanie dát aplikácie.

## Počas smeny

- Slnko v hornej lište prepína výraznejší kontrast. Na zadanie objednávky ťukni na platformu, zadaj sumu a potvrď. Ak si nezačal smenu ručne, prvá nová objednávka ju spustí. Nová objednávka počas pauzy obnoví smenu.
- Dvojitá objednávka má jednu sumu a dve doručenia. Kompenzácie sa pripočítavajú k základnej sume. Pri ďalšom zápise môžeš vybrať pripočítanie alebo nahradenie.
- Tlačidlá Čakám a Odchod merajú čas pri reštaurácii. Vlastné orientačné pravidlá z predošlej verzie sú 15 minút pre Bolt a 7 minút pre Bistro, potom 0,20 € za celú minútu do 2 €. Odhad treba potvrdiť.
- Prehľad používa miestny dátum doručenia. Hodinovka smeny zahŕňa peniaze za doručenia počas meraných úsekov, vrátane čakania a bez páuz. Hodinovka platformy vychádza z času dokončených objednávok. Súbežné intervaly sa v rámci platformy spájajú.
- Nad platformami máš stále tlačidlá Nič a Double. Nič pripraví správu „Zatiaľ nič“. Double zdieľa otvorené objednávky a súčet.
- Šípka na karte zdieľa konkrétnu objednávku. Kôš ju hneď vymaže. Po vymazaní aj doručení máš 5 sekúnd na vrátenie každej zmeny. Ťuknutím na názov otvoríš detail.
- Na karte so zárobkom alebo v nastaveniach si môžeš vybrať Bratislavu, Tatry, more, vlastnú fotku alebo kartu bez obrázka. Výber aj zmenšená kópia vlastnej fotky zostanú len v tomto zariadení.

## Vývoj

Statické súbory v koreňovom priečinku. Testy spustíš cez `TZ=Europe/Bratislava node --test test.mjs` v Node.js 24. Parameter `?skuska` otvorí oddelenú testovaciu databázu. Pri novej verzii zmeň identifikátor cache v `sw.js`. Do repozitára neukladaj výpisy ani zálohy.
