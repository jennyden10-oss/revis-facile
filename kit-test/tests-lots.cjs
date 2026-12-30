const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const dossierProjet = path.resolve(__dirname, "..");
const iterateur = objets => {
  let index = 0;
  return { hasNext: () => index < objets.length, next: () => objets[index++] };
};

function environnement() {
  const dossiers = new Map();
  const fichiersDrive = new Map();
  const props = new Map([
    ["DOSSIER_COURS", "entree"],
    ["DOSSIER_QUIZ", "quiz"],
    ["DOSSIER_TRAITES", "archives"],
    ["CODE_ACCES", "code fictif"],
    ["SESSION_SECRET", crypto.randomBytes(32).toString("hex")],
    ["GEMINI_API_KEY", "clé simulée"],
    ["REVIS_FACILE_PREPRODUCTION", "oui"]
  ]);
  const pannes = { gemini: false, deplacement: false, publication: false, contenu: false, apresCreationPhoto: false };
  Object.assign(pannes, { archiveCorbeille: false, fichierCorbeille: false, apresFichierCorbeille: false, restaurerArchive: false });
  function dossier(id, nom = id, parent = null) {
    let enCorbeille = false;
    const contenu = {
      id, nom, parent, fichiers: [],
      getId: () => id,
      getName: () => contenu.nom,
      isTrashed: () => enCorbeille,
      setTrashed: valeur => {
        if (valeur ? pannes.archiveCorbeille : pannes.restaurerArchive) throw new Error("Corbeille archives indisponible");
        enCorbeille = valeur;
      },
      getParents: () => iterateur(contenu.parent ? [contenu.parent] : []),
      getFiles: () => iterateur(contenu.fichiers),
      getFolders: () => iterateur([...dossiers.values()].filter(d => d.parent === contenu)),
      getFilesByName: nomFichier => iterateur(contenu.fichiers.filter(f => f.getName() === nomFichier)),
      getFoldersByName: nomDossier => iterateur([...dossiers.values()].filter(
        d => d.nom === nomDossier && d.parent === contenu
      )),
      createFolder: nomDossier => dossier(crypto.randomUUID(), nomDossier, contenu),
      setName: nomDossier => { contenu.nom = nomDossier; },
      moveTo: destination => {
        if (pannes.deplacement) throw new Error("Drive indisponible");
        contenu.parent = destination;
      },
      createFile: (source, texte, mime) => {
        let blob = typeof source === "string" ? creerBlob(Buffer.from(texte), mime, source) : source;
        let nomFichier = typeof source === "string" ? source : source.nom;
        if(nomFichier==="Collection_RevisFacile.json" && pannes.collectionAvantEcriture)throw new Error("Échec création collection");
        if (nomFichier.startsWith("Tentative_") && pannes.tentativeAvantCreation) throw new Error("Écriture interrompue");
        let parentFichier = contenu;
        const fichierId = crypto.randomUUID();
        let fichierEnCorbeille = false;
        const fichier = {
          getId: () => fichierId,
          getName: () => nomFichier,
          getBlob: () => blob,
          isTrashed: () => fichierEnCorbeille,
          setTrashed: valeur => {
            if (valeur && pannes.fichierCorbeille) throw new Error("Corbeille questionnaires indisponible");
            fichierEnCorbeille = valeur;
            if (valeur && pannes.apresFichierCorbeille) throw new Error("Réponse Drive perdue");
          },
          setContent: texte => {
            if (pannes.contenu || (pannes.manifeste && nomFichier.startsWith("Cours_"))) throw new Error("Écriture interrompue");
            if(nomFichier==="Collection_RevisFacile.json" && pannes.collectionAvantEcriture)throw new Error("Échec collection");
            blob = creerBlob(Buffer.from(texte), mime, nomFichier);
            if(nomFichier==="Collection_RevisFacile.json" && pannes.collectionApresEcriture)throw new Error("Accusé collection perdu");
          },
          setName: nouveau => {
            if (pannes.publication) throw new Error("Publication interrompue");
            nomFichier = nouveau;
          },
          moveTo: destination => {
            if (pannes.deplacement) throw new Error("Drive indisponible");
            if (parentFichier === destination) return;
            parentFichier.fichiers = parentFichier.fichiers.filter(f => f !== fichier);
            destination.fichiers.push(fichier);
            parentFichier = destination;
          }
        };
        fichiersDrive.set(fichierId, fichier);
        contenu.fichiers.push(fichier);
        if(nomFichier==="Collection_RevisFacile.json" && pannes.collectionApresEcriture)throw new Error("Accusé création collection perdu");
        if (nomFichier.startsWith("Tentative_") && pannes.tentativeApresCreation) throw new Error("Réponse Drive perdue");
        if (pannes.apresCreationPhoto && mime === undefined) throw new Error("Réponse Drive interrompue");
        return fichier;
      }
    };
    dossiers.set(id, contenu);
    return contenu;
  }
  function creerBlob(octets, mime, nom) {
    return {
      nom,
      getBytes: () => octets,
      getContentType: () => mime,
      getDataAsString: () => Buffer.from(octets).toString("utf8")
    };
  }
  const entree = dossier("entree");
  const quiz = dossier("quiz");
  const archives = dossier("archives");
  let verrouille = false;
  const requetes = [];
  const corrections = [];
  const cache = new Map();
  const quizGemini = {
    titre: "Fractions",
    questions: [{
      type: "qcm", question: "Quelle fraction est équivalente à 6/8 ?",
      choix: ["3/4", "1/2"], correctes: [0], explication: "On divise par 2."
    }]
  };
  const connaissanceGemini = index => ({
    // Simule les caractères imprévus observés dans des réponses réelles.
    id: "regle-¡" + (index + 1), theme: "Fractions",
    enonce: index ? "Pour des fractions de même dénominateur, on additionne les numérateurs." : "On peut simplifier 6/8 en 3/4.",
    indice: index ? "Addition de fractions" : "6/8 = 3/4",
    questionCible: index ? "Que faut-il additionner pour deux fractions de même dénominateur ?" : "Citez une fraction équivalente à 6/8.",
    reponseCible: index ? "Les numérateurs" : "3/4",
    importance: "essentielle", operations: ["memoriser", "appliquer"], supportVisuel: "non"
  });
  const analyseGemini = numero => ({
    type: "analyse-photo", titre: numero === 1 ? "Fractions" : null, matiere: "Mathématiques",
    origineMatiere: "deduite", problematique: null,
    // Ce chiffre trompeur ne doit jamais devenir le numéro physique de la photo.
    numero: 99,
    sections: [numero === 1 ? "Simplification" : "Addition"],
    blocs: [
      { id: "b-¡", titre: numero === 1 ? "Simplification" : "Addition", statut: "exploite",
        bilan: "Une règle.", inventaire: [connaissanceGemini(numero - 1)] },
      ...(numero === 2 ? [{ id: "b-¡", titre: "Rappel", statut: "exploite", bilan: "La règle précédente.",
        inventaire: [{ ...connaissanceGemini(0), theme: "Rappel de fractions", indice: "Exemple répété en bas de page" }] }] : [])
    ], incertitudes: []
  });
  let pendantGemini = () => {};
  const contexte = vm.createContext({
    console: { error() {}, warn() {} },
    Logger: { log() {} },
    DriveApp: { getFolderById: id => dossiers.get(id), getFileById: id => fichiersDrive.get(id),
      createFolder: nom => dossier(crypto.randomUUID(), nom) },
    ScriptApp: { getService: () => ({ getUrl: () => pannes.dejaDeployee ? "https://example.test/exec" : null }) },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: cle => props.get(cle) ?? null,
      setProperty: (cle, valeur) => props.set(cle, valeur),
      setProperties: valeurs => { for (const [cle, valeur] of Object.entries(valeurs)) props.set(cle,valeur); },
      deleteProperty: cle => props.delete(cle),
      getProperties: () => Object.fromEntries(props),
      getKeys: () => [...props.keys()]
    }) },
    LockService: { getScriptLock: () => ({
      waitLock() { assert(!verrouille, "Le verrou global doit être libre"); verrouille = true; },
      releaseLock() { assert(verrouille); verrouille = false; }
    }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: "sha256" },
      computeHmacSha256Signature: (texte, secret) => crypto.createHmac("sha256", secret).update(texte).digest(),
      computeDigest: (_, octets) => Array.from(crypto.createHash("sha256").update(typeof octets === "string" ? octets : Buffer.from(octets)).digest()),
      base64EncodeWebSafe: octets => Buffer.from(octets).toString("base64url"),
      base64Encode: octets => Buffer.from(octets).toString("base64"),
      base64Decode: texte => Buffer.from(texte, "base64"),
      getUuid: () => crypto.randomUUID(),
      newBlob: creerBlob,
      formatDate: (date,zone,format) => format==="yyyy-MM-dd" ? new Intl.DateTimeFormat("sv-SE",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).format(date) : "heure-fictive",
      sleep() {}
    },
    CacheService: { getScriptCache: () => ({ get: k => cache.get(k) || null, put(k, v) { cache.set(k, v); }, remove(k) { cache.delete(k); } }) },
    ContentService: {
      createTextOutput: contenu => ({ setMimeType() { return this; }, getContent: () => contenu }),
      MimeType: { JSON: "json" }
    },
    UrlFetchApp: {
      fetch: (_url, options) => {
        assert(!verrouille, "Les autres sessions restent utilisables pendant Gemini");
        const requete = JSON.parse(options.payload);
        const structuree = requete.contents[0].parts[0].text.includes("CORRECTION_SEANCE_JSON:\n");
        const correction = requete.generationConfig.maxOutputTokens === 256 || structuree;
        const reponseSeance = structuree ? JSON.parse(requete.contents[0].parts[0].text.split("CORRECTION_SEANCE_JSON:\n")[1]).reponseEleve : null;
        const photo = requete.contents[0].parts[0].text.match(/Photo physique (\d+)\/(\d+)/);
        const analyse = Boolean(photo);
        const banque = requete.contents[0].parts[0].text.includes("CIBLES_JSON:\n");
        if (analyse) assert.equal(requete.contents[0].parts.length, 2, "Une seule photo par appel d'analyse");
        if (banque) assert.equal(requete.contents[0].parts.length, 1, "La banque n'envoie pas les photos");
        if (!correction) {
          requetes.push(requete);
          pendantGemini();
        } else corrections.push(requete);
        if (pannes.gemini) throw new Error("Gemini indisponible");
        if (analyse && pannes.photoEnErreur === Number(photo[1])) throw new Error("Échec d'une page");
        let contenuAnalyse = analyse ? analyseGemini(Number(photo[1])) : null;
        if (contenuAnalyse && pannes.analyse) contenuAnalyse = pannes.analyse(contenuAnalyse, Number(photo[1]), Number(photo[2]));
        let contenuBanque = null;
        if (banque) {
          const cibles = JSON.parse(requete.contents[0].parts[0].text.split("CIBLES_JSON:\n")[1]);
          assert(cibles.filter(c=>c.formatsDemandes.length).length >= 1 && cibles.filter(c=>c.formatsDemandes.length).length <= 5, "Petits lots de connaissances");
          contenuBanque = {questions:cibles.flatMap(c=>c.formatsDemandes.map(f=>{
            const guidee=f==="guidee";
            const liaison=!guidee && f==="autonome" && c.objectifAutonome==="liaison";
            const raison=!guidee && f==="autonome" && c.objectifAutonome==="raisonnement";
            const appui=liaison ? cibles.find(a=>a.cible===c.appuisAutorises[0]) : null;
            const numero=crypto.createHash("sha256").update(c.enonce).digest("hex").slice(0,12);
            const elements = [{attendu:c.reponseIndicative,variantes:[]}];
            if (appui) elements.push({attendu:appui.reponseIndicative,variantes:[]});
            const demarche=guidee?"reconnaitre":liaison?"comparer":raison?(c.operations.includes("comprendre")?"expliquer":"appliquer"):"restituer";
            const amorce=guidee?"Choix fictif":liaison?"Compare les faits":raison?(demarche==="appliquer"?"Applique la règle":"Explique les faits"):"Restitution fictive";
            return {principale:c.cible,liees:appui?[c.cible,appui.cible]:[c.cible],type:guidee?"qcm":"court",niveau:3,
              operation:"appliquer",demarche,question:amorce+" : "+numero+" ?",
              choix:guidee?[c.reponseIndicative,"Distracteur fictif A","Distracteur fictif B"]:[],
              correctes:guidee?[0]:[],reponsesAcceptees:guidee?[]:[elements.map(e=>e.attendu).join(", ")],
              elementsAttendus:elements,explication:"Explication fictive : "+c.enonce};
          }))};
          if (pannes.banque) contenuBanque=pannes.banque(contenuBanque,cibles);
        }
        const texteGemini=banque && pannes.banqueTexte ? pannes.banqueTexte(contenuBanque) :
          JSON.stringify(correction ? (structuree
            ? (pannes.correctionStructuree || {criteres:[{attendu:"Connaissance fictive",etat:"acquis",preuve:reponseSeance}],erreurSupplementaire:null}) : { correcte: true }) : analyse ? contenuAnalyse : banque ? contenuBanque : quizGemini);
        return {
          getResponseCode: () => 200,
          getContentText: () => JSON.stringify({
            candidates: [{ finishReason: pannes.tronquee && analyse ? "MAX_TOKENS" : "STOP", content: { parts: [{ text: texteGemini }] } }]
          })
        };
      }
    }
  });
  const kitServeur = process.env.TEST_SERVEUR_KIT === "1";
  vm.runInContext(fs.readFileSync(path.join(dossierProjet, kitServeur ? "kit-test/Code.gs" : "Code.gs"), "utf8"), contexte);
  const appeler = (action, donnees = {}) => kitServeur
    ? JSON.parse(JSON.stringify(contexte.appelerTest(action, donnees)))
    : JSON.parse(contexte.doPost({ postData: { contents: JSON.stringify({ ...donnees, action }) } }).getContent());
  return {
    appeler, dossiers, entree, quiz, archives, pannes, requetes, corrections, cache, props, contexte,
    simulerPendantGemini: callback => { pendantGemini = callback; }
  };
}

// Installation dans un nouveau projet, sans réutiliser les anciens dossiers.
if (process.env.TEST_SERVEUR_KIT !== "1") {
  const installation = environnement();
  const cfg = installation.props;
  const nombreAvant = installation.dossiers.size;
  assert.throws(() => installation.contexte.installerProduction(), /déjà une configuration/);
  assert.equal(installation.dossiers.size, nombreAvant);
  for (const cle of ["DOSSIER_COURS","DOSSIER_QUIZ","DOSSIER_TRAITES","REVIS_FACILE_PREPRODUCTION"]) cfg.delete(cle);
  const cleGemini = cfg.get("GEMINI_API_KEY");
  cfg.delete("GEMINI_API_KEY");
  assert.throws(() => installation.contexte.installerProduction(), /GEMINI_API_KEY/);
  cfg.set("GEMINI_API_KEY",cleGemini);
  installation.pannes.dejaDeployee=true;
  assert.throws(() => installation.contexte.installerProduction(), /avant le déploiement/);
  installation.pannes.dejaDeployee=false;
  installation.contexte.installerProduction();
  assert.equal(installation.dossiers.size,nombreAvant+4);
  const ids = ["DOSSIER_COURS","DOSSIER_QUIZ","DOSSIER_TRAITES"].map(cle=>cfg.get(cle));
  assert.equal(new Set(ids).size,3);
  assert(ids.every(id=>!["entree","quiz","archives"].includes(id)));
  assert(ids.every(id=>!installation.dossiers.get(id).getFiles().hasNext()));
  assert.equal(JSON.parse(installation.contexte.doGet({parameter:{production:"verifier"}}).getContent()).environnement,"revis-facile-production-v1");
  installation.contexte.installerProduction();
  assert.equal(installation.dossiers.size,nombreAvant+4);
  const session=installation.appeler("connexion",{codeAcces:"code fictif"});
  assert(session.succes);
  assert.deepEqual(installation.appeler("listerCoursAnalyse",{jeton:session.jeton}).cours,[]);
  assert.deepEqual(installation.appeler("listerQuiz",{jeton:session.jeton}).questionnaires,[]);
  const collection=installation.appeler("collectionFamille",{jeton:session.jeton}).collection;
  assert.equal(collection.gouttes,0);
  assert.equal(collection.catalogue.filter(e=>e.debloque).length,3);
  console.log("OK — installation production séparée, dossiers vides, refus de réinstallation et collection à zéro");
  const migration = environnement();
  const old = Object.fromEntries(["DOSSIER_COURS","DOSSIER_QUIZ","DOSSIER_TRAITES"].map(cle=>[cle,migration.props.get(cle)]));
  const anciennePhoto=migration.entree.createFile("ancienne-photo.txt","à conserver","text/plain");
  const ancienQuiz=migration.quiz.createFile("ancien-quiz.json","{}","application/json");
  migration.pannes.dejaDeployee=true;
  assert.throws(()=>migration.contexte.installerProductionExistante(),/configuration non prévue/);
  migration.props.delete("REVIS_FACILE_PREPRODUCTION");
  migration.props.set("COLLECTION_FICHIER_ID","collection-existante");
  assert.throws(()=>migration.contexte.installerProductionExistante(),/configuration non prévue/);
  migration.props.delete("COLLECTION_FICHIER_ID");
  migration.contexte.installerProductionExistante();
  assert.deepEqual(JSON.parse(migration.props.get("PRODUCTION_ANCIENS_DOSSIERS")),old);
  assert(!anciennePhoto.isTrashed() && !ancienQuiz.isTrashed());
  assert.equal(migration.entree.getFiles().next().getId(),anciennePhoto.getId());
  assert.equal(migration.quiz.getFiles().next().getId(),ancienQuiz.getId());
  assert(Object.keys(old).every(cle=>migration.props.get(cle)!==old[cle]));
  const nouveaux = migration.dossiers.size;
  migration.contexte.installerProductionExistante();
  assert.equal(migration.dossiers.size,nouveaux);
  const connectee=migration.appeler("connexion",{codeAcces:"code fictif"});
  assert(connectee.succes);
  assert.deepEqual(migration.appeler("listerCoursAnalyse",{jeton:connectee.jeton}).cours,[]);
  assert.deepEqual(migration.appeler("listerQuiz",{jeton:connectee.jeton}).questionnaires,[]);
  assert.equal(migration.appeler("collectionFamille",{jeton:connectee.jeton}).collection.gouttes,0);
  console.log("OK — projet historique réutilisé : anciens dossiers intacts, références sauvegardées, départ à zéro");
}

const { appeler, dossiers, entree, quiz, archives, pannes, requetes, corrections, cache, props, contexte, simulerPendantGemini } = environnement();
const connexion = () => appeler("connexion", { codeAcces: "code fictif" }).jeton;
const jeton = connexion();
const autreJeton = connexion();
const lotId = crypto.randomUUID();
const autreLot = crypto.randomUUID();
const photo = nom => fs.readFileSync(path.join(__dirname, "photos-fictives", nom + ".jpg")).toString("base64");
const premierCours = [photo("fractions-1"), photo("fractions-2")];
const autreCours = photo("volcans-1");
const chargerPhoto = (id, indexPhoto, contenuBase64, session = jeton) => appeler("ajouterPhoto", {
  jeton: session, lotId: id, indexPhoto, contenuBase64
});
const generer = (id = lotId, session = jeton) => appeler("genererQuiz", { jeton: session, lotId: id });
const preparer = (id = lotId, nombre = 2, session = jeton) => appeler("preparerLot", { jeton: session, lotId: id, nombre });
const valider = (titre, id = lotId, session = jeton) => appeler("validerTitre", {
  jeton: session, lotId: id, titre
});
const renommer = (id, titreActuel, titre) => appeler("renommerQuiz", { jeton, id, titreActuel, titre });
const lister = () => appeler("listerQuiz", { jeton }).questionnaires;
const ancienId = crypto.randomUUID();
quiz.createFile("Quiz_" + ancienId + ".json", JSON.stringify({
  id: ancienId, titre: "Ancien questionnaire", questions: [{}]
}), "application/json");

for (const action of ["preparerLot", "ajouterPhoto", "analyserCours", "listerCoursAnalyse", "reanalyserCours", "genererQuiz", "validerTitre", "renommerQuiz", "supprimerQuiz"]) {
  assert.equal(appeler(action, { lotId }).erreur, "SESSION_INVALIDE");
}
assert.equal(preparer(lotId, 9).erreur, "NOMBRE_PHOTOS");
assert.deepEqual(preparer().recues, []);
assert(preparer(autreLot, 1, autreJeton).succes);
assert.equal(preparer(lotId, 2, autreJeton).erreur, "LOT_INVALIDE");
assert.equal(chargerPhoto(lotId, 0, premierCours[0], autreJeton).erreur, "LOT_INVALIDE");
assert.equal(generer(lotId, autreJeton).erreur, "LOT_INVALIDE");
assert.equal(chargerPhoto(lotId, 0, Buffer.alloc(1536 * 1024 + 1).toString("base64")).erreur, "PHOTO_TROP_GRANDE");
assert.equal(chargerPhoto(lotId, 0, "dGV4dGU=").erreur, "PHOTO_INVALIDE");
assert.equal(generer().erreur, "LOT_INCOMPLET");
pannes.apresCreationPhoto = true;
assert.equal(chargerPhoto(lotId, 0, premierCours[0]).succes, false);
pannes.apresCreationPhoto = false;
assert.deepEqual(preparer().recues, [0]);
assert(chargerPhoto(lotId, 0, premierCours[0]).succes, "La photo déjà écrite reste idempotente");
assert.equal(chargerPhoto(lotId, 0, autreCours).erreur, "PHOTOS_DIFFERENTES");
assert(chargerPhoto(autreLot, 0, autreCours, autreJeton).succes);
assert(chargerPhoto(lotId, 1, premierCours[1]).succes);
assert.deepEqual(preparer().recues, [0, 1]);
const analyseInitiale = appeler("analyserCours", { jeton, lotId });
assert(analyseInitiale.succes);
assert.match(analyseInitiale.analyse.analyse.notions[0].id, /^n-[0-9a-f]{32}$/);
assert.equal(analyseInitiale.analyse.analyse.methode, "photo-par-photo-v1");
assert.equal(analyseInitiale.analyse.analyse.schema, 3);
assert.equal(analyseInitiale.analyse.analyse.richesse.nombreConnaissances, 2);
assert.equal(analyseInitiale.analyse.analyse.richesse.nombreEssentielles, 2);
assert.equal(analyseInitiale.analyse.analyse.pages.length, 2);
assert.equal(analyseInitiale.analyse.analyse.richesse.nombreBlocs, 3);
assert.equal(analyseInitiale.analyse.analyse.richesse.nombreEntreesInventaire, 3);
assert.deepEqual(analyseInitiale.analyse.analyse.notions[0].connaissances[0].sources.map(s => [s.page,s.bloc]), [[1,"b1"],[2,"b2"]]);
assert.equal(analyseInitiale.analyse.analyse.notions[0].connaissances[1].reponseCible, "Les numérateurs");
assert.deepEqual(analyseInitiale.analyse.analyse.notions[0].elements, ["On peut simplifier 6/8 en 3/4.", "Pour des fractions de même dénominateur, on additionne les numérateurs."]);
const requetesApresAnalyse = requetes.length;
assert(appeler("analyserCours", { jeton, lotId }).succes);
assert.equal(requetes.length, requetesApresAnalyse, "Une analyse existante est réutilisée sans appel Gemini");
pannes.gemini = true;
assert.equal(generer().erreur, "GEMINI_INDISPONIBLE");
pannes.gemini = false;
assert.equal(lister().length, 1);
simulerPendantGemini(() => {
  assert.equal(generer().erreur, "GENERATION_EN_COURS");
  assert.equal(lister().length, 1);
});
const proposition = generer();
assert.deepEqual(proposition.quiz, { id: lotId, titre: "Fractions", aValider: true });
assert.deepEqual(generer().quiz, proposition.quiz);
assert.equal(lister().length, 1, "Un brouillon n’apparaît pas dans la liste");
assert.equal(appeler("chargerQuiz", { jeton, id: lotId }).succes, false);
assert.deepEqual(requetes.at(-1).contents[0].parts.slice(1).map(part => part.inline_data.data), premierCours);
assert.equal(valider("Autre cours", lotId, autreJeton).erreur, "LOT_INVALIDE");
assert.equal(valider("  ").erreur, "TITRE_INVALIDE");
pannes.deplacement = true;
assert.equal(valider("Fractions — révision").erreur, "ARCHIVAGE_INTERROMPU");
pannes.deplacement = false;
pannes.publication = true;
assert.equal(valider("Fractions — révision").erreur, "ARCHIVAGE_INTERROMPU");
assert.equal(lister().length, 1);
pannes.publication = false;
const resultat = valider("Fractions — révision");
assert.deepEqual(resultat.quiz, { id: lotId, titre: "Fractions — révision", aValider: false });
assert.deepEqual(valider("Autre titre lors d’un retour perdu").quiz, resultat.quiz);
assert.deepEqual(generer().quiz, resultat.quiz);
assert.equal(requetes.length, 4, "Les reprises d’archivage ne rappellent pas Gemini");
const fichier = quiz.fichiers.find(f => f.getName() === "Quiz_" + lotId + ".json");
assert.equal(quiz.fichiers.length, 2);
const dossiersArchives = [...dossiers.values()].filter(d => d.parent === archives);
assert.equal(dossiersArchives.length, 1);
const [racineCours] = dossiersArchives;
assert.equal(racineCours.nom, "Cours Révis'Facile");
const [sources] = [...dossiers.values()].filter(d => d.parent === racineCours);
const fichierCours = sources.fichiers.find(f => f.getName().startsWith("Cours_"));
assert(fichierCours, "Le manifeste est rangé avec les photos");
const cours = JSON.parse(fichierCours.getBlob().getDataAsString());
assert.equal(cours.type, "cours");
assert.equal(cours.schema, 1);
assert.deepEqual(cours.quizIds, [lotId]);
assert.equal(cours.analyseNotions.schema, 3);
assert.equal(sources.nom, "Cours_" + cours.id);
assert.equal(sources.fichiers.filter(f => !f.isTrashed()).length, 4);
assert.equal([...dossiers.values()].filter(d => d.parent === entree).length, 1);
assert.equal(lister().length, 2);
const original = appeler("chargerQuiz", { jeton, id: lotId }).quiz;
pannes.contenu = true;
assert.equal(renommer(lotId, original.titre, "Fractions faciles").erreur, "RENOMMAGE_INTERROMPU");
assert.equal(sources.nom, "Cours_" + cours.id);
pannes.contenu = false;
assert.equal(renommer(lotId, original.titre, "Fractions faciles").quiz.archiveRenommee, false);
assert(renommer(lotId, original.titre, "Fractions faciles").succes, "Une réponse perdue est rejouable");
assert.equal(renommer(lotId, original.titre, "Titre périmé").erreur, "TITRE_MODIFIE");
assert.equal(sources.nom, "Cours_" + cours.id);
assert.equal(quiz.fichiers.find(f => f.getName() === "Quiz_" + lotId + ".json"), fichier);
assert.deepEqual(appeler("chargerQuiz", { jeton, id: lotId }).quiz, { ...original, titre: "Fractions faciles" });
assert.equal(renommer(ancienId, "Ancien questionnaire", "Ancien — nouveau titre").quiz.archiveRenommee, false);

const cleAutre = "LOT_" + autreLot;
const lotInterrompu = JSON.parse(props.get(cleAutre));
props.set(cleAutre, JSON.stringify({ ...lotInterrompu, enCoursJusqua: Date.now() + 10000 }));
assert.equal(generer(autreLot, autreJeton).erreur, "GENERATION_EN_COURS");
props.set(cleAutre, JSON.stringify({ ...lotInterrompu, enCoursJusqua: Date.now() - 1 }));
simulerPendantGemini(() => {});
assert(generer(autreLot, autreJeton).succes);
assert(valider("Fractions", autreLot, autreJeton).succes);
const fichierAncien = quiz.fichiers.find(f => f.getName() === "Quiz_" + autreLot + ".json");
assert.equal(renommer(autreLot, "Fractions", "Autre cours archivé").quiz.archiveRenommee, false);
assert.deepEqual(requetes.at(-1).contents[0].parts.slice(1).map(part => part.inline_data.data), [autreCours]);
const supprimer = (id, titre) => appeler("supprimerQuiz", { jeton, id, titre });
const titreFinal = "Fractions faciles";
assert.equal(supprimer(lotId, "Ancien titre").erreur, "TITRE_MODIFIE");
pannes.fichierCorbeille = true;
assert.equal(supprimer(lotId, titreFinal).erreur, "SUPPRESSION_INTERROMPUE");
assert(!fichier.isTrashed() && !sources.isTrashed(), "Les photos du cours restent disponibles après un échec");
pannes.fichierCorbeille = false;
assert.equal(supprimer(lotId, titreFinal).archiveSupprimee, false);
assert(fichier.isTrashed() && !sources.isTrashed() && sources.fichiers.filter(f => !f.isTrashed()).length === 4);
assert(!lister().some(quiz => quiz.id === lotId));
assert.equal(appeler("chargerQuiz", { jeton, id: lotId }).succes, false);
assert(supprimer(lotId, titreFinal).dejaSupprime);
fichier.setTrashed(false);
assert.equal(appeler("chargerQuiz", { jeton, id: lotId }).quiz.questions[0].correctes[0], 0);
assert.equal(sources.fichiers.filter(f => !f.isTrashed()).length, 4);

assert.equal(supprimer(ancienId, "Ancien — nouveau titre").archiveSupprimee, false);
const idAncienNom = "export-historique";
const nomAncien = "Ancien-export.JSON";
const ancienContenu = {
  id: idAncienNom, titre: "Export historique",
  questions: [{ type: "court", question: "Combien vaut un demi ?", reponsesAcceptees: ["0,5"], explication: "Un demi vaut 0,5." }],
  source: { chapitre: "Fractions" }
};
quiz.createFile("Fichier-illisible.json", "{", "application/json");
const fichierAncienNom = quiz.createFile(nomAncien, JSON.stringify(ancienContenu), "application/json");
const ouvrirAncien = () => appeler("chargerQuiz", { jeton, id: idAncienNom });
assert.deepEqual(ouvrirAncien().quiz, ancienContenu);
assert(lister().some(quiz => quiz.id === idAncienNom));
const doublonAncien = quiz.createFile("Autre-export.json", JSON.stringify(ancienContenu), "application/json");
assert.equal(ouvrirAncien().erreur, "QUESTIONNAIRE_AMBIGU");
assert.equal(renommer(idAncienNom, ancienContenu.titre, "Titre modifié").erreur, "QUESTIONNAIRE_AMBIGU");
assert.equal(supprimer(idAncienNom, ancienContenu.titre).erreur, "QUESTIONNAIRE_AMBIGU");
assert(!fichierAncienNom.isTrashed() && !doublonAncien.isTrashed());
doublonAncien.setTrashed(true);
const titreLegacy = "Export renommé";
assert(renommer(idAncienNom, ancienContenu.titre, titreLegacy).succes);
assert.equal(fichierAncienNom.getName(), nomAncien);
assert.deepEqual(ouvrirAncien().quiz, { ...ancienContenu, titre: titreLegacy });
assert(supprimer(idAncienNom, titreLegacy).succes && fichierAncienNom.isTrashed());
assert.equal(ouvrirAncien().erreur, "QUESTIONNAIRE_INTROUVABLE");
fichierAncienNom.setTrashed(false);
const idArchiveExterne = crypto.randomUUID();
const fichierArchiveExterne = quiz.createFile("Quiz_" + idArchiveExterne + ".json", JSON.stringify({
  id: idArchiveExterne, titre: "Lien déplacé", questions: [{}], dossierArchiveId: entree.id
}), "application/json");
assert.equal(supprimer(idArchiveExterne, "Lien déplacé").erreur, "ARCHIVE_INTROUVABLE");
assert(!fichierArchiveExterne.isTrashed() && !entree.isTrashed());
// Étape 2 bis : relecture explicite d'un cours archivé, même après suppression du quiz.
const fichierAnalyse = sources.fichiers.find(f => f.getName() === "Analyse_" + cours.id + ".json");
const analyseV1 = {
  schema: 1, type: "analyse-cours", titre: "Fractions", matiere: "Mathématiques", coursId: cours.id,
  richesse: { estimationQuestions: 2, justification: "Ancienne estimation." },
  notions: [{ id: "fractions-equivalentes", titre: "Fractions", importance: "principale", elements: ["Simplifier"], competences: [], relations: [] }], incertitudes: []
};
const texteV1 = JSON.stringify(analyseV1);
fichierAnalyse.setContent(texteV1);
fichierCours.setContent(JSON.stringify({ ...cours, analyseNotions: { schema: 1, fichierId: fichierAnalyse.getId(), genereeLe: null } }));
const contenuQuizAvant = fichier.getBlob().getDataAsString();
const listerCours = () => appeler("listerCoursAnalyse", { jeton }).cours;
const reanalyser = (coursId = cours.id) => appeler("reanalyserCours", { jeton, coursId });
assert(listerCours().some(c => c.id === cours.id && c.schema === 1));
assert.equal(reanalyser("../archives").erreur, "COURS_INTROUVABLE");
assert.equal(reanalyser(crypto.randomUUID()).erreur, "COURS_INTROUVABLE");
const essaisInvalides = [
  a => ({ ...a, type: "analyse-cours" }),
  a => ({ ...a, blocs: [] }),
  a => { a.blocs[0].inventaire = []; return a; },
  a => { delete a.blocs[0].inventaire[0].indice; return a; },
  a => { a.blocs[0].inventaire[0].questionCible = "Quelle règle ? Et pourquoi ?"; return a; },
  a => { a.blocs[0].statut = "inconnu"; return a; },
  a => { delete a.blocs[0].inventaire; return a; },
  a => { a.blocs[0].statut = "contextuel"; return a; },
  a => { a.blocs[0].inventaire[0].operations = ["inconnu"]; return a; }
];
for (const mutation of essaisInvalides) {
  pannes.analyse = mutation;
  assert.equal(reanalyser().erreur, "ANALYSE_INDISPONIBLE");
  assert.equal(fichierAnalyse.getBlob().getDataAsString(), texteV1);
  const diagnostic = sources.fichiers.find(f => f.getName() === "Diagnostic_Analyse_Photo.json" && !f.isTrashed());
  assert(diagnostic);
  assert.equal(JSON.parse(diagnostic.getBlob().getDataAsString()).numeroPhoto, 1);
}
pannes.analyse = a => ({
  ...a, blocs: [{ titre: "Photo", statut: "illisible", bilan: "Flou", inventaire: [] }],
  incertitudes: ["La photo est illisible."]
});
assert.equal(reanalyser().erreur, "ANALYSE_SANS_CONTENU");
assert.equal(fichierAnalyse.getBlob().getDataAsString(), texteV1);
pannes.analyse = null;
pannes.tronquee = true;
assert.equal(reanalyser().erreur, "ANALYSE_INDISPONIBLE");
pannes.tronquee = false;
pannes.gemini = true;
assert.equal(reanalyser().erreur, "ANALYSE_INDISPONIBLE");
pannes.gemini = false;
assert.equal(fichierAnalyse.getBlob().getDataAsString(), texteV1);
// Interruption sur page 2 : la page 1 doit être enregistrée puis réutilisée.
const avantCoupurePhoto = requetes.length;
pannes.photoEnErreur = 2;
simulerPendantGemini(() => assert.equal(reanalyser().erreur, "ANALYSE_EN_COURS"));
assert.equal(reanalyser().erreur, "ANALYSE_INDISPONIBLE");
pannes.photoEnErreur = null;
simulerPendantGemini(() => {});
assert.equal(requetes.length, avantCoupurePhoto + 2);
assert(sources.fichiers.some(f => f.getName() === "RepriseAnalyse_photo_1_v1.json" && !f.isTrashed()));
pannes.contenu = true;
assert.equal(reanalyser().succes, false);
assert.equal(requetes.length, avantCoupurePhoto + 3);
assert.deepEqual(requetes.at(-1).contents[0].parts.slice(1).map(part => part.inline_data.data), [premierCours[1]]);
pannes.contenu = false;
assert.equal(fichierAnalyse.getBlob().getDataAsString(), texteV1);
const sauvegarde = sources.fichiers.find(f => f.getName() === "Analyse_" + cours.id + "_schema1.bak.json");
assert.equal(sauvegarde.getBlob().getDataAsString(), texteV1);
fichier.setTrashed(true);
simulerPendantGemini(() => assert.equal(reanalyser().erreur, "ANALYSE_EN_COURS"));
pannes.manifeste = true;
assert.equal(reanalyser().succes, false, "Échec d'écriture du lien après sauvegarde de la nouvelle analyse");
pannes.manifeste = false;
simulerPendantGemini(() => {});
const nombreRequetes = requetes.length;
assert.equal(reanalyser().cours.dejaExistante, true);
assert.equal(requetes.length, nombreRequetes, "La reprise répare le manifeste sans rappel Gemini");
assert.equal(reanalyser().cours.nombreConnaissances, 2);
assert.deepEqual(requetes.at(-1).contents[0].parts.slice(1).map(part => part.inline_data.data), [premierCours[1]]);
assert(!sources.fichiers.some(f => (f.getName().startsWith("RepriseAnalyse_") || f.getName() === "Diagnostic_Analyse_Photo.json") && !f.isTrashed()));
assert.equal(JSON.parse(fichierCours.getBlob().getDataAsString()).analyseNotions.schema, 3);
assert.equal(JSON.parse(fichierCours.getBlob().getDataAsString()).analyseNotions.fichierId, fichierAnalyse.getId());
assert.equal(sources.fichiers.filter(f => f.getName() === fichierAnalyse.getName()).length, 1);
assert.equal(fichier.getBlob().getDataAsString(), contenuQuizAvant);
assert(fichier.isTrashed() && !sources.isTrashed());
assert.equal(sauvegarde.getBlob().getDataAsString(), texteV1);
fichier.setTrashed(false);
// Migration v2 déjà validée sur de vrais cours : aucune écriture tant que Gemini échoue,
// puis conservation de la v1 ET de la v2 avant d'activer la v3.
const contenuV3 = fichierAnalyse.getBlob().getDataAsString();
const v2 = JSON.parse(contenuV3);
v2.schema = 2;
v2.pages = v2.pages.map(({ blocs, ...page }) => page);
v2.notions = v2.notions.map(n => ({ ...n, connaissances: n.connaissances.map(({ questionCible, reponseCible, ...c }) => ({
  ...c, sources: c.sources.map(({ bloc, ...source }) => source)
})) }));
delete v2.richesse.nombreBlocs;
delete v2.richesse.nombreEntreesInventaire;
const texteV2 = JSON.stringify(v2);
fichierAnalyse.setContent(texteV2);
fichierCours.setContent(JSON.stringify({ ...cours, analyseNotions: { schema: 2, fichierId: fichierAnalyse.getId(), genereeLe: v2.genereeLe } }));
assert(listerCours().some(c => c.id === cours.id && c.schema === 2));
pannes.gemini = true;
assert.equal(reanalyser().erreur, "ANALYSE_INDISPONIBLE");
pannes.gemini = false;
assert.equal(fichierAnalyse.getBlob().getDataAsString(), texteV2);
const compteurV2 = requetes.length;
assert.equal(reanalyser().cours.schema, 3);
assert.equal(requetes.length, compteurV2 + 2);
const sauvegardeV2 = sources.fichiers.find(f => f.getName() === "Analyse_" + cours.id + "_schema2.bak.json");
assert.equal(sauvegardeV2.getBlob().getDataAsString(), texteV2);
assert.equal(sauvegarde.getBlob().getDataAsString(), texteV1);
assert.equal(reanalyser().cours.dejaExistante, true);
assert.equal(requetes.length, compteurV2 + 2);
assert.equal(fichier.getBlob().getDataAsString(), contenuQuizAvant);

// Si une connaissance est retirée manuellement du résultat regroupé, le contrôle
// structurel doit refuser ce fichier : l'inventaire ne doit jamais être amputé.
const v3Intact = fichierAnalyse.getBlob().getDataAsString();
const incomplet = JSON.parse(v3Intact);
incomplet.notions[0].connaissances.pop();
incomplet.notions[0].elements.pop();
incomplet.richesse.nombreConnaissances--;
incomplet.richesse.nombreEssentielles--;
fichierAnalyse.setContent(JSON.stringify(incomplet));
assert(!listerCours().some(c => c.id === cours.id));
fichierAnalyse.setContent(v3Intact);
assert(listerCours().some(c => c.id === cours.id && c.schema === 3));
// Une ancienne V3 multi-photo doit pouvoir être actualisée, sans nouveau
// scan et sans modifier les quiz, même si les deux variantes ont le même schéma.
const ancienneV3 = JSON.parse(v3Intact);
delete ancienneV3.methode;
const ancienTexteV3 = JSON.stringify(ancienneV3);
fichierAnalyse.setContent(ancienTexteV3);
const compteurV3 = requetes.length;
assert(reanalyser().succes);
assert.equal(requetes.length, compteurV3 + 2);
assert.equal(sources.fichiers.find(f => f.getName() === "Analyse_" + cours.id + "_schema3.bak.json").getBlob().getDataAsString(), ancienTexteV3);

// Cours dense simulé : quatre pages, 25 unités autonomes, quatre requêtes.
// Les anomalies sont reproduites sur des données fictives, jamais sur celles de l'élève.
const denseId = crypto.randomUUID();
assert(preparer(denseId, 4).succes);
for (let i = 0; i < 4; i++) assert(chargerPhoto(denseId, i, premierCours[i % 2]).succes);
pannes.analyse = (a, page) => {
  const index = page - 1;
  const inventaire = Array.from({ length: page === 4 ? 7 : 6 }, (_, j) => {
    const n = index * 6 + j + 1;
    return {id: "item-¡" + n, theme: "Notion de test", enonce: "Énoncé fictif " + n,
      indice: "Indice " + n, questionCible: "Citez la notion fictive " + n + ".", reponseCible: "Réponse " + n,
      importance: n === 24 ? "complementaire" : "essentielle", operations: ["memoriser", "analyser"], supportVisuel: n === 25 ? "oui" : "non"};
  });
  return { ...a, numero: 99, blocs: [
    { id: "p_¡", titre: "", statut: "EXPLOITÉE", bilan: null, inventaire: inventaire.slice(0, 3) },
    { id: "p_¡", statut: "exploité", inventaire: inventaire.slice(3) }
  ] };
};
const avantDense = requetes.length;
const dense = appeler("analyserCours", { jeton, lotId: denseId });
pannes.analyse = null;
assert(dense.succes);
assert.equal(dense.analyse.analyse.richesse.nombreConnaissances, 25);
assert.equal(dense.analyse.analyse.richesse.nombreEntreesInventaire, 25);
assert.equal(dense.analyse.analyse.richesse.nombreBlocs, 8);
assert.equal(dense.analyse.analyse.richesse.estimationQuestions, 24);
for (const [i, page] of dense.analyse.analyse.pages.entries()) {
  assert.equal(page.numero, i+1);
  assert.equal(page.statut, "exploitee");
  assert.deepEqual(page.blocs.map(b => b.id), ["b1", "b2"]);
  assert(page.blocs.every(b => b.titre && b.bilan && b.statut === "exploite"));
}
for (const c of dense.analyse.analyse.notions[0].connaissances) {
  const numero = Number(c.enonce.match(/\d+$/)[0]);
  const page = Math.min(4, Math.ceil(numero / 6));
  const rang = numero - (page - 1) * 6;
  assert.match(c.id, /^c-[0-9a-f]{32}$/);
  assert.equal(c.sources.length, 1);
  assert.equal(c.sources[0].page, page);
  assert.equal(c.sources[0].bloc, rang <= 3 ? "b1" : "b2");
  assert.deepEqual(c.operations, ["memoriser", "comprendre"]);
  assert.equal(c.supportVisuel, numero === 25 ? "necessaire" : "non");
}
assert.equal(dense.analyse.analyse.notions[0].connaissances.length, 25);
assert.equal(requetes.length, avantDense + 4);
assert.deepEqual(requetes.slice(avantDense).map(r => r.contents[0].parts[1].inline_data.data),
  [premierCours[0], premierCours[1], premierCours[0], premierCours[1]]);
assert(appeler("analyserCours", { jeton, lotId: denseId }).succes);
assert.equal(requetes.length, avantDense + 4);
console.log("OK — inventaire dense de 25 unités, regroupement sans perte, quatre photos isolées");

// Étape 3 : banque de questions attachée à la version de l'analyse.
const etatBanque = (id=cours.id, token=jeton) => appeler("etatBanque",{jeton:token,coursId:id});
const lotBanque = (id=cours.id, token=jeton) => appeler("genererBanqueLot",{jeton:token,coursId:id});
assert.equal(etatBanque(cours.id,"invalide").erreur,"SESSION_INVALIDE");
assert.equal(lotBanque(crypto.randomUUID()).erreur,"COURS_INTROUVABLE");
const avantBanque = requetes.length, ancienQuiz = fichier.getBlob().getDataAsString();
// Un vrai déploiement peut déjà avoir une banque v1 complète. Ne pas l'écraser
// et ne pas changer son lien tant que la nouvelle banque n'est pas complète.
const empreinteV1=crypto.createHash("sha256").update(fichierAnalyse.getBlob().getDataAsString()).digest("hex");
const nomV1="Banque_"+cours.id+"_"+empreinteV1.slice(0,20)+".json";
const texteBanqueV1=JSON.stringify({schema:1,type:"banque-questions",coursId:cours.id,empreinteAnalyse:empreinteV1,questions:[{question:"Ancienne question fictive"}]});
const ancienneBanque=sources.createFile(nomV1,texteBanqueV1,"application/json");
const lienV1={schema:1,fichierId:ancienneBanque.getId(),complete:true,empreinteAnalyse:empreinteV1};
const manifesteAvant=JSON.parse(fichierCours.getBlob().getDataAsString());
fichierCours.setContent(JSON.stringify({...manifesteAvant,banqueQuestions:lienV1}));
assert.equal(etatBanque().banque.schema,2);
assert.equal(etatBanque().banque.nombreQuestions,0);
assert.equal(etatBanque().banque.nombreObjectifs,4);
assert.equal(requetes.length,avantBanque);
// Une seule bonne question et des entrées invalides : conserver la bonne question.
pannes.banque = (r) => [r.questions[0], {...r.questions[0],principale:999}, {...r.questions[0]}];
simulerPendantGemini(()=>assert.equal(lotBanque().erreur,"BANQUE_EN_COURS"));
const premierLotBanque = lotBanque();
simulerPendantGemini(()=>{});
pannes.banque=null;
assert(premierLotBanque.succes);
assert.equal(premierLotBanque.banque.nombreQuestions,1);
assert.equal(premierLotBanque.banque.questionsRejetees,2);
assert.equal(premierLotBanque.banque.objectifsRestants,3);
assert.equal(appeler("preparerSeance",{jeton,coursId:cours.id,mode:"decouverte"}).erreur,"BANQUE_NON_PRETE");
const fichierBanque=sources.fichiers.find(f=>f.getName()===premierLotBanque.banque.fichierNom);
assert(fichierBanque);
assert(fichierBanque.getName().endsWith("_v2.json"));
assert.deepEqual(JSON.parse(fichierCours.getBlob().getDataAsString()).banqueQuestions,lienV1);
assert.equal(ancienneBanque.getBlob().getDataAsString(),texteBanqueV1);
const partielle=fichierBanque.getBlob().getDataAsString();
// Réponse nulle ou quota : aucun effacement des précédents lots.
pannes.banque=()=>({questions:[]});
assert.equal(lotBanque().erreur,"BANQUE_GEMINI_INDISPONIBLE");
pannes.banque=null;
assert.equal(fichierBanque.getBlob().getDataAsString(),partielle);
const diagnosticBanque=sources.fichiers.find(f=>f.getName()==="Diagnostic_Banque_Questions_v2.json"&&!f.isTrashed());
assert(diagnosticBanque);
// Deux réponses illisibles ne doivent ni boucler ni altérer les questions.
let compteurFormat=requetes.length;
pannes.banqueTexte=()=> '{"questions":[';
assert.equal(lotBanque().erreur,"BANQUE_GEMINI_INDISPONIBLE");
assert.equal(requetes.length,compteurFormat+2,"Une seule relance automatique de format");
assert.equal(fichierBanque.getBlob().getDataAsString(),partielle);
pannes.banqueTexte=null;
// Une erreur de syntaxe suivie d'un tableau nu : les trois questions
// manquantes sont acceptées sans recréer la première.
compteurFormat=requetes.length;
let demandesFormat=0;
pannes.banqueTexte=r=>++demandesFormat===1?'{"questions":[':JSON.stringify(r.questions);
const repriseBanque=lotBanque();
pannes.banqueTexte=null;
assert.equal(requetes.length,compteurFormat+2);
assert(repriseBanque.succes && repriseBanque.banque.complete);
assert.equal(repriseBanque.banque.nombreQuestions,4);
assert.equal(repriseBanque.banque.essentiellesDeuxFormats,2);
assert.equal(repriseBanque.banque.guidees,2);
assert.equal(repriseBanque.banque.autonomes,2);
const banqueFinale=JSON.parse(fichierBanque.getBlob().getDataAsString());
assert.equal(new Set(banqueFinale.questions.map(q=>q.id)).size,4);
assert(banqueFinale.questions.every(q=>q.niveau===1 && q.operation==="memoriser"),"Les niveaux et opérations inventés par Gemini ne font pas foi");
assert.equal(ancienneBanque.getBlob().getDataAsString(),texteBanqueV1);
assert(!ancienneBanque.isTrashed());
assert.deepEqual(banqueFinale.questions.filter(q=>q.type==="qcm").map(q=>q.correctes[0]),[0,1]);
assert(banqueFinale.questions.every(q=>q.elementsAttendus.length && q.connaissancesIds.includes(q.principaleId)));
assert.equal(ancienQuiz,fichier.getBlob().getDataAsString());
assert(diagnosticBanque.isTrashed());
const compteurBanque = requetes.length;
assert(lotBanque().banque.complete && etatBanque().banque.complete);
assert.equal(requetes.length,compteurBanque,"Une banque complète ne rappelle pas Gemini.");
assert.equal(JSON.parse(fichierCours.getBlob().getDataAsString()).banqueQuestions.fichierId,fichierBanque.getId());
// Une version d'analyse différente n'écrase pas la banque précédente.
const analyseOriginale=fichierAnalyse.getBlob().getDataAsString();
const analyseChangee=JSON.parse(analyseOriginale);analyseChangee.genereeLe="autre-version-fictive";
fichierAnalyse.setContent(JSON.stringify(analyseChangee));
assert.equal(etatBanque().banque.nombreQuestions,0);
assert.equal(fichierBanque.getBlob().getDataAsString(),JSON.stringify(banqueFinale));
fichierAnalyse.setContent(analyseOriginale);
assert(etatBanque().banque.complete);
assert.equal(requetes.length,compteurBanque);

// Cours dense : 24 connaissances textuelles dont 23 essentielles et une complémentaire;
// 1 essentielle nécessite une image et doit rester hors banque.
assert(generer(denseId).succes);
assert(valider("Cours dense fictif",denseId).succes);
const denseCoursId=dense.analyse.coursId;
const denseDossier=[...dossiers.values()].find(d=>d.nom==="Cours_"+denseCoursId);
assert(denseDossier);
const avantBanqueDense=requetes.length;
assert.equal(etatBanque(denseCoursId).banque.nombreObjectifs,47);
// Écriture du manifeste interrompue après écriture du premier lot.
pannes.manifeste=true;
assert.equal(lotBanque(denseCoursId).succes,false);
pannes.manifeste=false;
const etatDense=etatBanque(denseCoursId).banque;
assert.equal(etatDense.nombreQuestions,10);
assert.equal(requetes.length,avantBanqueDense+1);
let resumeDense=etatDense;
while(!resumeDense.complete){
  const rep=lotBanque(denseCoursId);assert(rep.succes);
  resumeDense=rep.banque;
  assert(requetes.length<=avantBanqueDense+7,"Lots bornés");
}
assert.equal(resumeDense.nombreQuestions,47);
assert.equal(resumeDense.essentiellesDeuxFormats,23);
assert.equal(resumeDense.connaissancesCouvertes,24);
assert.equal(resumeDense.essentiellesVisuelles,1);
assert.equal(resumeDense.objectifsRaisonnement,1);
assert.equal(resumeDense.questionsRaisonnement,1);
assert.equal(resumeDense.questionsLiees,1);
assert.equal(resumeDense.niveaux[2],1);
assert.equal(requetes.length,avantBanqueDense+5);
const fichierBanqueDense=denseDossier.fichiers.find(f=>f.getName()===resumeDense.fichierNom);
const banqueDense=JSON.parse(fichierBanqueDense.getBlob().getDataAsString());
const visuelle=dense.analyse.analyse.notions[0].connaissances.find(c=>c.supportVisuel==="necessaire").id;
assert(!banqueDense.questions.some(q=>q.connaissancesIds.includes(visuelle)));
console.log("OK — banque v2 persistante, 47 questions, couverture, liaison, exclusions visuelles, reprises et première banque intacte");

// Contrôles de qualité sur des faits fictifs, sans copier le cours réel.
const c1={id:"c1",notionId:"n1",notion:"Villes fictives",enonce:"Les trois capitales sont Aster, Brume et Cristal.",questionCible:"Quels sont les trois noms des capitales ?",reponseCible:"Aster, Brume et Cristal",importance:"essentielle",operations:["memoriser"],supportVisuel:"non"};
const c2={...c1,id:"c2",notionId:"n2",enonce:"Le commerce se déroule dans les marchés et les artisans proposent leurs objets.",questionCible:"Pourquoi les villes sont-elles des carrefours commerciaux ?",reponseCible:"Marchés et artisans",operations:["memoriser","comprendre"]};
const faits=new Map([[c1.id,c1],[c2.id,c2]]);
const plan=contexte.planQualiteBanque_([c1,c2]);
const qListe={type:"court",principaleId:"c1",connaissancesIds:["c1"],question:"Cite les trois capitales.",demarche:"restituer",operation:"memoriser",niveau:2,
  choix:[],correctes:[],reponsesAcceptees:["Aster, Brume et Cristal"],elementsAttendus:[{attendu:"Aster",variantes:[]},{attendu:"Brume",variantes:[]},{attendu:"Cristal",variantes:[]}],explication:"Les trois capitales sont Aster, Brume et Cristal."};
const verifierQualite=q=>contexte.verifierQuestionBanque_(q,faits,plan);
verifierQualite(qListe);
assert.throws(()=>verifierQualite({...qListe,question:"Cite les trois capitales parmi Aster, Brume et Cristal."}),/dévoilé/);
assert.throws(()=>verifierQualite({...qListe,reponsesAcceptees:["Aster",...qListe.reponsesAcceptees]}),/partielle/);
assert.throws(()=>verifierQualite({...qListe,reponsesAcceptees:["Aster et Brume",...qListe.reponsesAcceptees]}),/partielle/);
assert.equal(contexte.nombreListeSourceBanque_({...c1,questionCible:"Quelles sont les capitales ?"}),3);
assert.equal(contexte.nombreListeSourceBanque_({...c1,questionCible:"Pourquoi les villes sont importantes ?"}),0);
assert.equal(contexte.nombreListeSourceBanque_({...c1,questionCible:"Quels éléments sont cités ?",reponseCible:"Aster, Brume et Cristal (exemples A, B)"}),3);
const brutListe={...qListe,principale:1,liees:[1],reponsesAcceptees:["Aster","Aster, Brume et Cristal"]};
const convertie=contexte.convertirQuestionBanque_(brutListe,[{c:c1,restants:["autonome"]}],faits,plan,0);
assert.deepEqual([...convertie.reponsesAcceptees],["Aster, Brume et Cristal"]);
assert.throws(()=>verifierQualite({...qListe,reponsesAcceptees:["Aster et Brume"]}),/complète/);
assert.throws(()=>verifierQualite({...qListe,elementsAttendus:qListe.elementsAttendus.slice(0,2)}),/insuffisamment/);
assert.throws(()=>verifierQualite({...qListe,niveau:3}),/Démarche/);
const qRaison={...qListe,principaleId:"c2",connaissancesIds:["c2"],question:"Explique pourquoi ces villes jouent un rôle économique.",demarche:"expliquer",operation:"comprendre",niveau:2,reponsesAcceptees:["Les artisans vendent leurs objets dans les marchés."],elementsAttendus:[{attendu:"marchés",variantes:[]},{attendu:"artisans",variantes:[]}]};
verifierQualite(qRaison);
assert.throws(()=>verifierQualite({...qRaison,question:"Comment s'appelle le lieu de commerce ?",elementsAttendus:[{attendu:"marchés",variantes:[]}]}),/vraie consigne/);
assert.throws(()=>verifierQualite({...qRaison,demarche:"restituer",operation:"memoriser"}),/compréhension/);
assert.throws(()=>verifierQualite({...qRaison,demarche:"appliquer",operation:"appliquer",niveau:3,question:"Applique la règle."}),/Application non attestée/);
// Une synthèse peut faire appel à une connaissance située dans le lot suivant.
const eloignes=Array.from({length:6},(_,i)=>({...c1,id:"e"+i,notionId:i===0||i===5?"commune":"n"+i,
  questionCible:"Que faut-il retenir de cette information ?",enonce:"Fait fictif "+i,reponseCible:"Élément "+i}));
const lotEloigne=contexte.choisirLotBanque_(eloignes,[]);
assert.equal(lotEloigne.filter(x=>x.restants.length).length,5);
assert.equal(lotEloigne.length,6);
assert.equal(lotEloigne[5].c.id,"e5");
assert.equal(lotEloigne[5].restants.length,0);
const carteEloignee=new Map(eloignes.map(c=>[c.id,c]));
const planEloigne=contexte.planQualiteBanque_(eloignes);
assert.throws(()=>contexte.convertirQuestionBanque_({principale:6},lotEloigne,carteEloignee,planEloigne,0),/simple appui/);
console.log("OK — liste complète, réponse dévoilée, correction partielle, difficulté réelle et compréhension contrôlées");
// Les réparations sont exclusivement syntaxiques : pas de modification des
// virgules situées à l'intérieur des questions, ni de reconstruction de texte.
const lireJson=texte=>JSON.parse(JSON.stringify(contexte.lireLotBanque_(texte)));
const fictive={principale:1,question:'Le texte contient ,} et ,] ainsi qu’un "guillemet".'};
assert.deepEqual(lireJson(JSON.stringify([fictive])),{questions:[fictive]});
assert.deepEqual(lireJson(JSON.stringify(fictive)),{questions:[fictive]});
assert.deepEqual(lireJson('```json\n{"questions":['+JSON.stringify(fictive)+',],}\n```'),{questions:[fictive]});
assert.throws(()=>lireJson('{"questions":[{"principale":1,"question":"incomplet'));
assert.throws(()=>lireJson('{"autre":"pas un questionnaire"}'));
console.log("OK — tableau nu, objet unique, virgules finales et relance JSON bornée");

// Étape 4 : séries non persistées, sélection sans IA et correction structurée.
const seance = (coursId, mode, precedents = [], token = jeton) =>
  appeler("preparerSeance", { jeton: token, coursId, mode, precedents });
assert.equal(seance(cours.id, "entrainement", [], "invalide").erreur, "SESSION_INVALIDE");
assert.equal(seance(cours.id, "inconnu").erreur, "MODE_REVISION_INVALIDE");
assert.equal(seance(cours.id, "entrainement", ["invalide"]).erreur, "MODE_REVISION_INVALIDE");
assert.equal(seance(crypto.randomUUID(), "entrainement").erreur, "COURS_INTROUVABLE");
assert(listerCours().find(c => c.id === cours.id).banquePrete);
const avantSeances = requetes.length, avantCorrections = corrections.length;
const banqueAvantSeances = fichierBanqueDense.getBlob().getDataAsString();
const fichiersAvantSeances = quiz.fichiers.length;
const estGuidee = q => ["qcm", "multiple", "vrai_faux"].includes(q.type);
for (const mode of ["decouverte","entrainement","evaluation"]) {
  const petite = seance(cours.id, mode);
  assert(petite.succes);
  assert.equal(petite.quiz.questions.length, 2, "Un petit cours ne doit pas être gonflé artificiellement");
  if (mode === "decouverte") assert(petite.quiz.questions.every(estGuidee));
  if (mode === "entrainement") {
    assert(petite.quiz.questions.some(estGuidee) && petite.quiz.questions.some(q=>!estGuidee(q)));
    assert.equal(petite.quiz.reprises.length, 2);
  }
  const r = seance(denseCoursId, mode);
  assert(r.succes);
  const qs = r.quiz.questions, ids = qs.flatMap(q=>q.connaissancesIds);
  assert.equal(ids.length, new Set(ids).size, "Pas de redondance de connaissances dans la série initiale");
  assert(qs.every(q => !q.connaissancesIds.includes(visuelle)));
  assert.equal(r.quiz.couverture.connaissances, ids.length);
  assert.equal(qs.length, {decouverte:8,entrainement:12,evaluation:20}[mode]);
  const nbGuidees = qs.filter(estGuidee).length;
  assert.equal(nbGuidees, {decouverte:8,entrainement:4,evaluation:4}[mode]);
  assert(qs.slice(0, nbGuidees).every(estGuidee));
  assert(qs.slice(nbGuidees).every(q=>!estGuidee(q)));
  if (mode === "evaluation") assert(qs.some(q=>q.operation!=="memoriser"));
  assert.equal(r.quiz.reprises.length > 0, mode === "entrainement");
  for (const q of qs.filter(estGuidee)) {
    const source = banqueDense.questions.find(v=>v.id===q.id);
    assert.deepEqual(q.correctes.map(i=>q.choix[i]),source.correctes.map(i=>source.choix[i]));
  }
  const precedente = qs.map(q=>q.id);
  const suivante = seance(denseCoursId, mode, precedente);
  assert(suivante.succes);
  assert(suivante.quiz.questions.some(q=>!precedente.includes(q.id)));
}
assert.equal(requetes.length, avantSeances, "Sélection et renouvellement sans appel Gemini");
assert.equal(corrections.length, avantCorrections);
assert.equal(fichierBanqueDense.getBlob().getDataAsString(), banqueAvantSeances);
assert.equal(quiz.fichiers.length, fichiersAvantSeances, "Aucun nouveau fichier Quiz");

const reponseLocale = (q, r) => JSON.parse(JSON.stringify(contexte.evaluerReponseLocaleSeance_(q,r)));
assert.deepEqual(reponseLocale(qListe, "CRISTAL, aster et Brume"), {correcte:true,partielle:false});
assert.deepEqual(reponseLocale(qListe, "Aster, Brume"), {correcte:false,partielle:true,
  detail:{acquis:["Aster","Brume"],manquants:["Cristal"],incorrects:[],erreurSupplementaire:null}});
assert.deepEqual(reponseLocale(qListe, "Aster, Aster"), {correcte:false,partielle:true,
  detail:{acquis:["Aster"],manquants:["Brume","Cristal"],incorrects:[],erreurSupplementaire:null}});
assert.equal(reponseLocale(qListe, "Aster, Brume, pas Cristal"), null, "Pas de validation par simple présence de mots");
assert.equal(reponseLocale(qListe, "Aster, Brume, Cristal, Une autre ville"), null);
const qMulti = {...qListe, question:"Qui dirige la cité et quelle est sa profession ?",
  elementsAttendus:[{attendu:"Camille",variantes:[]},{attendu:"artisan",variantes:[]}],
  reponsesAcceptees:["Camille","Camille, artisan"]};
assert.deepEqual(reponseLocale(qMulti, "Camille"), {correcte:false,partielle:true,
  detail:{acquis:["Camille"],manquants:["artisan"],incorrects:[],erreurSupplementaire:null}});
assert.deepEqual(reponseLocale(qMulti, "Camille, artisan"), {correcte:true,partielle:false});
assert.equal(contexte.questionUtilisableSeance_({...qRaison,demarche:"relier",
  question:"Explique leurs liens, le grand marché central étant situé ici.",
  elementsAttendus:[{attendu:"Le grand marché central",variantes:[]}]}),false);
const questionEcrite = banqueFinale.questions.find(q=>!estGuidee(q));
const paramCorrection = {jeton,coursId:cours.id,empreinteAnalyse:banqueFinale.empreinteAnalyse,
  questionId:questionEcrite.id,reponse:questionEcrite.reponsesAcceptees[0]};
const corrigerSeance = p => appeler("corrigerReponseSeance",{...paramCorrection,...p});
assert.equal(corrigerSeance({jeton:"invalide"}).erreur,"SESSION_INVALIDE");
assert.equal(corrigerSeance({empreinteAnalyse:"autre"}).erreur,"SEANCE_MODIFIEE");
assert.equal(corrigerSeance({questionId:"invalide"}).erreur,"REPONSE_SEANCE_INVALIDE");
assert.equal(corrigerSeance({reponse:"x".repeat(601)}).erreur,"REPONSE_SEANCE_INVALIDE");
assert.deepEqual(corrigerSeance(),{succes:true,correcte:true,partielle:false});
assert.equal(corrections.length,avantCorrections);
const correctionPartielleFictive = preuve => ({criteres:[
  {attendu:"Connaissance comprise",etat:"acquis",preuve},
  {attendu:"Précision à apporter",etat:"manquant",preuve:null}
],erreurSupplementaire:null});
pannes.correctionStructuree = correctionPartielleFictive("formulation différente");
assert.deepEqual(corrigerSeance({reponse:"formulation différente"}),{succes:true,correcte:false,partielle:true,
  detail:{acquis:["Connaissance comprise"],manquants:["Précision à apporter"],incorrects:[],erreurSupplementaire:null}});
assert.equal(corrections.length,avantCorrections+1);
assert.match(corrections.at(-1).contents[0].parts[0].text,/CORRECTION_SEANCE_JSON/);
pannes.correctionStructuree = {correcte:true,partielle:true};
assert.equal(corrigerSeance({reponse:"autre formulation"}).erreur,"CORRECTION_SEANCE_INDISPONIBLE");
pannes.correctionStructuree = null;
const compteurCorrection = cache.get("corrections_heure-fictive");
cache.set("corrections_heure-fictive","30");
assert.equal(corrigerSeance({reponse:"formulation nouvelle"}).erreur,"LIMITE_CORRECTIONS");
assert(corrigerSeance().correcte, "Les réponses reconnues ne consomment pas le quota IA");
if(compteurCorrection) cache.set("corrections_heure-fictive",compteurCorrection);
else cache.delete("corrections_heure-fictive");
console.log("OK — découverte, entraînement, évaluation, diversité, reprise, correction partielle et quota partagé");

// Le cas de comparaison des positions : une proposition correcte et une
// omission sont distinguées, même si les variantes sont formulées autrement.
const qVolcan={...qListe,demarche:"comparer",operation:"comprendre",
  question:"Explique ce qui différencie le magma de la lave d'après sa position.",
  reponsesAcceptees:["Le magma atteint la surface ; il devient de la lave"],
  explication:"Le magma est sous la surface de la Terre ; en surface il est appelé lave.",
  elementsAttendus:[{attendu:"Le magma atteint la surface",variantes:[]},{attendu:"Il devient de la lave",variantes:[]}]};
const critMagma = {attendu:"Le magma se trouve sous la surface",etat:"acquis",preuve:"le magma est sous terre"};
const critLave = {attendu:"La lave se trouve à la surface",etat:"manquant",preuve:null};
const correctionVolcan = (criteres, erreurSupplementaire=null) => ({criteres,erreurSupplementaire});
const evalVolcan = (r, objet) => JSON.parse(JSON.stringify(contexte.interpreterCorrectionSeance_(objet,qVolcan,r)));
const verdictVolcan = {correcte:false,partielle:true,detail:{
  acquis:[critMagma.attendu],manquants:[critLave.attendu],incorrects:[],erreurSupplementaire:null
}};
assert.deepEqual(evalVolcan("le magma est sous terre",correctionVolcan([critMagma,critLave])),verdictVolcan);
const avantVolcan = corrections.length;
pannes.correctionStructuree = correctionVolcan([critMagma,critLave]);
assert.deepEqual(JSON.parse(JSON.stringify(contexte.corrigerSemantiquementSeance_(qVolcan,"le magma est sous terre",[c1,c2]))),verdictVolcan);
assert.equal(corrections.length,avantVolcan+1);
const contexteCorrection=JSON.parse(corrections.at(-1).contents[0].parts[0].text.split("CORRECTION_SEANCE_JSON:\n")[1]);
assert.equal(contexteCorrection.explication,qVolcan.explication);
assert.equal(contexteCorrection.nombreDeCriteresMinimum,2);
assert.deepEqual(evalVolcan("le magma est sous terre et la lave en surface",correctionVolcan([critMagma,
  {...critLave,etat:"acquis",preuve:"la lave en surface"}])),{correcte:true,partielle:false});
assert.deepEqual(evalVolcan("le magma est sous terre et la lave sous terre",correctionVolcan([critMagma,
  {...critLave,etat:"incorrect",preuve:"la lave sous terre"}])).detail.incorrects,[critLave.attendu]);
assert.throws(()=>evalVolcan("le magma est sous terre",correctionVolcan([critMagma])),/CORRECTION_SEANCE_INDISPONIBLE/);
assert.throws(()=>evalVolcan("le magma est sous terre",correctionVolcan([critMagma,
  {...critLave,etat:"acquis",preuve:"la lave est à la surface"}])),/CORRECTION_SEANCE_INDISPONIBLE/);
assert.throws(()=>evalVolcan("le magma est sous terre",correctionVolcan([critMagma,critMagma])),/CORRECTION_SEANCE_INDISPONIBLE/);
assert.equal(contexte.preuveDansReponseSeance_("2","20"),false);
assert.equal(contexte.preuveDansReponseSeance_("deux","douze"),false);
assert.equal(contexte.preuveDansReponseSeance_("Magma","le magma est sous terre"),true);
// Une affirmation supplémentaire contredisant la réponse ne vaut pas une
// validation complète, même si tous les critères demandés sont acquis.
const avecErreur=evalVolcan("le magma est sous terre, la lave en surface, la lave est froide",
  correctionVolcan([critMagma,{...critLave,etat:"acquis",preuve:"la lave en surface"}],
    {explication:"La lave à sa sortie est chaude",preuve:"la lave est froide"}));
assert(!avecErreur.correcte && avecErreur.partielle);
assert.equal(avecErreur.detail.erreurSupplementaire,"La lave à sa sortie est chaude");
assert.throws(()=>contexte.interpreterCorrectionSeance_({criteres:[{attendu:"Aster",etat:"acquis",preuve:"Aster"}],erreurSupplementaire:null},qListe,"Aster"),/CORRECTION_SEANCE_INDISPONIBLE/);
pannes.correctionStructuree=null;
console.log("OK — critères indépendants, preuves issues de la réponse, omissions et contresens distingués");

// Étape 5 : stockage de séances complètes, résultat recalculé et historique.
const sauvegarder = (planTentative,reponses,extra={}) => appeler("enregistrerTentative",{jeton,planTentative,reponses,...extra});
const progression = (coursId=cours.id,token=jeton) => appeler("progressionCours",{jeton:token,coursId});
const planTest = seance(cours.id,"entrainement").quiz;
const guideeTest = planTest.questions.find(estGuidee), autonomeTest = planTest.questions.find(q=>!estGuidee(q));
const bonneReponse = q => estGuidee(q) ? {questionId:q.id,choix:q.correctes.map(i=>q.choix[i])}
  : {questionId:q.id,reponse:q.reponsesAcceptees[0]};
const fausseGuidee = {questionId:guideeTest.id,choix:[guideeTest.choix.find((_,i)=>!guideeTest.correctes.includes(i))]};
const textePartiel = "Réponse différente, même idée.";
pannes.correctionStructuree = correctionPartielleFictive(textePartiel);
const recuPartiel = corrigerSeance({questionId:autonomeTest.id, reponse:textePartiel,planTentative:planTest.planTentative});
pannes.correctionStructuree = null;
assert(recuPartiel.succes && recuPartiel.partielle && recuPartiel.recu,JSON.stringify(recuPartiel));
const initialesFausses = planTest.questions.map(q=>estGuidee(q)?fausseGuidee:
  {questionId:q.id,reponse:textePartiel,recu:recuPartiel.recu});
const reprisesTest = planTest.questions.map(q=>bonneReponse(planTest.reprises.find(r=>r.questionId===q.id).variante));
const reponsesTest = [...initialesFausses,...reprisesTest];
const nbCorrectionsSauvegarde = corrections.length;
assert.equal(progression(cours.id,"invalide").erreur,"SESSION_INVALIDE");
assert.equal(sauvegarder(planTest.planTentative,reponsesTest,{jeton:"invalide"}).erreur,"SESSION_INVALIDE");
assert.equal(sauvegarder({...planTest.planTentative,contenu:planTest.planTentative.contenu.replace('"entrainement"','"evaluation"')},reponsesTest).erreur,"TENTATIVE_INVALIDE");
assert.equal(sauvegarder(planTest.planTentative,reponsesTest.slice(0,-1)).erreur,"TENTATIVE_INCOMPLETE");
const modifiees = reponsesTest.map(r=>r.recu?{...r,reponse:"Autre réponse"}:r);
assert.equal(sauvegarder(planTest.planTentative,modifiees).erreur,"TENTATIVE_INVALIDE");
assert.equal(sauvegarder(planTest.planTentative,reponsesTest.map(r=>r.recu?{...r,recu:null}:r)).erreur,"TENTATIVE_INCOMPLETE");
const autrePlan = seance(cours.id,"entrainement").quiz;
assert.throws(()=>contexte.correctionDepuisRecu_(JSON.parse(autrePlan.planTentative.contenu),autonomeTest.id,textePartiel,recuPartiel.recu),/TENTATIVE_INVALIDE/);
assert.equal(progression().progression.nombreTentatives,0);
pannes.tentativeAvantCreation=true;
assert.equal(sauvegarder(planTest.planTentative,reponsesTest).erreur,"SAUVEGARDE_TENTATIVE_INTERROMPUE");
pannes.tentativeAvantCreation=false;
assert.equal(progression().progression.nombreTentatives,0);
pannes.tentativeApresCreation=true;
assert.equal(sauvegarder(planTest.planTentative,reponsesTest).erreur,"SAUVEGARDE_TENTATIVE_INTERROMPUE");
pannes.tentativeApresCreation=false;
const collection = (token=jeton) => appeler("collectionFamille",{jeton:token});
const choisir = (id,token=jeton) => appeler("choisirRecompense",{jeton:token,id});
assert.equal(collection("invalide").erreur,"SESSION_INVALIDE");
assert.equal(choisir("compagnon-renard","invalide").erreur,"SESSION_INVALIDE");
assert.equal(collection().collection.gouttes,0);
assert.equal(choisir("compagnon-dragon").erreur,"COLLECTION_VERROUILLEE");
assert.equal(choisir("introuvable").erreur,"COLLECTION_VERROUILLEE");
assert(!archives.fichiers.some(f=>f.getName()==="Collection_RevisFacile.json"),"Pas d'écriture sur simple consultation");
pannes.collectionAvantEcriture=true;
assert.equal(sauvegarder(planTest.planTentative,reponsesTest).erreur,"COLLECTION_ENREGISTREMENT");
pannes.collectionAvantEcriture=false;
assert.equal(progression().progression.nombreTentatives,1);
assert.equal(collection().collection.gouttes,0);
pannes.collectionApresEcriture=true;
assert.equal(sauvegarder(planTest.planTentative,reponsesTest).erreur,"COLLECTION_ENREGISTREMENT");
pannes.collectionApresEcriture=false;
assert.equal(collection().collection.gouttes,7);
const confirme = sauvegarder(planTest.planTentative,reponsesTest,{score:{correctes:999,total:2},gouttes:9999});
assert(confirme.succes && confirme.dejaEnregistree);
assert.deepEqual(confirme.resultat.score,{total:2,correctes:0,partielles:1});
assert.deepEqual(confirme.resultat.reprises,{total:2,correctes:2,partielles:0});
assert.deepEqual(confirme.gain,{gouttes:7,seance:5,correctes:0,reprises:2,bonusAutonomie:0,limiteJour:false,deblocages:[]});
assert.equal(confirme.collection.gouttes,7);
assert.equal(archives.fichiers.filter(f=>f.getName()==="Collection_RevisFacile.json"&&!f.isTrashed()).length,1);
assert.equal(sauvegarder(planTest.planTentative,[]).collection.gouttes,7);

assert.deepEqual(sauvegarder(planTest.planTentative,[]).resultat,confirme.resultat);
assert.equal(progression().progression.nombreTentatives,1);
assert.deepEqual(progression().progression.synthese,{total:2,autonomie:0,consolider:2,revoir:0,nouveau:0});
// Le mode entraînement relit les résultats réellement enregistrés (pas de
// statut envoyé par le navigateur) : les réussites après reprise deviennent
// des objectifs de restitution autonome lors d'une nouvelle séance.
const planConsolide=seance(cours.id,"entrainement").quiz;
assert.deepEqual(planConsolide.personnalisation,{revoir:0,consolider:2,nouveau:0,autonomie:0});
assert(planConsolide.questions.every(q=>!estGuidee(q)));
assert(!seance(cours.id,"decouverte").quiz.personnalisation);
assert(!seance(cours.id,"evaluation").quiz.personnalisation);

const planAutonomie=seance(cours.id,"evaluation").quiz;
pannes.collectionApresEcriture=true;
assert.equal(sauvegarder(planAutonomie.planTentative,planAutonomie.questions.map(bonneReponse)).erreur,"COLLECTION_ENREGISTREMENT");
pannes.collectionApresEcriture=false;
const resultatAutonomie=sauvegarder(planAutonomie.planTentative,planAutonomie.questions.map(bonneReponse));
assert(resultatAutonomie.succes && resultatAutonomie.dejaEnregistree);
assert.equal(resultatAutonomie.gain.bonusAutonomie,3*planAutonomie.questions.filter(q=>!estGuidee(q)).length);
assert.equal(resultatAutonomie.gain.gouttes,7+resultatAutonomie.gain.bonusAutonomie);
assert.equal(collection().collection.gouttes,7+resultatAutonomie.gain.gouttes);
assert.equal(sauvegarder(planAutonomie.planTentative,[]).collection.gouttes,collection().collection.gouttes);

assert.equal(resultatAutonomie.resultat.score.correctes,2);
assert.equal(progression().progression.nombreTentatives,2);
assert(progression().progression.synthese.autonomie>0);
assert.equal(progression(denseCoursId).progression.nombreTentatives,0);
assert.equal(corrections.length,nbCorrectionsSauvegarde,"Ni la sauvegarde ni la progression n'appellent Gemini");
assert.equal(quiz.fichiers.length,fichiersAvantSeances);
const dossiersEssaiCours=contexte.coursArchive_(contexte.PropertiesService.getScriptProperties(),cours.id).dossier;
const historiqueEssai=contexte.lireTentativesCours_(dossiersEssaiCours,cours.id).tentatives;
assert.equal(historiqueEssai.length,2);
const nouvelleAnalyse = contexte.calculerProgressionCours_(contexte.contexteSeance_(cours.id).connaissances,historiqueEssai,"a".repeat(64));
assert.equal(nouvelleAnalyse.synthese.nouveau,2,"Ne pas mélanger deux analyses");
console.log("OK — plans et reçus signés, réponse Unicode, sauvegarde idempotente, échecs Drive, scores et acquis");

// Étape 6 : fixture équilibrée, indépendante de la richesse aléatoire
// de la banque réelle. Les 24 cibles disposent des deux formats.
const ciblesAdaptation=Array.from({length:24},(_,i)=>({
  id:"cible-"+i,notionId:"notion-"+i,notion:"Notion "+i,questionCible:"Repère "+i,
  importance:i===0?"complementaire":"essentielle",supportVisuel:"non"
}));
const banqueAdaptation={questions:ciblesAdaptation.flatMap((c,i)=>[true,false].map((guidee,j)=>({
  id:"q-"+(i*2+j+1).toString(16).padStart(32,"0"),principaleId:c.id,connaissancesIds:[c.id],
  type:guidee?"qcm":"court",question:(guidee?"Choisis":"Indique")+" le repère "+i,
  choix:guidee?["A","B","C"]:[],correctes:guidee?[0]:[],reponsesAcceptees:guidee?[]:["A"],
  niveau:guidee?1:2,demarche:"restituer",operation:"memoriser",elementsAttendus:[{attendu:"A",variantes:[]}]
})))};
const statutMixte=i=>i<5?"revoir":i<11?"consolider":i<16?"nouveau":"autonomie";
const suiviAdaptation=fonction=>ciblesAdaptation.map((c,i)=>({
  id:c.id,statut:fonction(i),tentatives:fonction(i)==="nouveau"?0:1,
  dernierEnregistrement:fonction(i)==="nouveau"?null:new Date(Date.UTC(2026,0,i+1)).toISOString()
}));
const adapter=(suivi,mode="entrainement",banque=banqueAdaptation,precedents=[])=>JSON.parse(JSON.stringify(
  contexte.construireSeance_(banque,ciblesAdaptation,mode,precedents,()=>0.5,suivi)
));
const mixte=adapter(suiviAdaptation(statutMixte));
assert.deepEqual(mixte.personnalisation,{revoir:5,consolider:6,nouveau:1,autonomie:0});
assert.equal(mixte.questions.length,12);
assert(mixte.questions.some(q=>q.principaleId==="cible-0"),"Une erreur complémentaire reste prioritaire");
assert(mixte.questions.filter(q=>statutMixte(Number(q.principaleId.split("-")[1]))==="revoir").every(estGuidee));
assert(mixte.questions.filter(q=>statutMixte(Number(q.principaleId.split("-")[1]))==="consolider").every(q=>!estGuidee(q)));
assert.equal(new Set(mixte.questions.map(q=>q.principaleId)).size,12);
assert(mixte.questions.slice(0,mixte.questions.filter(estGuidee).length).every(estGuidee));
assert.equal(mixte.reprises.length,12);
assert(mixte.reprises.every(r=>r.questionId!==r.variante.id));
const peuARetravailler=adapter(suiviAdaptation(i=>i===0?"revoir":i===1?"consolider":"autonomie"));
assert.deepEqual(peuARetravailler.personnalisation,{revoir:1,consolider:1,nouveau:0,autonomie:3});
assert.equal(peuARetravailler.questions.length,5,"Ne pas remplir la série de rappels");
const toutAcquis=adapter(suiviAdaptation(()=>"autonomie"));
assert.deepEqual(toutAcquis.personnalisation,{revoir:0,consolider:0,nouveau:0,autonomie:5});
assert(toutAcquis.questions.every(q=>!estGuidee(q)));
assert.deepEqual(toutAcquis.questions.map(q=>q.principaleId),["cible-1","cible-2","cible-3","cible-4","cible-5"],"Rappels essentiels les moins récents");
for(const mode of ["decouverte","evaluation"]) {
  const adapte=adapter(suiviAdaptation(statutMixte),mode),normal=adapter(null,mode);
  assert.deepEqual(adapte,normal,"Les deux autres modes ne sont pas personnalisés");
}
const sansHistorique=adapter(suiviAdaptation(()=>"nouveau"));
assert(!sansHistorique.personnalisation);
assert.deepEqual(sansHistorique,adapter(null));
const formatsManquants={questions:banqueAdaptation.questions.filter(q=>q.principaleId==="cible-0"?!estGuidee(q):q.principaleId==="cible-1"?estGuidee(q):true)};
const secours=adapter(suiviAdaptation(i=>i===0?"revoir":i===1?"consolider":"autonomie"),"entrainement",formatsManquants);
assert(secours.questions.some(q=>q.principaleId==="cible-0"&&!estGuidee(q)));
assert(secours.questions.some(q=>q.principaleId==="cible-1"&&estGuidee(q)));
assert.equal(corrections.length,nbCorrectionsSauvegarde);
console.log("OK — entraînement personnalisé, priorité des états, formats adaptés, rappels limités, découverte et évaluation inchangées");
// Les nouvelles tentatives du même mode le même jour ne recommencent pas
// les gains. Les connaissances autonomes restent uniques même après erreur.
const avantRepeat=collection().collection.gouttes;
const planRepeat=seance(cours.id,"evaluation").quiz;
const repeat=sauvegarder(planRepeat.planTentative,planRepeat.questions.map(bonneReponse));
assert(repeat.succes && repeat.gain.limiteJour);
assert.equal(repeat.gain.seance,0);assert.equal(repeat.gain.correctes,0);
assert.equal(repeat.gain.gouttes,0);
assert.equal(repeat.collection.gouttes,avantRepeat);
const candidat=contexte.lireTentativesCours_(dossiersEssaiCours,cours.id).tentatives.find(t=>t.id===planAutonomie.id);
const contexteGain=contexte.analyserProfilRecompenses_(contexte.profilRecompensesVide_());
assert.equal(contexte.ajouterGainRecompenses_(contexteGain,{...candidat,recompensesSchema:undefined}),null,"Pas de rétroactivité");
const gPremier=contexte.ajouterGainRecompenses_(contexteGain,candidat);
assert.equal(contexte.ajouterGainRecompenses_(contexteGain,candidat).gouttes,gPremier.gouttes);
const gSecond=contexte.ajouterGainRecompenses_(contexteGain,{...candidat,id:crypto.randomUUID()});
assert.equal(gSecond.gouttes,0);
const lendemain=new Date(Date.parse(candidat.enregistreeLe)+86400000).toISOString();
const gLendemain=contexte.ajouterGainRecompenses_(contexteGain,{...candidat,id:crypto.randomUUID(),enregistreeLe:lendemain});
assert.equal(gLendemain.seance,5);assert.equal(gLendemain.autonomies.length,0);
assert(contexte.analyserProfilRecompenses_(contexteGain.profil).total>0);
const debloques=collection().collection.catalogue.filter(e=>e.debloque);
assert(debloques.some(e=>e.id==="compagnon-chouette"));
const choixChouette=choisir("compagnon-chouette");
assert(choixChouette.succes);
assert.equal(choixChouette.collection.gouttes,avantRepeat);
assert.equal(collection(autreJeton).collection.selection.compagnon,"compagnon-chouette");
assert.equal(choisir("compagnon-griffon").erreur,"COLLECTION_VERROUILLEE");
assert.equal(collection().collection.selection.compagnon,"compagnon-chouette");
console.log("OK — gouttes validées côté serveur, reprise des écritures, seuils, plafond journalier et collection partagée");


// Étape 6 bis : archivage direct, isolation et mise à la corbeille du cours.
const lotDirect=crypto.randomUUID();
const publierDirect=(titre,token=jeton)=>appeler("validerCours",{jeton:token,lotId:lotDirect,titre});
assert(preparer(lotDirect,1).succes);
assert(chargerPhoto(lotDirect,0,premierCours[0]).succes);
assert.equal(publierDirect("Cours direct").erreur,"BANQUE_ANALYSE_REQUISE");
const analyseDirecte=appeler("analyserCours",{jeton,lotId:lotDirect});
assert(analyseDirecte.succes);
const coursDirectId=analyseDirecte.analyse.coursId;
const iaAvantArchive=requetes.length,quizAvantArchive=quiz.fichiers.length;
assert.equal(publierDirect("Cours direct",autreJeton).erreur,"LOT_INVALIDE");
pannes.deplacement=true;
assert.equal(publierDirect("Cours direct").erreur,"ARCHIVAGE_INTERROMPU");
pannes.deplacement=false;
const archiveDirecte=publierDirect("Cours direct");
assert(archiveDirecte.succes && archiveDirecte.cours.id===coursDirectId);
assert.equal(publierDirect("Titre différent").cours.titre,"Cours direct");
assert.equal(requetes.length,iaAvantArchive);
assert.equal(quiz.fichiers.length,quizAvantArchive);
const dossierDirect=contexte.coursArchive_(contexte.PropertiesService.getScriptProperties(),coursDirectId).dossier;
const analyseAvantRenommage=dossierDirect.fichiers.find(f=>f.getName().startsWith("Analyse_")).getBlob().getDataAsString();
assert.equal(appeler("renommerCours",{jeton,id:coursDirectId,titreActuel:"Cours direct",titre:"Cours renommé"}).cours.titre,"Cours renommé");
assert.equal(dossierDirect.fichiers.find(f=>f.getName().startsWith("Analyse_")).getBlob().getDataAsString(),analyseAvantRenommage);
assert.equal(dossierDirect.getName(),"Cours_"+coursDirectId);
const titreCoursInitial=listerCours().find(c=>c.id===cours.id).titre;
const acquisAvantRenommer=progression().progression;
assert(appeler("renommerCours",{jeton,id:cours.id,titreActuel:titreCoursInitial,titre:"Titre de test"}).succes);
assert.deepEqual(progression().progression,acquisAvantRenommer,"Renommer ne réinitialise pas les acquis");
assert(appeler("renommerCours",{jeton,id:cours.id,titreActuel:"Titre de test",titre:titreCoursInitial}).succes);
assert.equal(appeler("renommerCours",{jeton,id:coursDirectId,titreActuel:"Cours direct",titre:"Autre"}).erreur,"TITRE_MODIFIE");
const lieId=crypto.randomUUID();
const lie=quiz.createFile("Quiz_"+lieId+".json",JSON.stringify({id:lieId,coursId:coursDirectId,titre:"Ancien lié",questions:[{type:"qcm"}]}),"application/json");
assert.equal(lister().find(q=>q.id===lieId).coursId,coursDirectId);
const supprimerDirect=(titre="Cours renommé",token=jeton)=>appeler("supprimerCours",{jeton:token,id:coursDirectId,titre});
assert.equal(supprimerDirect("Cours renommé","invalide").erreur,"SESSION_INVALIDE");
assert.equal(supprimerDirect("Mauvais titre").erreur,"TITRE_MODIFIE");
props.set("BANQUE_EN_COURS_V2_"+coursDirectId,JSON.stringify({jusqua:Date.now()+10000}));
assert.equal(supprimerDirect().erreur,"BANQUE_EN_COURS");
props.delete("BANQUE_EN_COURS_V2_"+coursDirectId);
assert(lotBanque(coursDirectId).succes);
const seanceDirecte=seance(coursDirectId,"decouverte").quiz;
const gouttesAvantSuppression=collection().collection.gouttes;
pannes.collectionAvantEcriture=true;
assert.equal(sauvegarder(seanceDirecte.planTentative,seanceDirecte.questions.map(bonneReponse)).erreur,"COLLECTION_ENREGISTREMENT");
assert.equal(supprimerDirect().erreur,"COLLECTION_ENREGISTREMENT");
assert(!dossierDirect.isTrashed(),"Protection du crédit non confirmé");
pannes.collectionAvantEcriture=false;
pannes.archiveCorbeille=true;
assert.equal(supprimerDirect().erreur,"SUPPRESSION_INTERROMPUE");
pannes.archiveCorbeille=false;
assert(!dossierDirect.isTrashed() && !lie.isTrashed(),"Retour arrière sur les fichiers liés");
assert(supprimerDirect().coursSupprime);
assert(dossierDirect.isTrashed() && lie.isTrashed());
const totalApresSuppression=collection().collection.gouttes;
assert.equal(totalApresSuppression,gouttesAvantSuppression+5+seanceDirecte.questions.length);
assert.equal(collection().collection.selection.compagnon,"compagnon-chouette");
const registre=archives.fichiers.find(f=>f.getName()==="Collection_RevisFacile.json"&&!f.isTrashed());
registre.setTrashed(true);
assert.equal(collection().erreur,"COLLECTION_INVALIDE","Ne pas réinitialiser une collection disparue");
registre.setTrashed(false);
assert.equal(collection().collection.gouttes,totalApresSuppression);
assert(supprimerDirect().dejaSupprime);
assert(!listerCours().some(c=>c.id===coursDirectId));
assert(listerCours().some(c=>c.id===cours.id));
assert(!sources.isTrashed(),"Le cours voisin est intact");
assert.equal(publierDirect("Cours direct").erreur,"COURS_INTROUVABLE","Ne pas ressusciter un lot supprimé");
console.log("OK — archive directe idempotente, renommage sans réanalyse, suppression de la séquence et des quiz liés, isolation");
const grandeSeance=seance(denseCoursId,"evaluation").quiz;
const gainDense=sauvegarder(grandeSeance.planTentative,grandeSeance.questions.map(bonneReponse));
assert(gainDense.succes,JSON.stringify(gainDense));
assert(gainDense.collection.gouttes>=50);
const totalAvantChoix=gainDense.collection.gouttes;
assert(choisir("lieu-bibliotheque").succes);
assert(choisir("objet-potion").succes);
assert.equal(collection(autreJeton).collection.selection.lieu,"lieu-bibliotheque");
assert.equal(collection(autreJeton).collection.selection.objet,"objet-potion");
assert.equal(collection().collection.gouttes,totalAvantChoix);







console.log("OK — analyse enrichie, validation de couverture, réanalyse isolée et reprise");

console.log("OK — mise en corbeille, retour arrière, reprise et restauration");

console.log("OK — sessions, limites, isolation, reprises, archivage et anciens questionnaires");

async function testerInterface(kit = false, preprodPath = null) {
  // Isoler chaque parcours simulé de l'historique des autres tests :
  // début sans résultat, puis personnalisation après la première séance.
  const testsArchive=contexte.dossierTentativesCours_(dossiersEssaiCours);
  for (const f of testsArchive?.fichiers || []) f.setTrashed(true);

  const html = fs.readFileSync(preprodPath || path.join(dossierProjet, kit ? "kit-test/Index.html" : "index.html"), "utf8");
  const stockage = new Map();
  const fichiers = ["fractions-1", "fractions-2"].map(nom => new File(
    [Buffer.from(photo(nom), "base64")], nom + ".jpg", { type: "image/jpeg" }
  ));
  let coupeEnvoi = true;
  let coupeGeneration = true;
  let coupeValidation = true;
  let coupeBanque = false;
  let coupeSuppression = true;
  let ouvrirSansReponse = true;
  let corrigerSansReponse = true;
  let preparerSeanceSansReponse = false;
  let corrigerSeanceSansReponse = false;
  let sauvegarderSansReponse = false;
  let dernierLot;
  let appelSuspendu;
  const envoyees = [];
  const historiques = [];
  const adresse = "https://script.google.com/macros/s/TEST/exec";

  function navigateur() {
    const elements = new Map();
    let champEcrit;
    class Element {
      children = [];
      dataset = {};
      files = [];
      h = "";
      hidden = false;
      disabled = false;
      style = {};
      listeners = {};
      v = "";
      set value(value) { this.v = value; if (!value) this.files = []; }
      get value() { return this.v; }
      setAttribute() {}
      querySelectorAll(type) { return type === "button" ? this.children : []; }
      focus() {}
      set textContent(texte) { this.h = texte; this.children = []; }
      get textContent() { return this.h; }
      appendChild(element) { element.parent = this; this.children.push(element); }
      remove() { this.parent.children = this.parent.children.filter(element => element !== this); }
      replaceChildren() { this.children = []; }
      addEventListener(evenement, fonction) { this.listeners[evenement] = fonction; }
    }
    for (const [, id] of html.replace(/<script>[\s\S]*?<\/script>/g, "").matchAll(/\bid="([^"]+)"/g)) {
      assert(!elements.has(id));
      elements.set(id, new Element());
    }
    const lire = id => id === "reponseEcriteQuiz" ? champEcrit : elements.get(id);
    const evenements = new EventTarget();
    const timers = new Map();
    const navigator = { onLine: true };
    const traiterRequete = async (data, signal) => {
      dernierLot = data.lotId || dernierLot;
      historiques.push(data);
      if (data.action === "ajouterPhoto") envoyees.push(data.indexPhoto);
      const resultat = appeler(data.action, data);
      if (data.action === "ajouterPhoto" && coupeEnvoi ||
          data.action === "analyserCours" && coupeGeneration ||
          data.action === "validerCours" && coupeValidation ||
          data.action === "genererBanqueLot" && coupeBanque ||
          data.action === "supprimerCours" && coupeSuppression ||
          data.action === "chargerQuiz" && ouvrirSansReponse ||
          data.action === "verifierReponse" && corrigerSansReponse ||
          data.action === "preparerSeance" && preparerSeanceSansReponse ||
          data.action === "corrigerReponseSeance" && corrigerSeanceSansReponse ||
          data.action === "enregistrerTentative" && sauvegarderSansReponse) {
        return new Promise(resolve => {
          appelSuspendu = { action: data.action, signal, terminer: () => resolve(resultat) };
        });
      }
      return resultat;
    };
    const contexte = vm.createContext({
      console, crypto, AbortController, navigator,
      location: { pathname: "/test", search: preprodPath ? "?analyse=1" : "" },
      addEventListener: evenements.addEventListener.bind(evenements),
      removeEventListener: evenements.removeEventListener.bind(evenements),
      setTimeout: (callback, delai) => {
        const id = Symbol();
        timers.set(id, { callback, delai });
        return id;
      },
      clearTimeout: id => timers.delete(id),
      document: {
        body: new Element(),
        getElementById: lire,
        querySelector: () => ({ content: adresse }),
        createElement: type => {
          const element = new Element();
          if (type === "input" || type === "textarea") champEcrit = element;
          return element;
        }
      },
      localStorage: {
        get length() { return stockage.size; },
        key: i => [...stockage.keys()][i] ?? null,
        getItem: cle => stockage.get(cle) ?? null,
        setItem: (cle, valeur) => stockage.set(cle, valeur),
        removeItem: cle => stockage.delete(cle)
      },
      fetch: async (url, options) => {
        assert.equal(url, adresse);
        const resultat = await traiterRequete(JSON.parse(options.body), options.signal);
        return { ok: true, json: async () => resultat };
      },
      google: {
        script: {
          get run() {
            let succes, echec;
            return {
              withSuccessHandler(callback) { succes = callback; return this; },
              withFailureHandler(callback) { echec = callback; return this; },
              appelerTest(action, parametres) {
                traiterRequete({ ...parametres, action }).then(succes, echec);
              }
            };
          }
        }
      }
    });
    contexte.window = contexte;
    for (const [, script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(script, contexte);
    // Le redimensionnement Canvas est vérifié lors de l’essai navigateur du kit.
    vm.runInContext(`
      preparerImage = fichier => fichier;
      convertirPhotoBase64 = async fichier => convertirTest(await fichier.arrayBuffer());
    `, contexte);
    contexte.convertirTest = buffer => Buffer.from(buffer).toString("base64");
    return { lire, evenements, timers, navigator, contexte };
  }
  const sessionTest = appeler("connexion", { codeAcces: "code fictif" });
  stockage.set(kit ? "revisFacileTestConnexion:/test" : "revisFacileSession:" + adresse, JSON.stringify({
    jeton: sessionTest.jeton, expireA: sessionTest.expireA
  }));

  async function attendreAppel(action) {
    for (let tentative = 0; tentative < 300; tentative++) {
      if (appelSuspendu?.action === action) return appelSuspendu;
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    assert.fail("Appel jamais suspendu : " + action);
  }

  let page = navigateur();
  await new Promise(setImmediate);
  await page.contexte.actualiserCollection();
  assert.equal(page.lire("compteurGouttes").textContent,"💧 "+collection().collection.gouttes);
  page.contexte.ouvrirCollection();
  await new Promise(setImmediate);
  assert(!page.lire("collectionRevision").hidden && page.lire("accueilRevision").hidden);
  assert.equal(page.lire("mesCollections").children.length,3);
  assert(page.lire("mesCollections").children[0].children[1].children.some(c=>c.children.some(e=>e.textContent.includes("🔒"))));
  await page.contexte.selectionnerCollection("compagnon-renard");
  assert.match(page.lire("personnalisationAccueil").textContent,/Renard des lueurs/);
  await page.contexte.selectionnerCollection("compagnon-chouette");
  assert.match(page.lire("personnalisationAccueil").textContent,/Chouette lunaire/);
  assert(page.lire("compagnonAccueil").children[0].src.endsWith("compagnon-chouette-scene.webp"));
  assert.equal(page.lire("compagnonAccueil").textContent,"");
  await page.contexte.selectionnerCollection("lieu-clairiere");
  assert.equal(page.contexte.document.body.dataset.lieuMagique,"lieu-clairiere");
  await page.contexte.selectionnerCollection("lieu-bibliotheque");
  assert.equal(page.contexte.document.body.dataset.lieuMagique,"lieu-bibliotheque");
  await page.contexte.selectionnerCollection("objet-grimoire");
  assert.match(page.lire("personnalisationAccueil").textContent,/Grimoire/);
  await page.contexte.selectionnerCollection("objet-potion");
  assert.match(page.lire("personnalisationAccueil").textContent,/Potion/);
  assert(page.lire("objetAccueil").children[0].src.endsWith("objet-potion-scene.webp"));
  assert.equal(page.lire("objetAccueil").textContent,"");
  assert(page.lire("imageLieuAccueil").src.endsWith("lieu-bibliotheque.webp"));
  page.contexte.retourAccueilRevision();
  assert(page.lire("collectionRevision").hidden && !page.lire("accueilRevision").hidden);
  assert(!page.lire("navigationPrincipale").hidden);
  page.contexte.ouvrirCollection();
  await new Promise(setImmediate);
  page.contexte.choisirCategorieCollection("lieu");
  assert(page.lire("mesCollections").children[0].hidden);
  assert(!page.lire("mesCollections").children[2].hidden);
  assert(page.lire("mesCollections").children[2].children[1].children.every(c=>c.children[0].children[0].src.endsWith(".webp")));
  page.contexte.ouvrirAjoutCours();
  assert(!page.lire("ecranAjout").hidden && page.lire("accueilRevision").hidden && page.lire("collectionRevision").hidden);
  page.contexte.retourAccueilRevision();
  assert(page.lire("ecranAjout").hidden && !page.lire("accueilRevision").hidden);
  if (kit || preprodPath) {
    if (preprodPath) assert.equal(page.lire("diagnosticAnalyse").hidden, false);
    await page.lire("listerCoursAnalyse").listeners.click();
    assert(page.lire("listeCoursAnalyse").children.length > 0);
    const ligne = page.lire("listeCoursAnalyse").children[0];
    const compteur = requetes.length;
    await ligne.children[2].onclick();
    assert.match(page.lire("messageAnalyse").textContent, /Analyse enregistrée/);
    assert.equal(requetes.length, compteur, "Un cours à jour n’est pas réanalysé");
    await ligne.children[3].onclick();
    assert.match(page.lire("messageAnalyse").textContent, /Banque enregistrée/);
    assert.match(ligne.children[4].textContent, /4 question/);
    assert.equal(requetes.length, compteur, "Le bouton vérifie une banque complète sans IA");
    const autreLigne=page.lire("listeCoursAnalyse").children.find(l=>l.children[0].textContent==="Fractions");
    assert(autreLigne);
    await autreLigne.children[3].onclick();
    assert.match(page.lire("messageAnalyse").textContent, /Banque enregistrée/);
    assert.match(autreLigne.children[4].textContent, /2 question/);
  }
  page.contexte.ouvrirAjoutCours();
  assert(!page.lire("ecranAjout").hidden);
  page.lire("photosCours").files = fichiers;
  page.lire("photosCours").listeners.change();
  assert.match(page.lire("nombrePhotos").textContent, /^2 photos/);
  const clicEnvoi = page.lire("genererQuestionnaire").listeners.click();
  const envoi = await attendreAppel("ajouterPhoto");
  assert(page.lire("genererQuestionnaire").disabled);
  const lotOriginal = dernierLot;

  page.navigator.onLine = false;
  page.evenements.dispatchEvent(new Event("offline"));
  await clicEnvoi;
  assert.match(page.lire("progressionLot").textContent, /Connexion Internet interrompue/);
  assert.deepEqual(page.lire("photosCours").files, fichiers);
  assert.equal(page.lire("genererQuestionnaire").textContent, "Réessayer");
  assert.equal(page.lire("genererQuestionnaire").disabled, false);
  if (!kit) assert(envoi.signal.aborted);

  const nombreAppelsHorsLigne = historiques.length;
  await page.lire("genererQuestionnaire").listeners.click();
  assert.equal(historiques.length, nombreAppelsHorsLigne);
  assert.deepEqual(envoyees, [0]);
  envoi.terminer();

  coupeEnvoi = false;
  page.navigator.onLine = true;
  const clicGeneration = page.lire("genererQuestionnaire").listeners.click();
  const attente = await attendreAppel("analyserCours");
  assert.deepEqual(envoyees, [0, 1], "La photo déjà reçue est ignorée à la reprise.");
  const minuterie = [...page.timers.values()].find(timer => timer.delai === 120000);
  assert(minuterie);
  minuterie.callback();
  await clicGeneration;
  if (!kit) assert(attente.signal.aborted);
  assert.match(page.lire("progressionLot").textContent, /La réponse tarde/);
  assert.deepEqual(page.lire("photosCours").files, fichiers);
  assert.equal(page.lire("genererQuestionnaire").disabled, false);
  const requetesApresCreation = requetes.length;

  coupeGeneration = false;
  page = navigateur();
  await page.lire("genererQuestionnaire").listeners.click();
  assert.equal(dernierLot, lotOriginal);
  assert.equal(requetes.length, requetesApresCreation);
  attente.terminer();
  await new Promise(setImmediate);
  assert.equal(page.lire("formTitreLot").hidden, false);
  assert.equal(page.lire("titreLot").value, "Fractions");
  assert(!lister().some(quiz => quiz.id === lotOriginal));

  page.lire("titreLot").value = "Révision des fractions";
  page.lire("titreLot").listeners.input();
  const soumettre = id => page.lire(id).listeners.submit({ preventDefault() {} });
  const clicValidation = soumettre("formTitreLot");
  const validation = await attendreAppel("validerCours");
  page.navigator.onLine = false;
  page.evenements.dispatchEvent(new Event("offline"));
  await clicValidation;
  assert.match(page.lire("progressionLot").textContent, /Connexion Internet interrompue/);
  assert.equal(page.lire("titreLot").value, "Révision des fractions");

  coupeValidation = false;
  page = navigateur();
  assert.equal(page.lire("titreLot").value, "Révision des fractions");
  // L'archive a déjà été écrite, puis le premier lot de banque est créé
  // mais sa réponse est perdue. Au retour, le cours est directement reprenable.
  coupeBanque=true;
  pannes.banque=r=>({questions:[r.questions[0]]});
  const clicRevalidation=soumettre("formTitreLot");
  const banqueSuspendue=await attendreAppel("genererBanqueLot");
  const nouveauCours=listerCours().find(c=>c.titre==="Révision des fractions");
  assert(nouveauCours && !nouveauCours.banquePrete);
  assert.equal(etatBanque(nouveauCours.id).banque.nombreQuestions,1);
  assert.equal(lister().filter(q=>q.id===lotOriginal).length,0,"Pas d'ancien quiz créé");
  page.navigator.onLine=false;
  page.evenements.dispatchEvent(new Event("offline"));
  await clicRevalidation;
  assert.match(page.lire("messagePreparationCours").textContent,/Connexion Internet interrompue/);
  assert.equal(stockage.size,1,"Le lot photo est archivé et le cours est récupérable depuis Drive");
  const lignePartielle=page.lire("listeCoursRevision").children.find(l=>l.dataset.coursId===nouveauCours.id);
  assert(lignePartielle && !lignePartielle.children[0].disabled);
  validation.terminer();banqueSuspendue.terminer();
  coupeBanque=false;pannes.banque=null;
  page=navigateur();
  await page.contexte.afficherCoursRevision();
  const ligneReprise=page.lire("listeCoursRevision").children.find(l=>l.dataset.coursId===nouveauCours.id);
  assert(ligneReprise && !ligneReprise.children[0].disabled);
  await ligneReprise.children[0].onclick();
  assert.match(page.lire("messagePreparationCours").textContent,/prêt à réviser/);
  assert.equal(etatBanque(nouveauCours.id).banque.nombreQuestions,4);
  assert(listerCours().find(c=>c.id===nouveauCours.id).banquePrete);
  assert(!historiques.some(a=>a.action==="genererQuiz" || a.action==="validerTitre"));
  assert.equal(requetes.slice(requetesApresCreation).filter(r=>r.contents[0].parts.length>1).length,0,"Aucune réanalyse de photo");
  const ligne=page.lire("listeCoursRevision").children.find(l=>l.dataset.coursId===nouveauCours.id);
  assert(ligne.children[3].hidden && ligne.children[3].textContent==="","Pas de compteur superflu sous un cours prêt");
  assert(ligne.children[1].hidden && ligne.children[2].hidden);
  ligne.children[4].onclick();
  assert(!ligne.children[1].hidden && !ligne.children[2].hidden);
  ligne.children[4].onclick();
  assert(ligne.children[1].hidden);
  ligne.children[4].onclick();
  ligne.children[1].onclick();
  assert.equal(page.lire("nouveauTitre").value, "Révision des fractions");
  page.lire("nouveauTitre").value = "Fractions, révision finale";
  await soumettre("formRenommer");
  assert.match(page.lire("messageRenommage").textContent, /Cours renommé/);
  assert(listerCours().some(c=>c.id===nouveauCours.id && c.titre==="Fractions, révision finale"));
  const ligneRenommee=page.lire("listeCoursRevision").children.find(l=>l.dataset.coursId===nouveauCours.id);
  ligneRenommee.children[4].onclick();
  ligneRenommee.children[2].onclick();
  assert.match(page.lire("confirmationSuppression").textContent, /Fractions, révision finale/);
  assert.match(page.lire("detailSuppression").textContent,/résultats/);
  const appelsAvantAnnulation = historiques.length;
  page.lire("annulerSuppression").listeners.click();
  assert.equal(historiques.length, appelsAvantAnnulation);
  assert(page.lire("formSuppression").hidden);

  ligneRenommee.children[2].onclick();
  const clicSuppression = soumettre("formSuppression");
  const suppression = await attendreAppel("supprimerCours");
  page.navigator.onLine = false;
  page.evenements.dispatchEvent(new Event("offline"));
  await clicSuppression;
  assert(!page.lire("formSuppression").hidden);
  assert.match(page.lire("messageSuppression").textContent, /Connexion Internet interrompue/);
  assert(page.lire("listeCoursRevision").children.some(element => element.dataset.coursId === nouveauCours.id));
  coupeSuppression = false;
  page.navigator.onLine = true;
  await soumettre("formSuppression");
  suppression.terminer();
  assert(page.lire("formSuppression").hidden);
  assert(!page.lire("listeCoursRevision").children.some(element => element.dataset.coursId === nouveauCours.id));
  assert(!listerCours().some(c=>c.id===nouveauCours.id));
  assert.equal(quiz.fichiers.filter(f => f.getName() === "Quiz_" + lotOriginal + ".json").length, 0);
  assert(page.lire("listeQuiz").children.every(l=>!lister().find(q=>q.id===l.dataset.quizId)?.coursId),
    "Pas de doublon d'un cours dans la rubrique des anciens questionnaires");
  // Essai sans coupure : une confirmation de titre suffit à lancer la banque.
  page.lire("photosCours").files=[fichiers[0]];
  page.lire("photosCours").listeners.change();
  await page.lire("genererQuestionnaire").listeners.click();
  page.lire("titreLot").value="Cours prêt automatiquement";
  await soumettre("formTitreLot");
  assert.match(page.lire("messagePreparationCours").textContent,/prêt à réviser/);
  const automatique=listerCours().find(c=>c.titre==="Cours prêt automatiquement");
  assert(automatique?.banquePrete && automatique.nombreQuestionsBanque===2);
  assert(page.lire("listeCoursRevision").children.some(l=>l.dataset.coursId===automatique.id));
  assert(appeler("supprimerCours",{jeton,id:automatique.id,titre:automatique.titre}).succes);
  await page.contexte.actualiserAccueil();
  console.log("OK — accueil unifié, archivage sans ancien quiz, banque reprise après fermeture, gestion du cours et préparation automatique");
  const ligneHistorique = page.lire("listeQuiz").children.find(element => element.dataset.quizId === idAncienNom);
  const ouvrir = () => ligneHistorique.children[0].onclick();
  const corriger = () => page.contexte.actionQuiz();
  const ouverture = ouvrir();
  const ouvertureEnAttente = await attendreAppel("chargerQuiz");
  const expirerRequete = () => {
    const timer = [...page.timers.values()].find(item => item.delai === 30000);
    assert(timer, "Une requête de révision doit avoir un délai");
    timer.callback();
  };
  expirerRequete();
  await ouverture;
  assert.match(page.lire("messageQuiz").textContent, /appuie de nouveau sur le questionnaire/);
  if (!kit) assert(ouvertureEnAttente.signal.aborted);
  ouvrirSansReponse = false;
  await ouvrir();
  ouvertureEnAttente.terminer();
  assert.equal(page.lire("titreQuiz").textContent, titreLegacy);

  page.lire("reponseEcriteQuiz").value = "la moitié";
  const correction = corriger();
  const correctionEnAttente = await attendreAppel("verifierReponse");
  assert(page.lire("boutonQuiz").disabled);
  expirerRequete();
  await correction;
  assert.equal(page.lire("boutonQuiz").disabled, false);
  assert.equal(page.lire("reponseEcriteQuiz").value, "la moitié");
  assert.match(page.lire("correctionQuiz").textContent, /Appuie|appuie/);
  assert.match(page.lire("correctionQuiz").textContent, /pas comptée comme fausse/);
  if (!kit) assert(correctionEnAttente.signal.aborted);
  corrigerSansReponse = false;
  await corriger();
  correctionEnAttente.terminer();
  await new Promise(setImmediate);
  assert.equal(page.lire("correctionQuiz").children[0].textContent, "✓ Bonne réponse !");
  await corriger();
  assert.equal(page.lire("scoreFinalQuiz").textContent, "1 / 1");
  console.log("OK — délai et reprise de la révision (" + (kit ? "kit Apps Script" : "fetch") + ")");
  // La nouvelle navigation ne nécessite ni nouveau compte ni nouvel envoi de photos.
  page.contexte.retourDepuisQuiz();
  assert.equal(page.lire("accueilRevision").hidden,false);
  await page.contexte.afficherCoursRevision();
  const ligneCours = page.lire("listeCoursRevision").children.find(l=>l.dataset.coursId===cours.id);
  assert(ligneCours && !ligneCours.children[0].disabled);
  ligneCours.children[0].onclick();
  assert(page.lire("navigationPrincipale").hidden);
  await new Promise(setImmediate); // laisser finir le chargement de la progression
  assert.equal(page.lire("accueilRevision").hidden,true);
  assert.equal(page.lire("choixModeRevision").hidden,false);
  preparerSeanceSansReponse = true;
  appelSuspendu = null;
  const lancement = page.contexte.lancerSeance("entrainement");
  const lancementAttente = await attendreAppel("preparerSeance");
  expirerRequete();
  await lancement;
  assert.match(page.lire("messageModeRevision").textContent,/trop de temps/);
  assert.equal(page.lire("modeEntrainement").disabled,false);
  preparerSeanceSansReponse = false;
  await page.contexte.lancerSeance("entrainement");
  lancementAttente.terminer();
  const enCours = page.contexte.quizEnCours;
  assert.equal(enCours.mode,"entrainement");
  assert.equal(enCours.questions.length,2);
  assert.equal(page.lire("modeQuiz").textContent,"Entraînement");
  assert(page.lire("personnalisationQuiz").hidden);
  assert.equal(page.lire("zoneQuiz").hidden,false);
  assert.equal(page.lire("choixModeRevision").hidden,true);
  assert.match(page.lire("progressionQuiz").textContent,/Question 1 sur 2/);

  // Erreur guidée, puis réponse partielle : les deux variantes distinctes
  // sont proposées à la fin, sans changer le dénominateur du score initial.
  const mauvaise = enCours.questions[0].choix.findIndex((_,i)=>!enCours.questions[0].correctes.includes(i));
  page.lire("reponsesQuiz").children[mauvaise].onclick();
  await corriger();
  assert.equal(enCours.questions.length,3);
  assert.match(page.lire("correctionQuiz").children.at(-1).textContent,/question à la fin/);
  await corriger();
  assert.match(page.lire("progressionQuiz").textContent,/Question 2 sur 2/);
  page.lire("reponseEcriteQuiz").value = "une formulation partielle";
  pannes.correctionStructuree = correctionPartielleFictive("une formulation partielle");
  corrigerSeanceSansReponse = true;
  appelSuspendu = null;
  const attenteCorrection = corriger();
  const attenteSeance = await attendreAppel("corrigerReponseSeance");
  expirerRequete();
  await attenteCorrection;
  assert.match(page.lire("correctionQuiz").textContent,/pas comptée comme fausse/);
  assert.equal(page.lire("reponseEcriteQuiz").value,"une formulation partielle");
  assert.equal(page.lire("reponseEcriteQuiz").disabled,false);
  corrigerSeanceSansReponse = false;
  await corriger();
  attenteSeance.terminer();
  pannes.correctionStructuree = null;
  assert.equal(page.lire("correctionQuiz").children[0].textContent,"🟠 Réponse partiellement correcte !");
  assert.match(page.lire("correctionQuiz").children[1].textContent,/Ce qui est juste : Connaissance comprise/);
  assert.match(page.lire("correctionQuiz").children[2].textContent,/À compléter : Précision à apporter/);
  assert.equal(enCours.questions.length,4);
  await corriger();
  assert.match(page.lire("progressionQuiz").textContent,/Reprise 1 sur 2/);
  const nombreAvantSauvegarde=progression().progression.nombreTentatives;
  sauvegarderSansReponse=true;
  appelSuspendu=null;
  for (let i=2;i<4;i++) {
    const q=enCours.questions[i];
    if(estGuidee(q)) page.lire("reponsesQuiz").children[q.correctes[0]].onclick();
    else page.lire("reponseEcriteQuiz").value=q.reponsesAcceptees[0];
    await corriger(); await corriger();
  }
  assert.equal(page.lire("scoreFinalQuiz").textContent,"0 / 2");
  assert(page.lire("detailResultatQuiz").children.some(p=>/reprise réussies : 2 \/ 2/.test(p.textContent)));
  const sauvegardeSuspendue=await attendreAppel("enregistrerTentative");
  assert([...stockage.keys()].some(k=>k.endsWith(":tentative:"+enCours.id)));
  assert.equal(progression().progression.nombreTentatives,nombreAvantSauvegarde+1);
  expirerRequete();
  await new Promise(setImmediate);
  assert.match(page.lire("messageSauvegardeQuiz").textContent,/temps|interrompu/i);
  assert.equal(page.lire("reessayerSauvegardeQuiz").hidden,false);
  // Fermeture et nouvelle instance du navigateur : même file locale,
  // la première sauvegarde avait réussi mais son accusé était perdu.
  sauvegarderSansReponse=false;
  page=navigateur();
  await new Promise(setImmediate);
  assert.equal(stockage.size,1);
  assert.equal(progression().progression.nombreTentatives,nombreAvantSauvegarde+1);
  sauvegardeSuspendue.terminer();
  await page.contexte.afficherCoursRevision();
  page.lire("listeCoursRevision").children.find(l=>l.dataset.coursId===cours.id).children[0].onclick();
  await new Promise(setImmediate);
  assert.equal(page.lire("choixModeRevision").hidden,false);
  assert(page.lire("listeHistoriqueCours").children.some(p=>/0\/2.*reprises 2\/2/.test(p.textContent)));
  await page.contexte.lancerSeance("entrainement");
  const adapte=page.contexte.quizEnCours;
  assert.equal(adapte.personnalisation.consolider,2);
  assert(adapte.questions.every(q=>!estGuidee(q)));
  assert(!page.lire("personnalisationQuiz").hidden);
  assert.match(page.lire("personnalisationQuiz").textContent,/2 à consolider/);
  for(const q of adapte.questions) {
    page.lire("reponseEcriteQuiz").value=q.reponsesAcceptees[0];
    await corriger();await corriger();
  }
  await new Promise(setImmediate);
  assert.equal(progression().progression.synthese.autonomie,2);
  assert.equal(page.lire("messageSauvegardeQuiz").textContent,"✓ Résultat enregistré.");
  assert(page.lire("messageGainQuiz").textContent.length>0);
  assert.equal(page.lire("compteurGouttes").textContent,"💧 "+collection().collection.gouttes);
  page.contexte.retourDepuisQuiz();
  await page.contexte.lancerSeance("evaluation");
  assert(page.lire("personnalisationQuiz").hidden);
  assert.equal(page.contexte.quizEnCours.mode,"evaluation");
  page.contexte.retourDepuisQuiz();
  await page.contexte.lancerSeance("decouverte");
  assert(page.contexte.quizEnCours.questions.every(estGuidee));
  page.contexte.retourDepuisQuiz();
  // Quitter pendant une requête : une réponse tardive n'ouvre pas le quiz.
  await new Promise(setImmediate);
  preparerSeanceSansReponse=true;appelSuspendu=null;
  const lancementQuitte=page.contexte.lancerSeance("decouverte");
  const tardive=await attendreAppel("preparerSeance");
  page.contexte.retourAccueilRevision();
  tardive.terminer();await lancementQuitte;
  assert.equal(page.contexte.quizEnCours,null);
  assert.equal(page.lire("accueilRevision").hidden,false);
  assert.equal(page.lire("zoneQuiz").hidden,true);
  console.log("OK — navigation des trois modes, délai, deux reprises, score non gonflé, sauvegarde reprise après rechargement");

  assert.equal(stockage.size, 1, "Seule la session reste après un succès");
  console.log("OK — coupure, validation, renommage et suppression (" + (kit ? "kit Apps Script" : "fetch") + ")");

}

testerInterface(false, process.env.TEST_PREPRODUCTION_HTML || null).then(() => testerInterface(true)).catch(erreur => {
  console.error(erreur);
  process.exitCode = 1;
});
