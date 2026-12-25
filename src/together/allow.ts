/* Convex warns when its functions are loaded in a browser. Here it is on purpose, see local.ts. This has to run before they load. */
(window as unknown as Record<string, unknown>).__convexAllowFunctionsInBrowser = true;
export {};
