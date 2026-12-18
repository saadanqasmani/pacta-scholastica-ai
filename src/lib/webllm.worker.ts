/// <reference lib="webworker" />
/**
 * Runs Otto's on-device model off the main thread, so the page stays smooth
 * while the model loads and writes. See src/lib/deviceModel.ts.
 */
import { WebWorkerMLCEngineHandler } from '@mlc-ai/web-llm';

const handler = new WebWorkerMLCEngineHandler();
self.onmessage = (msg: MessageEvent) => handler.onmessage(msg);
