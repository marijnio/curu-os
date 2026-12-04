import type { Plugin } from 'vite';

export function dossierScenariosPlugin(options: {
  scenariosDir: string;
  isExternal?: boolean;
}): Plugin;
