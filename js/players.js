/* =====================================================================
   RG ESPORTS — DATABASE GIOCATORI
   =====================================================================

   Questo è L'UNICO file da modificare per gestire i giocatori.
   Il sito (home, pagina Roster, pagina Academy, classifiche, contatori,
   profili) si aggiorna da solo leggendo questi due elenchi:

     - rgRoster   → giocatori di RG Roster   (pagina roster.html)
     - rgAcademy  → giocatori di RG Academy  (pagina academy.html)

   Non serve toccare HTML o CSS.

   ---------------------------------------------------------------------
   FORMATO DI UN GIOCATORE
   ---------------------------------------------------------------------

     {
       nickname: "RG | Esempio",   // nome mostrato sul sito (testo tra virgolette)
       trophies: 85000,            // coppe: numero SENZA punti (85000, non 85.000)
                                   //   in alternativa un testo, es. "61k"
       eloPeak: 6200,              // Elo Peak: numero SENZA punti
       eloRank: "Mitico III",      // rank competitivo (testo); null = "Non specificato"
       brawler: "Colt"             // brawler personale, scritto come nel gioco
     },

   Ogni giocatore è un oggetto tra { } e termina con una virgola.
   L'ordine nell'elenco NON conta: classifica e ordinamenti sono automatici.

   ---------------------------------------------------------------------
   OPERAZIONI COMUNI
   ---------------------------------------------------------------------

   • AGGIUNGERE un giocatore
       Copia una riga esistente, incollala dentro l'elenco giusto
       e cambia i valori.

   • ELIMINARE un giocatore
       Cancella la sua riga intera (da { fino a },).

   • MODIFICARE nickname / coppe / Elo Peak / rank
       Cambia solo il valore dopo i due punti.

   • CAMBIARE BRAWLER
       Scrivi il nuovo nome in "brawler". L'immagine viene presa da
       assets/brawlers/<nome-brawler>.png  (minuscolo, spazi → trattino).
         "Colt"     → assets/brawlers/colt.png
         "El Primo" → assets/brawlers/el-primo.png
         "R-T"      → assets/brawlers/r-t.png
         "Mr. P"    → assets/brawlers/mr-p.png
       Nella cartella ci sono già i ritratti di tutti i brawler.
       Se un'immagine manca, il sito mostra un segnaposto elegante.

   • IMMAGINE PERSONALIZZATA (facoltativo)
       Aggiungi la proprietà image a un giocatore:
         { nickname: "...", ..., brawler: "Colt", image: "assets/brawlers/colt-custom.png" }

   • SPOSTARE un giocatore da Academy a Roster (o viceversa)
       Taglia la sua riga da rgAcademy e incollala dentro rgRoster.

   ATTENZIONE: nei nickname le virgolette " vanno scritte \" e la barra
   rovesciata \ va scritta \\ (es. "Elfol\\N.C." viene mostrato Elfol\N.C.).
   ===================================================================== */


/* ---------------------------------------------------------------------
   RG ROSTER — team principale
   --------------------------------------------------------------------- */
const rgRoster = [
  { nickname: "TOXIC|FILIPPO", trophies: 140333, eloPeak: 4106, eloRank: "Diamante I", brawler: "Gale" },
  { nickname: "TTM | Dasymarco", trophies: 140000, eloPeak: 7228, eloRank: "Leggendario II", brawler: "Lola" },
  { nickname: "Désiré Doué 🇫🇷", trophies: 127320, eloPeak: 8855, eloRank: "Masters I", brawler: "Colt" },
  { nickname: "⛩️|$AM|⛩️", trophies: 127352, eloPeak: 5723, eloRank: "Mitico III", brawler: "R-T" },
  { nickname: "otrebla211 :):(", trophies: 116897, eloPeak: 8213, eloRank: "Leggendario II", brawler: "Fang" },
  { nickname: "leave me alone", trophies: 116030, eloPeak: 7762, eloRank: "Leggendario III", brawler: "Maisie" },
  { nickname: "£¥NARREGA£¥", trophies: 114345, eloPeak: 8198, eloRank: "Leggendario II", brawler: "Surge" },
  { nickname: "GrandEgzonBOSS", trophies: 114236, eloPeak: 4992, eloRank: "Mitico I", brawler: "Amber" },
  { nickname: "gxcrirossoblu", trophies: 113342, eloPeak: 8195, eloRank: "Leggendario III", brawler: "Gus" },
  { nickname: "TT: Medoxbs", trophies: 156143, eloPeak: 9014, eloRank: "Masters I", brawler: "Colt" },
  { nickname: "Nonex", trophies: 96008, eloPeak: 6587, eloRank: "Leggendario I", brawler: "Buster" },
  { nickname: "TTM | FEDE |", trophies: 98850, eloPeak: 8085, eloRank: "Leggendario II", brawler: "Poco" },
  { nickname: "TT: Luxet596j", trophies: 100854, eloPeak: 8304, eloRank: "Leggendario II", brawler: "Gigi" },
  { nickname: "RG | Berserker", trophies: 102343, eloPeak: 6511, eloRank: "Leggendario I", brawler: "Lou" },
  { nickname: "⛩️LUX🌴", trophies: 104370, eloPeak: 6258, eloRank: "Mitico III", brawler: "Shelly" },
  { nickname: "RG | PrimeShot", trophies: 104701, eloPeak: 6371, eloRank: "Leggendario I", brawler: "Sam" },
  { nickname: "LEGEND_YT", trophies: 105285, eloPeak: 6888, eloRank: "Mitico II", brawler: "Crow" },
  { nickname: "JORGE", trophies: 108337, eloPeak: 5533, eloRank: "Mitico III", brawler: "Spike" },
  { nickname: "long gone ale.", trophies: 109099, eloPeak: 11320, eloRank: "Pro", brawler: "Buster" },
  { nickname: "Elfol\\N.C.", trophies: 109305, eloPeak: 6651, eloRank: "Leggendario I", brawler: "Maisie" },
  { nickname: "HMB | Ultra", trophies: 92934, eloPeak: 6402, eloRank: "Leggendario I", brawler: "Mina" },
  { nickname: "CRG | er_belo_", trophies: 94608, eloPeak: 5907, eloRank: "Mitico III", brawler: "Mortis" },
  { nickname: "Tommo_b3st", trophies: 95630, eloPeak: 6007, eloRank: "Leggendario I", brawler: "Nani" },
  { nickname: "LL | Pocho Master", trophies: 95997, eloPeak: 5601, eloRank: "Mitico III", brawler: "Poco" },
  { nickname: "Magnus Carlsen", tag: "#J8V9VC9C", trophies: 80302, eloPeak: 10371, eloRank: "Masters III", brawler: "Shelly" },
  { nickname: "JONNY ❤️‍🩹", tag: "#9RGJ2CUUY", trophies: 143171, eloPeak: 8547, eloRank: "Masters I", brawler: "Poco" },
  { nickname: "Playboi Carti", tag: "#P09QVGPRC", trophies: 102609, eloPeak: 9282, eloRank: "Masters II", brawler: "Melodie" },
];


/* ---------------------------------------------------------------------
   RG ACADEMY — team di crescita
   --------------------------------------------------------------------- */
const rgAcademy = [
  { nickname: "pirro", trophies: 70774, eloPeak: 6200, eloRank: "Mitico III", brawler: "Rico" },
  { nickname: "RCriccardator", trophies: 71592, eloPeak: 5186, eloRank: "Diamante II", brawler: "Colette" },
  { nickname: "RQM | Flexing🐝", trophies: 73095, eloPeak: 7205, eloRank: "Mitico III", brawler: "Doug" },
  { nickname: "RG | Gioツ🔥", trophies: 79126, eloPeak: 6459, eloRank: "Leggendario I", brawler: "Surge" },
  { nickname: "LL | DEMON", trophies: 80255, eloPeak: 5887, eloRank: "Mitico III", brawler: "Lou" },
  { nickname: "RG | Ræper🌑", trophies: 81319, eloPeak: 6738, eloRank: "Mitico III", brawler: "Bonnie" },
  { nickname: "Burnout", trophies: 84964, eloPeak: 6500, eloRank: "Mitico II", brawler: "Sandy" },
  { nickname: "RG | HMB | Simonxゲ", trophies: 85798, eloPeak: 6112, eloRank: "Leggendario I", brawler: "Mortis" },
  { nickname: "MAT | TENSAI!?", trophies: 90164, eloPeak: 5891, eloRank: "Mitico III", brawler: "Mortis" },
  { nickname: "時崎 | Tokisaki", trophies: 96561, eloPeak: 6093, eloRank: "Leggendario I", brawler: "Colette" },
  { nickname: "LL | Davidstanger", trophies: 31704, eloPeak: 3524, eloRank: "Diamante II", brawler: "Colette" },
  { nickname: "BigBoss", trophies: 35106, eloPeak: 4422, eloRank: "Diamante III", brawler: "Fang" },
  { nickname: "TN | Matteo", trophies: 41695, eloPeak: 4557, eloRank: "Mitico I", brawler: "Griff" },
  { nickname: "JonnyCrab | 324", trophies: 53999, eloPeak: 4881, eloRank: "Mitico I", brawler: "Jessie" },
  { nickname: "RG | FrostEU", trophies: 54688, eloPeak: 10345, eloRank: "Masters III", brawler: "Bull" },
  { nickname: "魂 | Ribcage", trophies: 60812, eloPeak: 8291, eloRank: "Masters I", brawler: "Maisie" },
  { nickname: "時崎 | Nico", trophies: 67239, eloPeak: 4502, eloRank: "Mitico I", brawler: "Dynamike" },
  { nickname: "HeavenlyYonu", trophies: 68888, eloPeak: 6699, eloRank: "Mitico II", brawler: "Pearl" },
  { nickname: "Ace28", trophies: 69505, eloPeak: 8590, eloRank: "Masters I", brawler: "Colt" },
  { nickname: "Fear my damian", trophies: 3052, eloPeak: 4570, eloRank: "Mitico I", brawler: "Nita" },
  { nickname: "Giu_peppe 👅", trophies: 18466, eloPeak: 4506, eloRank: "Mitico I", brawler: "Dynamike" },
  { nickname: "FREDDO 💎", trophies: 20424, eloPeak: 4536, eloRank: "Diamante I", brawler: "Darryl" },
  { nickname: "月子", trophies: 23156, eloPeak: 5154, eloRank: "Mitico II", brawler: "Janet" },
  { nickname: "fra011", trophies: 26738, eloPeak: 5130, eloRank: "Mitico II", brawler: "El Primo" },
  { nickname: "LAFLAZUCCA", trophies: 30017, eloPeak: 4595, eloRank: "Mitico I", brawler: "Bibi" },
  { nickname: "RG | Looking", trophies: 61130, eloPeak: 6113, eloRank: "Leggendario I", brawler: "Surge" }
];