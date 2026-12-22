import '@fontsource/fredoka/latin-400.css';
import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-600.css';
import { render } from 'preact';
import { App } from './app';
import { beginner } from './content/beginner';
import { load, save } from './flow/storage';
import './styles.css';

const GUIDES = [beginner];

render(<App guides={GUIDES} initialState={load(GUIDES)} onState={save} />, document.getElementById('app')!);
