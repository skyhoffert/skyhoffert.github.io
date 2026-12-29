// PS1-style rendering quirks, applied to every built-in THREE material (the glTF loads, debug
// wireframes, everything) by hooking Material.prototype.onBeforeCompile once at import, rather
// than each loader site having to remember to patch its own materials.
//
// Rendering at a low resolution (constants.js's RENDER_HEIGHT) only gets part of the look. The
// PS1's GTE handed the rasterizer integer screen coordinates - no subpixel precision - so every
// vertex lands exactly on a pixel of the low-res framebuffer. A vertex that's moving slowly
// therefore holds still and then jumps a whole pixel, and since a triangle's corners jump at
// different moments, edges and textures wobble. A modern GPU keeps subpixel precision even at
// 240p, so the image stays smooth unless we round each vertex ourselves. PSX_VERTEX_SNAP does
// that rounding in the vertex shader, against the actual render-buffer size (setPsxResolution()).
//
// PSX_COLOR_DITHER: the PS1 framebuffer was 15-bit (5 bits per channel), with a fixed 4x4
// ordered dither added before truncation to hide the banding. Done at the very end of the
// fragment shader, after tone mapping and sRGB conversion, so it quantizes the final displayed
// color the way the hardware did.
//
// PSX_NEAREST_TEXTURES: the PS1 did no texture filtering and had no mipmaps, so textures stay
// crisp and blocky up close and shimmer at a distance.
//
// Shadow-map depth passes are left alone: snapping there would round against the screen's
// resolution in the shadow map's space and just add acne.

import * as THREE from "three";
import { PSX_VERTEX_SNAP, PSX_COLOR_DITHER, PSX_NEAREST_TEXTURES } from "./constants.js";

// Shared by every patched material, so one resize updates them all.
const psxResolution = { value: new THREE.Vector2(1, 1) };

export function setPsxResolution(width, height) {
  psxResolution.value.set(width, height);
}

const SNAP_VERTEX = /* glsl */ `
#include <project_vertex>
{
  // clip -> window pixels, round to the nearest whole pixel, back to clip. Multiplying back
  // by w keeps the perspective divide (and so depth and varyings) untouched.
  vec2 psxWin = (gl_Position.xy / gl_Position.w * 0.5 + 0.5) * psxResolution;
  psxWin = floor(psxWin + 0.5);
  gl_Position.xy = (psxWin / psxResolution * 2.0 - 1.0) * gl_Position.w;
}
`;

// Dither offsets (in 8-bit units) the PS1 added before dropping each channel to 5 bits.
const DITHER_FRAGMENT = /* glsl */ `
#include <dithering_fragment>
{
  const mat4 psxDither = mat4(
    -4.0,  2.0, -3.0,  3.0,
     0.0, -2.0,  1.0, -1.0,
    -3.0,  3.0, -4.0,  2.0,
     1.0, -1.0,  0.0, -2.0
  );
  ivec2 p = ivec2(gl_FragCoord.xy) & 3;
  vec3 c8 = clamp(gl_FragColor.rgb * 255.0 + psxDither[p.x][p.y], 0.0, 255.0);
  gl_FragColor.rgb = floor(c8 / 8.0) / 31.0;
}
`;

function makeTexturesNearest(material) {
  for (const value of Object.values(material)) {
    if (!value || !value.isTexture) continue;
    if (value.magFilter === THREE.NearestFilter && !value.generateMipmaps) continue;
    value.magFilter = THREE.NearestFilter;
    value.minFilter = THREE.NearestFilter;
    value.generateMipmaps = false;
    value.needsUpdate = true;
  }
}

THREE.Material.prototype.onBeforeCompile = function (shader) {
  if (this.isMeshDepthMaterial || this.isMeshDistanceMaterial) return;

  if (PSX_NEAREST_TEXTURES) makeTexturesNearest(this);

  if (PSX_VERTEX_SNAP && shader.vertexShader.includes("#include <project_vertex>")) {
    shader.uniforms.psxResolution = psxResolution;
    shader.vertexShader =
      "uniform vec2 psxResolution;\n" + shader.vertexShader.replace("#include <project_vertex>", SNAP_VERTEX);
  }

  if (PSX_COLOR_DITHER && shader.fragmentShader.includes("#include <dithering_fragment>")) {
    shader.fragmentShader = shader.fragmentShader.replace("#include <dithering_fragment>", DITHER_FRAGMENT);
  }
};
