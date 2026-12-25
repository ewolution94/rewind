// Everything Rewind says itself, in English and German; the milestones' texts are in shared/apps.mjs.
import type { Locale } from './defaults.ts';

const en = {
  'nav.apps': '{app}: all apps',
  'nav.back': 'Back to {app}',
  'apps.title': '{n} apps on one ruler',
  'apps.since': '{n} versions since {date}',
  'nav.screen': 'Screen',
  'nav.desktop': 'Desktop',
  'nav.phone': 'Phone',
  'ruler.label': 'Time',
  'ruler.today': 'Today',
  'view.alt': '{app} on {date}: {title}',
  'view.open': 'Open {app}',
  'settings.title': 'Settings',
  'settings.about': 'About',
  'settings.aboutText': 'These are the real old versions, rebuilt from each app’s Git history and photographed. Drag the ruler or the picture; stop between two versions to compare them.',
  'settings.privacy': 'Privacy',
  'settings.privacyText': 'No cookies and no account. Your language and theme are kept on this device. Visits are counted without cookies.',
};
export type Key = keyof typeof en;
const de: Record<Key, string> = {
  'nav.apps': '{app}: alle Apps',
  'nav.back': 'Zurück zu {app}',
  'apps.title': '{n} Apps auf einem Lineal',
  'apps.since': '{n} Versionen seit dem {date}',
  'nav.screen': 'Bildschirm',
  'nav.desktop': 'Desktop',
  'nav.phone': 'Handy',
  'ruler.label': 'Zeit',
  'ruler.today': 'Heute',
  'view.alt': '{app} am {date}: {title}',
  'view.open': '{app} öffnen',
  'settings.title': 'Einstellungen',
  'settings.about': 'Über Rewind',
  'settings.aboutText': 'Das sind die echten alten Versionen, aus der Git-Geschichte jeder App neu gebaut und fotografiert. Zieh am Lineal oder am Bild; zwischen zwei Versionen kannst du anhalten und sie vergleichen.',
  'settings.privacy': 'Datenschutz',
  'settings.privacyText': 'Keine Cookies, kein Konto. Sprache und Farbschema bleiben auf diesem Gerät. Besuche werden ohne Cookies gezählt.',
};
export const strings = { en, de };

export const translate = (locale: Locale, key: Key, params: Record<string, string | number> = {}): string =>
  strings[locale][key].replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? ''));
