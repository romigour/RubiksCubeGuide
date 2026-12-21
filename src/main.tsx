import '@fontsource/fredoka/latin-400.css';
import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-600.css';
import { render } from 'preact';
import { App } from './app';
import { beginner } from './content/beginner';
import './styles.css';

render(<App guide={beginner} />, document.getElementById('app')!);
