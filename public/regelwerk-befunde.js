// Befunde aus der Durchsicht von V717 (28.12.2026). Von Hand, ändern sich nicht mit dem Code: Erledigtes hier löschen.
export const AUDIT = [
  {"id":"audit-v717-10","cls":"Prüfen","text":"Zweiter Klick auf „Erobern“ bricht die Zielwahl in Leiste und Taste 5 ab, im Wellenfenster nicht.","checked":"Am 28.12. im Code von V717 gelesen, nicht im Spiel angesehen (game.js:305, game.js:997)."},
  {"id":"audit-v717-11","cls":"Fehler","text":"„Wer zuerst 5.000 Punkte hat“; es sind 4.000 (neues Classic 10.000, 2 gegen 2 5.000).","checked":"Am 28.12. im Code von V717 gelesen und nachgeprüft, nicht im Spiel angesehen (tutorial.js:41, houses.js:25)."},
  {"id":"audit-v717-12","cls":"Fehler","text":"Stufe IV „10 Plätze“; es sind 7.","checked":"Am 28.12. im Code von V717 gelesen und nachgeprüft, nicht im Spiel angesehen (tutorial.js:48, rt-cards.js:16)."},
  {"id":"audit-v717-13","cls":"Fehler","text":"„Höchstens fünf Befestigungen, je Art zwei“; es sind 10 und 3.","checked":"Am 28.12. im Code von V717 gelesen und nachgeprüft, nicht im Spiel angesehen (tutorial.js:54, rt.js:58)."},
  {"id":"audit-v717-14","cls":"Fehler","text":"Lufteinheiten dürften nicht in den feindlichen Endstreifen; sie fliegen hinein und bringen Punkte.","checked":"Am 28.12. im Code von V717 gelesen, nicht im Spiel angesehen (tutorial.js:42)."},
  {"id":"audit-v717-15","cls":"Fehler","text":"Fraktionserklärung nennt AURORA, alte Boni und einen „Pionier“.","checked":"Am 28.12. im Code von V717 gelesen, nicht im Spiel angesehen (tutorial.js:43)."},
  {"id":"audit-v717-16","cls":"Fehler","text":"Englisch nennt Luftschlag und EMP mit je 250.000.","checked":"Am 28.12. im Code von V717 gelesen, nicht im Spiel angesehen (tutorial.js:60)."},
  {"id":"audit-v717-25","cls":"Prüfen","text":"HUM-R gegen Tigr (beide Tier II): 350.000 zu 220.000, Schaden/s 171 zu 86, gegen Panzerung 10 sind es 91 zu 8,6.","checked":"Am 28.12. im Code von V717 gelesen, nicht im Spiel angesehen (sim.js:107, sim.js:112)."},
  {"id":"audit-v717-26","cls":"Prüfen","text":"DARIA-2 verlangt die meisten Chips (200); die Volga reicht weiter bei etwa gleichem Schaden.","checked":"Am 28.12. im Code von V717 gelesen, nicht im Spiel angesehen (rt-cards.js:89)."},
  {"id":"audit-v717-27","cls":"Fehler","text":"Molotow-Werfer klingt beim Werfen wie eine Gewehrsalve.","checked":"Am 28.12. im Code von V717 gelesen, nicht im Spiel angesehen (sound-keys.js:6)."},
  {"id":"audit-v717-28","cls":"Prüfen","text":"Cobra hat nur einen künstlichen Schusston.","checked":"Am 28.12. im Code von V717 gelesen, nicht im Spiel angesehen (sound-keys.js:6)."},
  {"id":"audit-v717-30","cls":"Widerspruch","text":"HUM-R-Kommentar nennt alte Werte.","checked":"Am 28.12. im Code von V717 gelesen, nicht im Spiel angesehen (sim.js:111)."},
  {"id":"audit-v717-31","cls":"Widerspruch","text":"DARIA-2-Kommentar sagt „Entwurf, nicht kaufbar“.","checked":"Am 28.12. im Code von V717 gelesen, nicht im Spiel angesehen (sim.js:108)."},
  {"id":"audit-v717-flammen","cls":"Fehler","text":"Zwei große Flammen schwebten in einem Spiel über dem Feld (beide Krasny Vektor, kurz nach Start).","checked":"Von Ben am 28.12. gesehen; nachgestellt ließ es sich noch nicht, Ursache offen."},
];
