import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { Client, startTestApp, type TestContext } from "./helpers";

let ctx: TestContext;
let pub: Client;
before(async () => {
  ctx = await startTestApp(); // Cloudinary NOT configured
  pub = new Client(ctx.base);
});
after(() => ctx.stop());

const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
const PDF = Buffer.from("%PDF-1.4\n%%EOF");

function form(
  kind: string | undefined,
  file?: { data: Buffer; name: string; type: string },
): FormData {
  const f = new FormData();
  if (kind) f.set("kind", kind);
  if (file) f.set("file", new Blob([new Uint8Array(file.data)], { type: file.type }), file.name);
  return f;
}
const up = (f: FormData) => pub.request("POST", "/uploads", { form: f });

describe("POST /uploads rejections (validated before Cloudinary is touched)", () => {
  test("missing file / invalid kind -> 400", async () => {
    assert.equal((await up(form("image"))).status, 400);
    assert.equal(
      (await up(form("video", { data: PNG, name: "a.png", type: "image/png" }))).status,
      400,
    );
    assert.equal(
      (await up(form(undefined, { data: PNG, name: "a.png", type: "image/png" }))).status,
      400,
    );
  });
  test("wrong extension / mime -> 400 validation.fileType", async () => {
    const a = await up(form("image", { data: PNG, name: "a.exe", type: "image/png" }));
    assert.equal(a.status, 400);
    assert.deepEqual(a.body.error.details.file, ["validation.fileType"]);
    assert.equal(
      (await up(form("image", { data: PNG, name: "a.png", type: "text/html" }))).status,
      400,
    );
    assert.equal(
      (await up(form("image", { data: PDF, name: "a.pdf", type: "application/pdf" }))).status,
      400,
      "pdf is not an image",
    );
    assert.equal(
      (await up(form("document", { data: PNG, name: "a.png", type: "image/png" }))).status,
      400,
      "image is not a document",
    );
  });
  test("content does not match the declared type (magic bytes) -> 400 validation.fileContent", async () => {
    const r = await up(
      form("image", {
        data: Buffer.from("<script>alert(1)</script>"),
        name: "a.png",
        type: "image/png",
      }),
    );
    assert.equal(r.status, 400);
    assert.deepEqual(r.body.error.details.file, ["validation.fileContent"]);
    assert.equal(
      (await up(form("image", { data: PNG, name: "a.jpg", type: "image/jpeg" }))).status,
      400,
      "png bytes declared as jpeg",
    );
    assert.equal(
      (
        await up(
          form("document", {
            data: Buffer.from("MZ\x90\x00"),
            name: "a.pdf",
            type: "application/pdf",
          }),
        )
      ).status,
      400,
    );
  });
  test("empty file -> 400, oversize file -> 413", async () => {
    assert.equal(
      (await up(form("image", { data: Buffer.alloc(0), name: "a.png", type: "image/png" }))).status,
      400,
    );
    const big = Buffer.concat([PNG, Buffer.alloc(10 * 1024 * 1024 + 10)]);
    const r = await up(form("image", { data: big, name: "big.png", type: "image/png" }));
    assert.equal(r.status, 413);
    assert.equal(r.body.error.code, "FILE_TOO_LARGE");
  });
  test("valid file but Cloudinary unconfigured -> 503 (after validation passed)", async () => {
    const r = await up(
      form("image", { data: PNG, name: "../../etc/passwd.png", type: "image/png" }),
    );
    assert.equal(r.status, 503);
    assert.equal(r.body.error.code, "UPLOADS_NOT_CONFIGURED");
    assert.equal(
      (await up(form("document", { data: PDF, name: "doc.pdf", type: "application/pdf" }))).status,
      503,
    );
  });
  test("more than one file / unexpected field -> 400", async () => {
    const f = form("image", { data: PNG, name: "a.png", type: "image/png" });
    f.append("file", new Blob([new Uint8Array(PNG)], { type: "image/png" }), "b.png");
    assert.equal((await up(f)).status, 400);
  });
});
