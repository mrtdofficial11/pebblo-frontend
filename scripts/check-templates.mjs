import assert from "node:assert/strict";
import { createServer } from "vite";
import { Script } from "node:vm";

// Isolated in-memory storage: verification never touches the user's projects.
const memory = new Map();
globalThis.localStorage = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, value),
  removeItem: (key) => memory.delete(key),
};
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
try {
  const { templateIds, templateDocument } = await server.ssrLoadModule("/src/content/template-documents.ts");
  const { mockTemplates } = await server.ssrLoadModule("/src/mocks/data.ts");
  const { projectService } = await server.ssrLoadModule("/src/services/project.service.ts");
  const { builderService } = await server.ssrLoadModule("/src/services/builder.service.ts");
  assert.equal(templateIds.length, 12);
  assert.deepEqual(new Set(templateIds), new Set(mockTemplates.map((t) => t.id)));
  const bodies = new Set();
  for (const template of mockTemplates) {
    const html = templateDocument(template.id);
    assert.ok(html.includes(`content="${template.id}"`), `${template.id}: identity missing`);
    assert.ok(html.includes('id="collection"'), `${template.id}: main navigation target missing`);
    assert.ok(html.includes("<!-- sections:end -->"), `${template.id}: builder edit marker missing`);
    assert.ok(!/https?:\/\//.test(html.replaceAll("http://www.w3.org/2000/svg", "")), `${template.id}: unexpected external dependency`);
    for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Script(match[1]);
    bodies.add(html.match(/<body>([\s\S]*)<\/body>/)[1]);
    const project = await projectService.create({ name: template.name, templateId: template.id, prompt: template.prompt });
    const state = await builderService.getState(project.id, project.name);
    assert.equal(project.templateId, template.id);
    assert.equal(state.html, templateDocument(template.id, template.name), `${template.id}: incorrect builder document`);
    assert.equal(state.files.find((f) => f.path === "index.html")?.content, state.html);
    const edited = structuredClone(state);
    edited.html = state.html.replace("Made with care.", "Customized with care.");
    await builderService.saveState(project.id, edited);
    assert.equal((await builderService.getState(project.id, project.name)).html, edited.html, "Saved work must survive reloads");
  }
  assert.equal(bodies.size, 12, "Every starter must have distinct content");
  assert.ok(templateDocument("t_shop", '<script>alert("test")</script>').includes("&lt;script&gt;"));
  await assert.rejects(() => projectService.create({ templateId: "missing" }), /Unknown template/);
  console.log("PASS: 12 distinct templates; matching project creation; editable source; persisted edits; script syntax; escaped titles; invalid template rejection.");
} finally {
  await server.close();
}
