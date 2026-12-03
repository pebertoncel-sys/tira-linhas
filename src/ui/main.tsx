import '@fontsource-variable/archivo/wdth.css';
import './estilo.css';
import { render } from 'preact';
import { App } from './App.tsx';
import { vigiarFoco } from './foco.ts';

const raiz = document.getElementById('app');
vigiarFoco();
if (raiz) render(<App />, raiz);
