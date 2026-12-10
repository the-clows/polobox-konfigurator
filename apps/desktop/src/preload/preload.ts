/** Preload: stellt der Oberfläche nur diese wenigen Funktionen bereit (kein Node.js im Renderer). */
import { contextBridge, ipcRenderer } from "electron";
import type { PoloBoxBridge } from "../shared/api";

const bruecke: PoloBoxBridge = {
  boxen: (rohrsystem) => ipcRenderer.invoke("polobox:boxen", rohrsystem),
  suche: (text) => ipcRenderer.invoke("polobox:suche", text),
  preise: () => ipcRenderer.invoke("polobox:preise"),
  info: () => ipcRenderer.invoke("polobox:info"),
  speicherLesen: (k) => ipcRenderer.invoke("polobox:lesen", k),
  speicherSchreiben: (k, v) => ipcRenderer.invoke("polobox:schreiben", k, v),
};

contextBridge.exposeInMainWorld("polobox", bruecke);
