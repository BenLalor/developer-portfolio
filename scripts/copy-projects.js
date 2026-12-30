// Copies the page of each project in projects/ into public/, so it ships with this site.
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const projects = ["energy-code-gap"];

for (const name of projects) {
  const from = path.join(root, "projects", name, "site");
  const to = path.join(root, "public", name);
  if (!fs.existsSync(path.join(from, "index.html"))) {
    console.error(`${name} is missing. Run: git submodule update --init`);
    process.exit(1);
  }
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(from, to, { recursive: true });
  console.log(`Copied ${name} to public/${name}`);
}
