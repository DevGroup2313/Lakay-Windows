/* LAKAY | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   Build 37: What's new, inside Lakay (the parity list's item D1, at the owner's word of 24 December 2026, "Port recommended items"), as
   Clavis has it (builds 167, 169 and 188, src/ui2.js, NEWS) and Ingenium its What is new. Until now Lakay's changes were written only
   in docs/CHANGES.md, outside the app.
   The latest builds, newest first, in plain words for the store, in English, French and Kreyòl; each entry keeps its three languages
   and the sheet chooses the words as it opens, in the language of the moment (Clavis build 188). Each build is a card of its own: its
   number on a periwinkle medallion, its first sentence as the headline, and every other sentence a short point. The newest build
   stands open on a raised card; every older one shows its headline, and opens with Read more (and folds again with Fold). It opens
   from About and from the Guidebook. By Day and by Night in Lakay's own slab and periwinkle (news.css); under Calm nothing moves. */
"use strict";
(function () {
  var U = E.util, h = U.h, t = E.t, ui = E.ui;
  function NT(en, fr, ht) { return [en, fr, ht]; }
  var NEWS = [
    ["39", NT("The window opens at the size you left it. On Windows and the Mac, Lakay keeps its window's size each time you change it, and opens at that size the next time; the very first time, it opens over most of the screen. On a Mac with macOS 26, Lakay's logo shows whole in the Dock, on the Desktop and in the list of apps, with no grey square around it, once this build has opened once. Clavis 209 is carried.",
      "La fenêtre s'ouvre à la taille où vous l'avez laissée. Sous Windows et sur le Mac, Lakay garde la taille de sa fenêtre chaque fois que vous la changez, et s'ouvre à cette taille la fois suivante ; la toute première fois, elle s'ouvre sur la plus grande partie de l'écran. Sur un Mac avec macOS 26, le logo de Lakay s'affiche en entier dans le Dock, sur le Bureau et dans la liste des apps, sans carré gris autour, dès que cette version s'est ouverte une fois. Clavis 209 est inclus.",
      "Fenèt la louvri nan gwosè ou te kite l la. Sou Windows ak sou Mac la, Lakay kenbe gwosè fenèt li chak fwa ou chanje l, epi li louvri nan gwosè sa a pwochen fwa a; premye fwa a menm, li louvri sou pi fò nan ekran an. Sou yon Mac ki gen macOS 26, logo Lakay la parèt tout antye nan Dock la, sou Biwo a ak nan lis aplikasyon yo, san okenn kare gri bò kote l, depi vèsyon sa a louvri yon fwa. Clavis 209 ladan l.")],
    ["38", NT("Clavis keeps its own side keys wherever Lakay's are not beside it. On the iPhone, the iPad and the Fire tablet, Clavis opens over the whole of Lakay, so its side keys are back there; on Windows and the Mac, where Lakay's own side keys stand over Clavis's tab, only Lakay's stand at the side. The four plain papers take gem names, as Lakay's other papers do: Snow Quartz, Grey Agate, Hematite and Onyx. They were White, Light grey, Dark grey and Black. Only the names change: each paper keeps its colours by Day and by Night, and every note keeps its paper.",
      "Clavis garde ses propres touches de côté partout où celles de Lakay ne sont pas à côté d'elles. Sur l'iPhone, l'iPad et la tablette Fire, Clavis s'ouvre sur tout Lakay, et ses touches de côté y reviennent ; sous Windows et sur le Mac, où les touches de côté de Lakay se tiennent sur l'onglet de Clavis, seules celles de Lakay se tiennent sur le côté. Les quatre papiers unis prennent des noms de pierres, comme les autres papiers de Lakay : Quartz neige, Agate grise, Hématite et Onyx. Ils s'appelaient Blanc, Gris clair, Gris foncé et Noir. Seuls les noms changent : chaque papier garde ses couleurs le jour et la nuit, et chaque note garde son papier.",
      "Clavis kenbe pwòp bouton sou kote li yo tout kote bouton Lakay yo pa bò kote yo. Sou iPhone, iPad ak tablèt Fire la, Clavis louvri sou tout Lakay, kidonk bouton sou kote li yo tounen la; sou Windows ak sou Mac la, kote pwòp bouton sou kote Lakay yo kanpe sou onglè Clavis la, se bouton Lakay yo sèlman ki kanpe sou kote a. Kat papye inì yo pran non wòch, tankou lòt papye Lakay yo: Kwats nèj, Agat gri, Ematit ak Oniks. Anvan, yo te rele Blan, Gri klè, Gri fonse ak Nwa. Se non yo sèlman ki chanje: chak papye kenbe koulè li lajounen ak lannwit, epi chak nòt kenbe papye li.")],
    ["37", NT("The side menu's groups fold away. Press a group's name, such as Store, to fold its rooms away or show them again; small dots stand for the rooms folded, and going to one of them opens its group. The flag in the top bar, on the welcome door and on Before you begin shows the language in use, and opens the list of Lakay's languages. On Windows 10, the side keys show Microsoft's own drawings of their emoji, as on Windows 11. On the Mac, a site open in the Browser goes on running under Lakay's panels. Inside Lakay, Clavis no longer shows its own side keys: only Lakay's stand at the side, on Windows, the Mac, the iPhone, the iPad and the Fire tablet. What's new is in About and in the Guidebook.",
      "Les groupes du menu latéral se replient. Appuyez sur le nom d'un groupe, comme Magasin, pour replier ses pièces ou les afficher de nouveau ; de petits points représentent les pièces repliées, et aller à l'une d'elles ouvre son groupe. Le drapeau de la barre du haut, de la porte d'accueil et d'Avant de commencer montre la langue utilisée, et ouvre la liste des langues de Lakay. Sous Windows 10, les touches de côté montrent les dessins de Microsoft pour leurs emoji, comme sous Windows 11. Sur le Mac, un site ouvert dans L'Internet continue de tourner sous les panneaux de Lakay. Dans Lakay, Clavis ne montre plus ses propres touches de côté : seules celles de Lakay se tiennent sur le côté, sous Windows, sur le Mac, l'iPhone, l'iPad et la tablette Fire. Quoi de neuf se trouve dans À propos et dans le Guide.",
      "Gwoup meni sou kote a ka pliye kounye a. Peze non yon gwoup, tankou Magazen, pou pliye chanm li yo oswa montre yo ankò; ti pwen yo kanpe pou chanm ki pliye yo, epi lè ou ale nan youn ladan yo, gwoup li a louvri. Drapo ki nan ba anwo a, sou pòt akèy la ak sou Anvan ou kòmanse montre lang ou ap sèvi a, epi li louvri lis lang Lakay yo. Sou Windows 10, bouton sou kote yo montre pwòp desen Microsoft pou emoji yo, menm jan ak sou Windows 11. Sou Mac la, yon sit ki louvri nan Entenet kontinye mache anba panno Lakay yo. Andedan Lakay, Clavis pa montre pwòp bouton sou kote li yo ankò: se bouton Lakay yo sèlman ki kanpe sou kote a, sou Windows, sou Mac la, sou iPhone, iPad ak tablèt Fire la. Sa ki nouvo a nan Konsènan ak nan Gid la.")],
    ["36", NT("The sticky notes, as in Ingenium and Clavis. Four plain papers join the notes: White, Light grey, Dark grey and Black. Each note can keep its own typeface and size, with its Aa key. The line being written stays in view, and a note never grows past the foot of the window. The list of notes has filters: when, which, paper and order. A note carried by its top lifts under the hand. The right press offers Copy for the words chosen, and says Copied.",
      "Les notes, comme dans Ingenium et Clavis. Quatre papiers unis rejoignent les notes : Blanc, Gris clair, Gris foncé et Noir. Chaque note peut garder sa propre police et sa taille, avec sa touche Aa. La ligne en cours d'écriture reste visible, et une note ne dépasse jamais le bas de la fenêtre. La liste des notes a des filtres : quand, lesquelles, papier et ordre. Une note portée par le haut se soulève sous la main. Le menu du clic droit propose Copier pour les mots choisis, et dit Copié.",
      "Ti nòt yo, menm jan ak nan Ingenium ak Clavis. Kat papye inì vin jwenn ti nòt yo: Blan, Gri klè, Gri fonse ak Nwa. Chak nòt ka kenbe pwòp fòn li ak gwosè li, ak bouton Aa li. Liy w ap ekri a rete devan je ou, epi yon nòt pa janm grandi pase anba fenèt la. Lis ti nòt yo gen filt: kilè, kiyès, papye ak lòd. Yon nòt ou pote pa tèt li leve anba men ou. Meni klik dwat la ofri Kopye pou mo ou chwazi yo, epi li di Kopye.")],
    ["35", NT("On Windows and the Mac, reading a site or searching in Clavis counts as using Lakay, so Lakay no longer locks itself while you read.",
      "Sous Windows et sur le Mac, lire un site ou chercher dans Clavis compte comme une utilisation de Lakay : Lakay ne se verrouille plus pendant que vous lisez.",
      "Sou Windows ak sou Mac la, li yon sit oswa chèche nan Clavis konte kòm sèvi ak Lakay, kidonk Lakay pa fèmen tèt li ankò pandan w ap li.")],
    ["34", NT("On the iPhone, the iPad and the Fire tablet, touching a site or Clavis counts as using Lakay, so Lakay no longer locks itself while you read.",
      "Sur l'iPhone, l'iPad et la tablette Fire, toucher un site ou Clavis compte comme une utilisation de Lakay : Lakay ne se verrouille plus pendant que vous lisez.",
      "Sou iPhone, iPad ak tablèt Fire la, manyen yon sit oswa Clavis konte kòm sèvi ak Lakay, kidonk Lakay pa fèmen tèt li ankò pandan w ap li.")],
    ["33", NT("Words handed to Clavis (typed in the Browser's address, a pair of the exchange rates, or Price check) now go straight to their search, past Clavis's welcome door, on every device.",
      "Les mots confiés à Clavis (tapés dans l'adresse de L'Internet, une paire des taux de change, ou Vérifier un prix) vont désormais droit à leur recherche, sans passer par la porte d'accueil de Clavis, sur chaque appareil.",
      "Mo ou bay Clavis yo (sa ou tape nan adrès Entenet la, yon pè nan to chanj yo, oswa Tcheke yon pri) ale dirèk nan rechèch yo kounye a, san yo pa pase pa pòt akèy Clavis la, sou chak aparèy.")],
    ["32", NT("In the web app, Clavis opens in a new tab of your browser, and words go straight to their search.",
      "Dans l'application web, Clavis s'ouvre dans un nouvel onglet de votre navigateur, et les mots vont droit à leur recherche.",
      "Nan aplikasyon wèb la, Clavis louvri nan yon nouvo onglè nan navigatè ou, epi mo yo ale dirèk nan rechèch yo.")],
    ["31", NT("On the iPhone and the iPad (from iOS 17), and on Fire tablets whose web view allows it, Clavis opens over Lakay in a view of its own, as it opens in a tab of its own on Windows and the Mac.",
      "Sur l'iPhone et l'iPad (à partir d'iOS 17), et sur les tablettes Fire dont la vue web le permet, Clavis s'ouvre par-dessus Lakay dans une vue à lui, comme il s'ouvre dans un onglet à lui sous Windows et sur le Mac.",
      "Sou iPhone ak iPad (depi iOS 17), ak sou tablèt Fire ki gen yon vi wèb ki pèmèt sa, Clavis louvri sou Lakay nan pwòp vi pa l, menm jan li louvri nan pwòp onglè pa l sou Windows ak sou Mac la.")],
    ["30", NT("In Clavis's Travel, on Windows and the Mac, fare sites, airlines and trains open in private tabs of Lakay's Browser, which keep nothing once they close. Links in Clavis open in new tabs of the Browser.",
      "Dans les Voyages de Clavis, sous Windows et sur le Mac, les sites de tarifs, les compagnies aériennes et les trains s'ouvrent dans des onglets privés de L'Internet de Lakay, qui ne gardent rien une fois fermés. Les liens de Clavis s'ouvrent dans de nouveaux onglets de L'Internet.",
      "Nan Vwayaj Clavis la, sou Windows ak sou Mac la, sit pri, konpayi avyon ak tren yo louvri nan onglè prive Entenet Lakay la, ki pa kenbe anyen yon fwa yo fèmen. Lyen ki nan Clavis yo louvri nan nouvo onglè Entenet la.")],
    ["29", NT("Clavis 208 is carried: in Clavis's Travel, the key Check shows the country the fare sites see.",
      "Clavis 208 est inclus : dans les Voyages de Clavis, la touche Vérifier montre le pays que voient les sites de tarifs.",
      "Clavis 208 ladan l: nan Vwayaj Clavis la, bouton Verifye a montre peyi sit pri yo wè a.")],
    ["28", NT("Lakay's own Browser, with Clavis. It opens from its room in the side menu and from its key in the top bar, with tabs, favourites, a reading list, history and private tabs. Each person's history, favourites and reading list are their own, sealed in the books. In Team, the owner can turn the Browser off for anyone. Words typed in its address go to Clavis, the family's search engine.",
      "L'Internet de Lakay, avec Clavis. Il s'ouvre depuis sa pièce dans le menu latéral et depuis sa touche dans la barre du haut, avec des onglets, des favoris, une liste de lecture, un historique et des onglets privés. L'historique, les favoris et la liste de lecture de chaque personne sont à elle, scellés dans les livres. Dans Équipe, le propriétaire peut retirer L'Internet à n'importe qui. Les mots tapés dans son adresse vont à Clavis, le moteur de recherche de la famille.",
      "Pwòp Entenet Lakay, ak Clavis. Li louvri nan chanm li nan meni sou kote a ak nan bouton li nan ba anwo a, ak onglè, favori, yon lis lekti, istorik ak onglè prive. Istorik, favori ak lis lekti chak moun se pou yo, sele nan liv yo. Nan Ekip, pwopriyetè a ka fèmen Entenet la pou nenpòt moun. Mo ou tape nan adrès li ale bay Clavis, motè rechèch fanmi an.")],
    ["27", NT("Four papers join the sticky notes, as in Clavis: Hydrangea, Orchid, Lilac grey and Wisteria.",
      "Quatre papiers rejoignent les notes, comme dans Clavis : Hortensia, Orchidée, Gris lilas et Glycine.",
      "Kat papye vin jwenn ti nòt yo, menm jan ak nan Clavis: Ortansya, Òkide, Gri lila ak Glisin.")],
    ["26", NT("Lakay's terms, privacy notice and licence. Each device agrees to them once, in Before you begin, and they can be read again in About. Lakay Relay: the store's devices can keep in step through the owner's own computer at home, which carries their sealed changes and cannot read them.",
      "Les conditions, l'avis de confidentialité et la licence de Lakay. Chaque appareil les accepte une fois, dans Avant de commencer, et on peut les relire dans À propos. Lakay Relay : les appareils du magasin peuvent rester synchronisés grâce à l'ordinateur du propriétaire, à la maison, qui transporte leurs changements scellés et ne peut pas les lire.",
      "Kondisyon, avi sou vi prive ak lisans Lakay. Chak aparèy dakò ak yo yon sèl fwa, nan Anvan ou kòmanse, epi ou ka li yo ankò nan Konsènan. Lakay Relay: aparèy magazen an ka rete ansanm atravè pwòp òdinatè pwopriyetè a lakay li, ki pote chanjman sele yo epi ki pa ka li yo.")]
  ];
  E.news = NEWS;
  function pick(x) { var i = E.lang === "fr" ? 1 : E.lang === "ht" ? 2 : 0; return x[i] || x[0]; }
  /* a sentence ends at its stop when the next begins with a capital, a figure, a quotation mark or a bracket (Clavis build 188) */
  function sentences(s) {
    var out = [], re = /[.!?\u2026](?=\s+[A-Z\u00c0-\u00d6\u00d8-\u00de\u00ab\u201c\u2018"(0-9])/g, m, last = 0;
    while ((m = re.exec(s))) { out.push(s.slice(last, m.index + 1).trim()); last = m.index + 1; }
    var rest = s.slice(last).trim(); if (rest) out.push(rest); return out;
  }
  function fold(card, box, more, open) {
    card.setAttribute("data-open", open ? "1" : "0");
    if (open) box.removeAttribute("inert"); else box.setAttribute("inert", "");
    more.setAttribute("aria-expanded", String(open));
    more.firstChild.textContent = t(open ? "news.fold" : "news.more");
  }
  ui.whatsNew = function () {
    var list = h("div.lk-nw", { tabindex: "-1", "aria-label": t("news.aria") });
    NEWS.forEach(function (x, i) {
      var first = i === 0, ss = sentences(pick(x[1])), id = "lkNw" + x[0];
      var pts = ss.slice(1);
      var box = pts.length ? h("div.lk-nw-fold", { id: id }, h("div.lk-nw-in", null, h("ul.lk-nw-pts", null, pts.map(function (p) { return h("li", null, p); })))) : null;
      var more = box ? h("button.lk-nw-more", { type: "button", "aria-controls": id, "aria-expanded": String(first) }, [h("span", null, t(first ? "news.fold" : "news.more")), h("span.lk-nw-ar", { "aria-hidden": "true" }, "›")]) : null;
      var card = h("article.lk-nw-b" + (first ? ".lk-nw-new" : ""), { "data-n": x[0], "data-open": first ? "1" : "0", style: "--i:" + i }, [
        h("div.lk-nw-md", { "aria-hidden": "true" }, [h("small", null, t("build")), h("b", null, x[0])]),
        h("div.lk-nw-tx", null, [first ? h("p.lk-nw-tag", null, t("news.newest")) : null,
          h("h3.lk-nw-h", null, [h("span.lk-nw-vh", null, t("build") + " " + x[0] + ": "), ss[0] || ""]), box, more])]);
      if (box && !first) box.setAttribute("inert", "");
      if (more) more.addEventListener("click", function () { fold(card, box, more, card.getAttribute("data-open") !== "1"); });
      list.appendChild(card);
    });
    return ui.dialog({ title: t("news.title"), emoji: "✨", wide: true, body: [list], focus: ".lk-nw", actions: [{ label: t("close"), kind: "primary" }] });
  };
})();
