"use strict";

(() => {
  const cle = "revisFacilePreproduction:" + new URL(".", location.href).pathname;
  const formatServeur = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/;
  let serveur = "";
  try {
    // La valeur propre à la préproduction a été vérifiée avant d'être mémorisée.
    // sessionStorage est prioritaire, puis localStorage permet la reprise après
    // fermeture complète du navigateur ou de la WebView Android.
    serveur = sessionStorage.getItem(cle) || localStorage.getItem(cle) || "";
  } catch {
    // Sans configuration vérifiée dans cet onglet, retourner à l’écran de connexion au serveur.
  }
  if (!formatServeur.test(serveur)) {
    location.replace("./?configuration");
    return;
  }
  document.querySelector('meta[name="apps-script-url"]').content = serveur;
})();
