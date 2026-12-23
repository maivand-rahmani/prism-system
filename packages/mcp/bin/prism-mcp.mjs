#!/usr/bin/env node
/** The published `prism-mcp` executable: an MCP server on stdin and stdout. */

import { runServer } from "../src/run.mjs";

runServer(process.argv.slice(2));
