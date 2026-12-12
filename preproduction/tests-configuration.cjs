const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const dossier = __dirname;
const source = fs.readFileSync(path.join(dossier, "configuration.js"), "utf8") + `
globalThis.__test = { cleServeur, cleServeurHistorique, lireServeurPreproduction, lireServeurHistorique, ouvrirPreproduction };
`;
const serveurTest = "https://script.google.com/macros/s/test-unique/exec";
const serveurProduction = "https://script.google.com/macros/s/production-unique/exec";

function stockage(valeurs = {}) {
  const donnees = new Map(Object.entries(valeurs));
  return {
    getItem: cle => donnees.get(cle) || null,
    setItem: (cle, valeur) => donnees.set(cle, valeur),
    removeItem: cle => donnees.delete(cle),
    donnees
  };
}

function charger({ local = {}, session = {}, environnement = "revis-facile-test-v1" } = {}) {
  const champ = { value: "", disabled: false };
  const bouton = { disabled: false };
  const etat = { textContent: "" };
  const formulaire = { addEventListener() {} };
  const localStorage = stockage(local);
  const sessionStorage = stockage(session);
  const location = {
    href: "https://jennyden10-oss.github.io/revis-facile-preproduction/?configuration",
    assignee: null,
    assign(valeur) { this.assignee = valeur; }
  };
  const contexte = {
    URL, AbortController, clearTimeout, setTimeout,
    localStorage, sessionStorage, location,
    document: { getElementById: id => ({ serveur: champ, continuer: bouton, etatConfiguration: etat, configuration: formulaire })[id] },
    fetch: async () => ({ ok: true, json: async () => ({ environnement }) })
  };
  vm.runInNewContext(source, contexte);
  return { ...contexte, champ, bouton, etat, localStorage, sessionStorage };
}

const clePreproduction = "revisFacilePreproduction:/revis-facile-preproduction/";

// La clé isolée est prioritaire sur toute ancienne clé générique.
let page = charger({ local: { [clePreproduction]: serveurTest, revisFacileAdresse: serveurProduction } });
assert.equal(page.__test.cleServeur, clePreproduction);
assert.equal(page.champ.value, serveurTest);

// Une clé générique est affichée pour faciliter la migration, sans appel réseau
// ni redirection automatique vers un serveur potentiellement de production.
page = charger({ local: { revisFacileAdresse: serveurProduction } });
assert.equal(page.champ.value, serveurProduction);
assert.equal(page.location.assignee, null);

// Sans adresse, seul l'écran de première configuration est disponible.
page = charger();
assert.equal(page.champ.value, "");
assert.equal(page.location.assignee, null);

// Une configuration explicite est vérifiée comme serveur TEST puis mémorisée.
(async () => {
  page = charger();
  page.champ.value = serveurTest;
  await page.__test.ouvrirPreproduction();
  assert.equal(page.localStorage.getItem(clePreproduction), serveurTest);
  assert.equal(page.sessionStorage.getItem(clePreproduction), serveurTest);
  assert.equal(page.location.assignee, "./application.html");

  // Un serveur de production ne peut pas être enregistré : le contrôle serveur
  // impose le marqueur propre au déploiement TEST.
  page = charger({ environnement: "revis-facile-production-v1" });
  page.champ.value = serveurProduction;
  await page.__test.ouvrirPreproduction();
  assert.equal(page.localStorage.getItem(clePreproduction), null);
  assert.match(page.etat.textContent, /ne correspond pas au serveur de préproduction/);

  const application = fs.readFileSync(path.join(dossier, "..", "index.html"), "utf8");
  const chargeur = fs.readFileSync(path.join(dossier, "application-config.js"), "utf8");
  // La session reste associée à l'adresse réellement validée, sans effacer les
  // anciennes données locales lors de la mise à jour de l'interface.
  assert.match(application, /revisFacileSession:" \+ ADRESSE_APPS_SCRIPT/);
  assert.match(chargeur, /sessionStorage\.getItem\(cle\) \|\| localStorage\.getItem\(cle\)/);
  assert.doesNotMatch(chargeur, /removeItem/);

  // L'application, y compris dans une WebView Android, relit la configuration
  // persistante sans afficher de commande de changement de serveur.
  const meta = { content: "" };
  const emplacement = {
    href: "https://jennyden10-oss.github.io/revis-facile-preproduction/application.html",
    remplacement: null,
    replace(valeur) { this.remplacement = valeur; }
  };
  vm.runInNewContext(chargeur, {
    URL, location: emplacement, localStorage: stockage({ [clePreproduction]: serveurTest }),
    sessionStorage: stockage(), document: { querySelector: () => meta }
  });
  assert.equal(meta.content, serveurTest);
  assert.equal(emplacement.remplacement, null);

  const sansServeur = { href: emplacement.href, remplacement: null, replace(valeur) { this.remplacement = valeur; } };
  vm.runInNewContext(chargeur, {
    URL, location: sansServeur, localStorage: stockage(), sessionStorage: stockage(),
    document: { querySelector: () => ({ content: "" }) }
  });
  assert.equal(sansServeur.remplacement, "./?configuration");
  console.log("OK — configuration préproduction, migration sûre et sessions");
})().catch(erreur => {
  console.error(erreur);
  process.exitCode = 1;
});
