import '@fontsource/fredoka/latin-400.css';
import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-600.css';
import { render } from 'preact';
import { App } from './app';
import { beginner } from './content/beginner';
import { expert } from './content/expert';
import { intermediate } from './content/intermediate';
import { load, save } from './flow/storage';
import './styles.css';

const GUIDES = [beginner, intermediate, expert];

render(<App guides={GUIDES} initialState={load(GUIDES)} onState={save} />, document.getElementById('app')!);
