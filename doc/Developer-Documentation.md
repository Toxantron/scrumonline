# REST API
Scrumonline offers a JSON REST API for developers of apps or to extend the project. The API is specified in [swagger.yaml](swagger.yaml) using the OpenAPI format. You can generate source code from it or simply upload the file to [the online editor](http://editor.swagger.io/) to generate the full documentation.

# Ticketing plugin
The app can be extended with plugins for ticketing systems. A ticketing plugin consists of two components:

1. PHP view file in `src/views/sources/<id>.php` (with guard, fixed root/IDs, Bootstrap classes)
2. JavaScript module in `src/js/plugins/<id>.js` using `registerSource('<id>', ({ root, master }) => { ... })`

## JavaScript module

The plugin JavaScript module must be an ES module that registers a source initializer using the `registerSource` function. It should import necessary helpers from `../lib/api.js`, `../lib/dom.js`, and other modules, and use them to interact with the DOM and API.

Example structure:
```js
import { registerSource } from './registry.js';
import { postForm } from '../lib/api.js';
import { setText, setHidden } from '../lib/dom.js';
import { renderJiraMarkup, setSafeHtml } from '../lib/markdown.js';

registerSource('jira', ({ root, master }) => {
  // Initialize the plugin here
  // Use root for the panel's DOM element
  // Use master facade for communication with master page
});
```

## PHP view

The PHP view file should include the necessary HTML structure for the plugin panel, including the required Bootstrap classes and ID attributes that the JavaScript module will target.

## Configuration

To enable a plugin, add its ID to the `$plugins` array in `config.php`.