export type Words = { en: string; de: string };
export type Version = { id: string; title: Words; caption: Words; note?: Words };
export type App = { name: string; about: Words; tint: string; live?: string; note?: Words; versions: Version[] };
export const apps: Record<string, App>;
