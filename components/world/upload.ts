/** Puts a picture into a texture a strip at a time, one strip a frame, so a page that is being scrolled never waits for it. */
export async function upload(g: WebGLRenderingContext | WebGL2RenderingContext, tex: WebGLTexture, url: string, o: { unit?: number; flip?: boolean; alive?: () => boolean; after?: () => void } = {}) {
    const alive = o.alive ?? (() => true), bmp = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none", imageOrientation: o.flip ? "flipY" : "from-image" });
    if (!alive()) { bmp.close(); return false; }
    const { width: w, height: h } = bmp, rows = Math.max(64, Math.round(420000 / w)), set = () => { g.activeTexture(g.TEXTURE0 + (o.unit ?? 0)); g.bindTexture(g.TEXTURE_2D, tex); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); };
    set(); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, w, h, 0, g.RGB, g.UNSIGNED_BYTE, null);
    for (let y = 0; y < h; y += rows) {
        const strip = await createImageBitmap(bmp, 0, y, w, Math.min(rows, h - y), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
        await new Promise((r) => { const id = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(id); r(0); }); });
        if (!alive()) { strip.close(); bmp.close(); return false; }
        set(); g.texSubImage2D(g.TEXTURE_2D, 0, 0, y, g.RGB, g.UNSIGNED_BYTE, strip); strip.close();
    }
    set(); o.after?.(); bmp.close(); return true;
}
