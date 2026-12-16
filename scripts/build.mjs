const mode = process.argv[2] ?? "legacy";
switch (mode) {
  case "site": {
    const { buildSite } = await import("./site.mjs");
    await buildSite();
    break;
  }
  case "preview-b": {
    const { buildPreviewB } = await import("./preview-b.mjs");
    await buildPreviewB();
    break;
  }
  case "legacy": {
    const { buildLegacy } = await import("./legacy.mjs");
    await buildLegacy();
    break;
  }
  default:
    throw new Error(`Unknown build target: ${mode}`);
}
