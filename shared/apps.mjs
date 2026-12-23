// What visitors read: the apps and their milestones, in English and German, oldest first. How each
// version is rebuilt and photographed is in tools/capture/recipes.mjs, its date in pictures.json.
// `note` is a caveat shown with the picture; `live` is where the app runs, if anybody can open it.

const demo = { en: 'Shown with demo data: the prices are made up.', de: 'Gezeigt mit Demodaten: Die Preise sind erfunden.' };
const live = { en: 'The old version with standings from December 2026: it loads them live.', de: 'Die alte Version mit Tabellen vom Dezember 2026: Sie lädt sie live.' };
const now = { id: 'now', title: { en: 'Today', de: 'Heute' } };

export const apps = {
  planum: {
    name: 'Planum', about: { en: 'Room planner', de: 'Raumplaner' }, tint: 'var(--ewo-project-planum)',
    live: 'https://planum.ewolution.cloud',
    versions: [
      { id: '1',
        title: { en: 'One room, two rectangles', de: 'Ein Raum, zwei Rechtecke' },
        caption: { en: 'The first working version: type a size, add a door, drag a desk and a chair.', de: 'Die erste Version, die läuft: Maße eintippen, eine Tür setzen, Tisch und Stuhl ziehen.' } },
      { id: '2',
        title: { en: 'A catalogue and an inspector', de: 'Ein Katalog und ein Inspektor' },
        caption: { en: 'Furniture to pick from, room presets, wall colours, undo and a 3D mode.', de: 'Möbel zum Aussuchen, fertige Räume, Wandfarben, Rückgängig und eine 3D-Ansicht.' } },
      { id: '3',
        title: { en: 'A whole office', de: 'Ein ganzes Büro' },
        caption: { en: 'A furnished example room, search in the catalogue, floor plans, import and export.', de: 'Ein eingerichteter Beispielraum, Suche im Katalog, Grundrisse, Import und Export.' } },
      { id: '4',
        title: { en: 'It’s called Planum', de: 'Es heißt Planum' },
        caption: { en: 'A name and a logo, and a start page for single rooms and whole homes.', de: 'Ein Name und ein Logo, dazu eine Startseite für einzelne Räume und ganze Wohnungen.' } },
      { id: '5',
        title: { en: 'Snapping and sharing', de: 'Einrasten und Teilen' },
        caption: { en: 'Items snap to walls and to each other, and a room can be shared as a link.', de: 'Möbel rasten an Wänden und aneinander ein, und ein Raum lässt sich als Link teilen.' } },
      { ...now, caption: { en: 'All your plans in one place, a viewer for the phone and six colour themes.', de: 'Alle Pläne an einem Ort, eine Ansicht fürs Handy und sechs Farbthemen.' } },
    ],
  },
  landing: {
    name: 'Landing', about: { en: 'ewolution.cloud', de: 'ewolution.cloud' }, tint: 'light-dark(#4f46b8, #a49cff)',
    live: 'https://ewolution.cloud',
    versions: [
      { id: '1',
        title: { en: 'A dark title page', de: 'Eine dunkle Titelseite' },
        caption: { en: 'Four selected projects under one big word.', de: 'Vier ausgewählte Projekte unter einem großen Wort.' } },
      { id: '2',
        title: { en: 'Liquid, the same day', de: 'Flüssig, am selben Tag' },
        caption: { en: 'A purple WebGL background flows behind the title.', de: 'Ein violetter WebGL-Hintergrund fließt hinter dem Titel.' } },
      { id: '3',
        title: { en: 'Started over in light', de: 'Neu angefangen, in Hell' },
        caption: { en: 'The name instead of the domain, a search, and six projects.', de: 'Der Name statt der Domain, eine Suche und sechs Projekte.' } },
      { id: '4',
        title: { en: 'A face in dots', de: 'Ein Gesicht aus Punkten' },
        caption: { en: 'The halftone portrait, the status line, English and German.', de: 'Das Rasterporträt, die Statuszeile, Englisch und Deutsch.' } },
      { ...now, caption: { en: '31 projects, and a What’s new page fed by the release notes.', de: '31 Projekte und eine Seite mit Neuigkeiten aus den Release Notes.' } },
    ],
  },
  clinch: {
    name: 'Clinch', about: { en: 'NFL playoff picture', de: 'Das Playoff-Rennen der NFL' }, tint: 'var(--ewo-project-clinch)',
    live: 'https://clinch.ewolution.cloud',
    versions: [
      { id: '1', note: live,
        title: { en: 'It was called Pylon', de: 'Es hieß Pylon' },
        caption: { en: 'Standings and the playoff picture, on the first day.', de: 'Tabellen und das Playoff-Rennen, am ersten Tag.' } },
      { id: '2', note: live,
        title: { en: 'Clinch, four days later', de: 'Clinch, vier Tage später' },
        caption: { en: 'A new name, the week’s header, a schedule, a bracket, themes and languages.', de: 'Ein neuer Name, die Woche im Kopf, ein Spielplan, ein Turnierbaum, Farben und Sprachen.' } },
      { ...now, caption: { en: 'Team schedules, who’s in the field, and a Stats tab.', de: 'Spielpläne der Teams, wer dabei ist, und ein Tab mit Statistiken.' } },
    ],
  },
  axioma: {
    name: 'Axioma', about: { en: 'Pokémon card collection', de: 'Pokémon-Kartensammlung' }, tint: 'var(--ewo-project-axioma)',
    note: demo,
    versions: [
      { id: '1',
        title: { en: 'It was called PokéCollector', de: 'Es hieß PokéCollector' },
        caption: { en: 'One list, read straight from a CSV file, and buttons that fetch the prices.', de: 'Eine Liste, direkt aus einer CSV-Datei, und Knöpfe, die die Preise holen.' } },
      { id: '2',
        title: { en: 'Pictures and a trophy room', de: 'Bilder und ein Trophäenraum' },
        caption: { en: 'Every card with its picture, all collections in one view, a value over time and backups.', de: 'Jede Karte mit Bild, alle Sammlungen in einer Ansicht, der Wert im Verlauf und Backups.' } },
      { id: '3',
        title: { en: 'Axioma, eight days later', de: 'Axioma, acht Tage später' },
        caption: { en: 'A new name, a dashboard, sets of your own and a tool that bundles cards for a sale.', de: 'Ein neuer Name, ein Dashboard, eigene Sets und ein Werkzeug, das Karten für einen Verkauf bündelt.' } },
      { id: '4',
        title: { en: 'It fits on a phone', de: 'Es passt aufs Handy' },
        caption: { en: 'A layout for the phone, binders, lists of wanted cards, and prices you can see without scrolling.', de: 'Ein Layout fürs Handy, Binder, Listen gesuchter Karten und Preise, die man ohne Scrollen sieht.' } },
      { ...now, caption: { en: 'A new icon, views for selling cards, and photos for a sales post.', de: 'Ein neues Icon, Ansichten für den Verkauf und Fotos für eine Verkaufsanzeige.' } },
    ],
  },
};
