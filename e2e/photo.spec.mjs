import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto(new URL("../index.html", import.meta.url).href);
});

test("document, paper, framing and custom controls have distinct accessible names", async ({ page }) => {
  await page.selectOption("#docSelect", "custom");
  await page.selectOption("#layoutSelect", "custom");
  const names = {
    docSelect: /Besoin documentaire/i, layoutSelect: /Disposition/i, paperSelect: /Format papier/i,
    marginRange: /Marge papier/i, gapRange: /Espacement entre photos/i, zoomRange: /Zoom/i,
    oxRange: /Position horizontale/i, oyRange: /Position verticale/i,
    photoCustomW: /^Largeur \(mm\)$/i, photoCustomH: /^Hauteur \(mm\)$/i,
    customCols: /^Colonnes$/i, customRows: /^Lignes$/i,
  };
  for (const [id, name] of Object.entries(names)) {
    await expect(page.locator("#" + id)).toHaveAccessibleName(name);
  }
});

test("background removal pins module integrity, both WASM variants and the model revision", async ({ page }) => {
  const map = await page.evaluate(() => JSON.parse(document.querySelector('script[type="importmap"]')?.textContent ?? "null"));
  const cdn = "https://cdn.jsdelivr.net/npm/";
  const transformers = cdn + "@huggingface/transformers@4.2.0/dist/transformers.min.js";
  const ort = cdn + "onnxruntime-web@1.26.0-dev.20260416-b7804b056c/dist/ort-wasm-simd-threaded";
  expect(map?.imports?.["@huggingface/transformers"]).toBe(transformers);
  for (const url of [transformers, ort + ".mjs", ort + ".asyncify.mjs"]) {
    expect(map.integrity[url]).toMatch(/^sha384-[A-Za-z0-9+/]{64}$/);
  }
  const variants = await page.evaluate(() => ORT_VARIANTS);
  expect(variants.map(variant => variant.base).sort()).toEqual([ort, ort + ".asyncify"]);
  for (const variant of variants) expect(variant.integrity).toMatch(/^sha384-[A-Za-z0-9+/]{64}$/);
  const loader = await page.evaluate(() => getRemover.toString());
  expect(loader).toContain('import("@huggingface/transformers")');
  expect(loader).toContain("await prepareRuntime(tfMod.env)");
  expect(loader).toContain('revision: "fa2fa546052fba4c08921230a26cc69a333fca12"');
  await expect(page.locator(".ai-note")).toContainText("Ces hébergeurs voient votre adresse IP.");
});

test("restarting a cutout shares the pending runtime download and allows retry after failure", async ({ page }) => {
  await page.selectOption("#docSelect", "custom");
  const original = await loadPhoto(page);
  const downloads = [];
  await page.route("https://cdn.jsdelivr.net/**/*.wasm", route => {
    downloads.push(route.request().url());
    return route.abort();
  });
  const url = await page.evaluate(async () => {
    // Start at the runtime download, without importing the remote module.
    const wasmPaths = { mjs: ORT_BASE + ".mjs", wasm: ORT_BASE + ".wasm" };
    tfMod = { env: { backends: { onnx: { wasm: { wasmPaths } } } } };
    const first = applyWhiteBackground();
    for (const doc of ["fr-std", "custom"]) {
      el.docSelect.value = doc;
      el.docSelect.dispatchEvent(new Event("change"));
    }
    await Promise.all([first, applyWhiteBackground()]);
    return wasmPaths.wasm;
  });
  expect(downloads).toEqual([url]);
  await expect(page.locator("#aiStatus")).toContainText("Le détourage a échoué");
  await expect(page.locator(".photo").first()).toHaveAttribute("src", original);
  await expect(page.locator("#aiBtn")).toBeEnabled();
  await page.evaluate(() => applyWhiteBackground());
  expect(downloads).toEqual([url, url]);
});

test("the keyboard opens the file picker with a visible focus ring and drop still works", async ({ page }) => {
  await page.keyboard.press("Tab");
  await expect(page.locator("#docSelect")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator("#fileInput")).toBeFocused();
  await expect(page.locator("#dropZone")).toHaveCSS("outline-style", "solid");
  for (const key of ["Enter", "Space"]) {
    const chooser = page.waitForEvent("filechooser");
    await page.keyboard.press(key);
    await (await chooser).setFiles([]);
  }
  await page.locator("#dropZone").evaluate(async zone => {
    const dataTransfer = new DataTransfer();
    const blob = await new Promise(resolve => document.createElement("canvas").toBlob(resolve));
    dataTransfer.items.add(new File([blob], "drop.png", { type: "image/png" }));
    zone.dispatchEvent(new DragEvent("drop", { dataTransfer }));
  });
  await expect(page.locator("#dropTitle")).toHaveText("drop.png");
  await expect(page.locator("#printBtn")).toBeEnabled();
});

async function loadPhoto(page) {
  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    canvas.getContext("2d").fillRect(0, 0, 1, 1);
    return canvas.toDataURL();
  });
  await page.setInputFiles("#fileInput", {
    name: "portrait.png", mimeType: "image/png", buffer: Buffer.from(png.split(",")[1], "base64"),
  });
  await expect(page.locator("#printBtn")).toBeEnabled();
  return png;
}

test("a PR card restored after initialization prints 50 x 70 mm photos", async ({ page }) => {
  await expect(page.locator("#docSelect")).toHaveValue("fr-std");
  // History restoration updates the selection before pageshow without firing change.
  await page.evaluate(() => {
    document.getElementById("docSelect").value = "ca-pr";
    window.dispatchEvent(new PageTransitionEvent("pageshow"));
  });
  const jpeg = await page.evaluate(() => document.createElement("canvas").toDataURL("image/jpeg"));
  await page.setInputFiles("#fileInput", {
    name: "portrait.jpg", mimeType: "image/jpeg", buffer: Buffer.from(jpeg.split(",")[1], "base64"),
  });
  await expect(page.locator("#printBtn")).toBeEnabled();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".photo")).toHaveCount(12);
  const cell = await page.locator(".cell").first().boundingBox();
  expect(cell.width * 25.4 / 96).toBeCloseTo(50, 1);
  expect(cell.height * 25.4 / 96).toBeCloseTo(70, 1);
});

test("twelve French photos remain printable on A5 with a margin warning", async ({ page }) => {
  await page.selectOption("#paperSelect", "A5");
  const jpeg = await page.evaluate(() => document.createElement("canvas").toDataURL("image/jpeg"));
  await page.setInputFiles("#fileInput", {
    name: "portrait.jpg", mimeType: "image/jpeg", buffer: Buffer.from(jpeg.split(",")[1], "base64"),
  });
  const warning = page.locator("#wsInfo .ws-warn");
  await expect(warning).toContainText("140 x 135 mm");
  await expect(warning).toContainText("138 x 200 mm");
  await expect(page.locator("#printBtn")).toBeEnabled();
  await page.emulateMedia({ media: "print" });
  await expect(warning).toBeHidden();
  await expect(page.locator("#sheet")).toBeVisible();
  await expect(page.locator(".photo")).toHaveCount(12);
});

test("a restored zero margin allows twelve French photos on A5", async ({ page }) => {
  await page.locator("#marginRange").press("Home");
  await page.addInitScript(() => {
    window.addEventListener("pageshow", () => {
      document.getElementById("marginRange").value = "0";
    }, { capture: true });
  });
  await page.reload();
  await page.selectOption("#paperSelect", "A5");
  const jpeg = await page.evaluate(() => document.createElement("canvas").toDataURL("image/jpeg"));
  await page.setInputFiles("#fileInput", {
    name: "portrait.jpg", mimeType: "image/jpeg", buffer: Buffer.from(jpeg.split(",")[1], "base64"),
  });
  await expect(page.locator(".photo")).toHaveCount(12);
  await expect(page.locator("#printBtn")).toBeEnabled();
  await expect(page.locator("#marginVal")).toHaveText("0 mm");
  await expect(page.locator("#sheet")).toHaveCSS("padding-left", "0px");
  await expect(page.locator("#wsInfo .ws-warn")).toHaveCount(0);
  expect(await page.locator("#pageStyle").evaluate(style => style.textContent)).toContain("size: 148mm 210mm");
});

for (const layout of ["3x2", "custom"]) {
  test(`restored ${layout} layout and spacing determine the grid size`, async ({ page }) => {
    await page.addInitScript(layout => {
      window.addEventListener("pageshow", () => {
        document.getElementById("layoutSelect").value = layout;
        document.getElementById("customCols").value = "2";
        document.getElementById("customRows").value = "4";
        document.getElementById("gapRange").value = "3";
      }, { capture: true });
    }, layout);
    await page.reload();
    await page.selectOption("#paperSelect", "10x15");
    await expect(page.locator(".cell")).toHaveCount(layout === "custom" ? 8 : 6);
    await expect(page.locator("#gapVal")).toHaveText("3 mm");
    await expect(page.locator("#wsInfo .ws-warn")).toContainText(layout === "custom" ? "73 x 189 mm" : "111 x 93 mm");
  });
}

test("restored 10 x 15 cm paper controls grid validation and printing after reload", async ({ page }) => {
  await page.selectOption("#paperSelect", "10x15");
  // Restore the selection without a change event, as Firefox can do on reload.
  await page.addInitScript(() => {
    window.addEventListener("pageshow", () => {
      document.getElementById("paperSelect").value = "10x15";
    }, { capture: true });
  });
  await page.reload();
  await expect(page.locator("#paperSelect")).toHaveValue("10x15");
  await page.selectOption("#docSelect", "ca-pr");
  const jpeg = await page.evaluate(() => document.createElement("canvas").toDataURL("image/jpeg"));
  await page.setInputFiles("#fileInput", {
    name: "portrait.jpg", mimeType: "image/jpeg", buffer: Buffer.from(jpeg.split(",")[1], "base64"),
  });
  await expect(page.locator(".photo")).toHaveCount(12);
  await expect(page.locator("#printBtn")).toBeDisabled();
  await expect(page.locator("#wsInfo")).toContainText("200 x 210 mm");
  await expect(page.locator("#wsInfo")).toContainText("90 x 140 mm");
  expect(await page.locator("#pageStyle").evaluate(style => style.textContent)).toContain("size: 100mm 150mm");
  await page.selectOption("#layoutSelect", "custom");
  await page.fill("#customCols", "1");
  await page.fill("#customRows", "2");
  await expect(page.locator("#printBtn")).toBeEnabled();
  expect(await page.locator("#pageStyle").evaluate(style => style.textContent)).toContain("size: 100mm 150mm");
});

test("a restored print button stays disabled after reload and an empty JPEG drop", async ({ page }) => {
  async function dropJpeg(empty) {
    await page.locator("#dropZone").evaluate(async (zone, empty) => {
      const jpeg = await new Promise(resolve => document.createElement("canvas").toBlob(resolve, "image/jpeg"));
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File(empty ? [] : [jpeg], empty ? "empty.jpg" : "valid.jpg", { type: "image/jpeg" }));
      zone.dispatchEvent(new DragEvent("drop", { dataTransfer }));
    }, empty);
  }
  const print = page.locator("#printBtn");
  await dropJpeg(false);
  await expect(print).toBeEnabled();
  // Reproduce Firefox's restored button state even on engines that reset it.
  await page.addInitScript(() => {
    window.addEventListener("pageshow", () => {
      document.getElementById("printBtn").disabled = false;
    }, { capture: true });
  });
  await page.reload();
  await expect(print).toBeDisabled();
  await dropJpeg(true);
  await expect(page.getByRole("alert")).toContainText("Impossible de décoder");
  await expect(print).toBeDisabled();
  await expect(page.locator(".photo")).toHaveCount(0);
  await dropJpeg(false);
  await expect(print).toBeEnabled();
});

test("an empty JPEG cannot enable printing or background removal", async ({ page }) => {
  await page.selectOption("#docSelect", "custom");
  await page.setInputFiles("#fileInput", {
    name: "empty.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(0),
  });
  await expect(page.getByRole("alert")).toContainText("Impossible de décoder");
  await expect(page.locator("#printBtn")).toBeDisabled();
  await expect(page.locator("#aiBtn")).toBeDisabled();
  await expect(page.locator(".photo")).toHaveCount(0);
});

test("a rejected PDF drop does not cancel a pending JPEG import", async ({ page }) => {
  await page.locator("#dropZone").evaluate(async zone => {
    const jpeg = await new Promise(resolve => document.createElement("canvas").toBlob(resolve, "image/jpeg"));
    // Drop both files in one task, before FileReader can finish the first read.
    for (const file of [
      new File([jpeg], "portrait.jpg", { type: "image/jpeg" }),
      new File(["%PDF-1.7"], "document.pdf", { type: "application/pdf" }),
    ]) {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      zone.dispatchEvent(new DragEvent("drop", { dataTransfer }));
    }
  });
  await expect(page.getByRole("alert")).toContainText("Veuillez choisir un fichier image");
  await expect(page.locator("#dropTitle")).toHaveText("portrait.jpg");
  await expect(page.locator(".photo")).toHaveCount(12);
  await expect(page.locator("#printBtn")).toBeEnabled();
});

test("a corrupt replacement keeps the last printable photo", async ({ page }) => {
  const original = await loadPhoto(page);
  await page.setInputFiles("#fileInput", {
    name: "corrupt.jpg", mimeType: "image/jpeg", buffer: Buffer.from([255, 216, 255]),
  });
  await expect(page.getByRole("alert")).toContainText("Impossible de décoder");
  await expect(page.locator("#dropTitle")).toHaveText("portrait.png");
  await expect(page.locator(".photo").first()).toHaveAttribute("src", original);
  await expect(page.locator("#printBtn")).toBeEnabled();
});

for (const preset of ["ca-passport", "ca-pr", "ca-citizenship", "ca-visa", "fr-std"]) {
  test(`${preset} blocks automatic white backgrounds after import`, async ({ page }) => {
    await page.selectOption("#docSelect", preset);
    await loadPhoto(page);
    await expect(page.locator("#aiBtn")).toBeDisabled();
    await expect(page.locator("#aiRule")).toHaveText(preset === "fr-std"
      ? /fond blanc interdit, fond uni clair demandé/i
      : /le Canada refuse une photo dont le fond a été modifié par logiciel/i);
    await page.selectOption("#docSelect", "custom");
    await expect(page.locator("#aiBtn")).toBeEnabled();
    await expect(page.locator("#aiRule")).toHaveText(/vérifie que l'administration accepte une photo retouchée/i);
  });
}

for (const preset of ["ca-passport", "fr-std"]) {
  test(`${preset} restores the original when leaving a retouched custom photo`, async ({ page }) => {
    await page.selectOption("#docSelect", "custom");
    const original = await loadPhoto(page);
    // Seed a completed cutout using the real compositor without downloading the model.
    await page.evaluate(() => {
      state.originalSrc = state.imgSrc;
      state.imgSrc = rgbaOverWhiteDataURL({ width: 1, height: 1, channels: 4, data: [0, 0, 0, 0] });
      buildGrid();
      el.revertBtn.style.display = "";
    });
    const photo = page.locator(".photo").first();
    await expect(photo).not.toHaveAttribute("src", original);
    await page.selectOption("#docSelect", preset);
    await expect(photo).toHaveAttribute("src", original);
    await expect(page.locator("#aiStatus")).toContainText("Photo originale restaurée");
    await expect(page.locator("#revertBtn")).toBeHidden();
    await expect(page.locator("#aiBtn")).toBeDisabled();
  });
}

for (const preset of ["ca-pr", "ca-citizenship"]) {
  test(`${preset} blocks an oversized A4 grid until all photos fit`, async ({ page }) => {
    await loadPhoto(page);
    await page.selectOption("#docSelect", preset);
    await page.selectOption("#paperSelect", "A4");
    await page.selectOption("#layoutSelect", "5x2");
    const print = page.locator("#printBtn");
    await expect(print).toBeDisabled();
    await expect(page.locator("#wsInfo")).toContainText("250 x 140 mm");
    await expect(page.locator("#wsInfo")).toContainText("200 x 287 mm");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("#sheet")).toBeHidden();
    await expect(page.locator("#wsInfo .ws-warn")).toBeVisible();
    await page.emulateMedia({ media: "screen" });
    await page.selectOption("#layoutSelect", "4x3");
    await expect(print).toBeEnabled();
    await page.locator("#gapRange").press("ArrowRight");
    await expect(print).toBeEnabled();
    await expect(page.locator("#wsInfo .ws-warn")).toContainText("203 x 212 mm");
    await page.locator("#gapRange").press("End");
    await expect(print).toBeDisabled();
    await page.locator("#gapRange").press("Home");
    await expect(print).toBeEnabled();
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".photo")).toHaveCount(12);
    const sheet = await page.locator("#sheet").boundingBox();
    const grid = await page.locator("#grid").boundingBox();
    expect(grid.x).toBeGreaterThanOrEqual(sheet.x);
    expect(grid.x + grid.width).toBeLessThanOrEqual(sheet.x + sheet.width);
    expect(grid.y).toBeGreaterThanOrEqual(sheet.y);
    expect(grid.y + grid.height).toBeLessThanOrEqual(sheet.y + sheet.height);
  });

  test(`${preset} prints 50 x 70 mm with a 31 to 36 mm face guide`, async ({ page }) => {
    await page.selectOption("#docSelect", preset);
    await expect(page.locator("#docSelect option:checked")).toContainText("50 x 70 mm");
    await expect(page.locator("#specNote")).toHaveText(/50 x 70 mm.*31 à 36 mm.*blanc/);
    await page.check("#faceToggle");
    const guide = page.locator(".face-guide").first();
    await expect(guide).toBeVisible();
    const mm = 96 / 25.4;
    expect(await guide.evaluate(el => el.getBoundingClientRect().height) / mm).toBeCloseTo(33.5, 1);
    await page.emulateMedia({ media: "print" });
    const cell = await page.locator(".cell").first().boundingBox();
    expect(cell.width / mm).toBeCloseTo(50, 1);
    expect(cell.height / mm).toBeCloseTo(70, 1);
    await expect(guide).toBeHidden();
  });
}
