"""Regénère l’archive statique à partir de l’interface de la branche."""

import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

dossier = Path(__file__).resolve().parent
racine = dossier.parent
interface = (racine / "index.html").read_text(encoding="utf-8")
balise_url = '<meta name="apps-script-url" content="">'
if interface.count(balise_url) != 1:
    raise SystemExit("L’URL du serveur doit rester vide dans le fichier de production.")
interface = interface.replace(
    balise_url,
    balise_url + '\n  <meta name="robots" content="noindex, nofollow">'
    + '\n  <script src="./application-config.js"></script>',
)
interface = interface.replace(
    "<h1>Révis’Facile</h1>",
    "<h1>Révis’Facile <span class=\"marque-test\">TEST</span></h1>",
)
# Le diagnostic est partagé avec le kit TEST, mais masqué dans l'application
# normale. La configuration et le transport HTTP restent propres à GitHub Pages.
kit = (racine / "kit-test/Index.html").read_text(encoding="utf-8")

def remplacer_unique(texte, ancien, nouveau):
    if texte.count(ancien) != 1:
        raise SystemExit("Ancre de préproduction manquante ou ambiguë : " + ancien[:100])
    return texte.replace(ancien, nouveau)

panneau = re.search(r'<details class="carte" id="diagnosticAnalyse">[\s\S]*?</details>', kit).group()
panneau = panneau.replace('id="diagnosticAnalyse">', 'id="diagnosticAnalyse" hidden>')
ancre = '</div>\n\n\n<section id="ecranAjout" class="carte" hidden>'
interface = remplacer_unique(interface, ancre, panneau + '\n\n' + ancre)
interface = remplacer_unique(interface, '["listeQuiz", "reponsesQuiz", "correctionQuiz"]',
    '["listeQuiz", "reponsesQuiz", "correctionQuiz", "listeCoursAnalyse"]')
ancre = '  document.getElementById("messageQuiz").textContent = "";\n  document.getElementById("messageSession")'
interface = remplacer_unique(interface, ancre, ancre.replace('\n  document.getElementById("messageSession")',
    '\n  document.getElementById("messageAnalyse").textContent = "";\n  document.getElementById("messageSession")'))
motif_messages = r"const MESSAGES_LOT = \{[\s\S]*?\n\};"
interface = remplacer_unique(interface, re.search(motif_messages, interface).group(),
    re.search(motif_messages, kit).group())
motif_generation = r"const generation = [^;]+;"
interface = remplacer_unique(interface, re.search(motif_generation, interface).group(),
    re.search(motif_generation, kit).group())
debut = kit.index("// Outil de validation présent uniquement")
fin = kit.index('document.getElementById("listerCoursAnalyse").addEventListener("click", afficherCoursAnalyseTest);', debut)
fin = kit.index("\n", fin)
diagnostic = kit[debut:fin].replace("// Outil de validation présent uniquement sur la page intégrée au serveur TEST.",
    "// Outil de validation temporaire de la préproduction, sur lien explicite.")
visibilite = 'document.getElementById("diagnosticAnalyse").hidden = !/(?:^|[?&])analyse=1(?:&|$)/.test(location.search || "");'
ancre = 'try {\n  const memorisee = JSON.parse(localStorage.getItem(CLE_SESSION));'
interface = remplacer_unique(interface, ancre, diagnostic + "\n\n" + visibilite + "\n\n" + ancre)

fichiers = {
    "index.html": (dossier / "configuration.html").read_bytes(),
    "application.html": interface.encode("utf-8"),
    "configuration.js": (dossier / "configuration.js").read_bytes(),
    "application-config.js": (dossier / "application-config.js").read_bytes(),
    ".nojekyll": b"",
}
for nom in ("manifest.json", "sw.js", "icone-192.png", "icone-512.png"):
    fichiers[nom] = (racine / nom).read_bytes()

for illustration in sorted((racine / "illustrations").glob("*.webp")):
    fichiers["illustrations/" + illustration.name] = illustration.read_bytes()

with ZipFile(dossier / "revis-facile-preproduction.zip", "w") as archive:
    for nom, contenu in fichiers.items():
        archive.writestr(ZipInfo(nom), contenu, compress_type=ZIP_DEFLATED)
