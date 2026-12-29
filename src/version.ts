/**
 * version.ts
 *
 * Grom's version, read from package.json so the strings sent to model servers, MCP servers
 * and fetched web pages can't fall behind a release. package.json ships in the VSIX, one
 * level above both src/ and out/.
 */

export const VERSION: string = require('../package.json').version;

export const USER_AGENT = `Grom/${VERSION}`;
