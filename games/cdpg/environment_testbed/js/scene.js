import * as THREE from "three";
import { worldStats } from "./worldConfig.js";
import { canvas } from "./dom.js";
import { RENDER_WIDTH, RENDER_HEIGHT } from "./constants.js";
import { setPsxResolution } from "./psx.js";

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x202020);

export const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
// Placeholder - the camera isn't visibly rendering gameplay yet (still on the main
// menu/loading screen), and movement.js's resetPlayer() overwrites this with the real
// playerStats.eyeHeight once player.json has loaded and Play's been clicked - see menu.js.
camera.position.set(0, 1.7, 0);
// In the scene graph (rather than passed to the renderer standalone) so wield.js can parent
// wielded items to it and have them actually render.
scene.add(camera);

// antialias off: pointless at the low internal resolution (see the setSize() call below) -
// it'd just get blurred back out by the CSS upscale anyway, for a real perf cost.
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
// shadowMap.enabled/.type are set by graphicsSettings.js's applyShadowQuality() instead of
// here - see its own comment for why.
// Without this the renderer defaults to NoToneMapping, so the map's real-world-unit glTF
// lights just clip to white instead of rolling off the way Blender's view transform does.
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;
renderer.outputColorSpace = THREE.SRGBColorSpace;

// Low fill light so unlit corners aren't pitch black; the map's own Blender-authored
// lights (exported via KHR_lights_punctual) are expected to do the real lighting work. Built
// with whatever worldStats.ambientLightIntensity currently is (its default, at this early
// module-init moment - see physics.js's syncGravity() for why); syncAmbientLight() re-applies
// the real value once world.json has loaded.
const hemi = new THREE.HemisphereLight(0xbfd9ff, 0x3a3a2a, worldStats.ambientLightIntensity);
scene.add(hemi);

export function syncAmbientLight() {
  hemi.intensity = worldStats.ambientLightIntensity;
}

// Renders at a fixed RENDER_WIDTH x RENDER_HEIGHT (ignoring the viewport's actual CSS pixel size
// and devicePixelRatio entirely) - style.css's #scene rule then scales that buffer up to fit the
// viewport, letterboxed, with blocky nearest-neighbor sampling. The camera's aspect is the
// buffer's own, not the viewport's, so the picture never stretches whatever the window shape.
// Set once: nothing about the buffer depends on the window, so there's nothing to redo on resize.
renderer.setPixelRatio(1);
renderer.setSize(RENDER_WIDTH, RENDER_HEIGHT, false);
setPsxResolution(RENDER_WIDTH, RENDER_HEIGHT); // vertex snapping has to round to this exact buffer's pixels, not the display's
camera.aspect = RENDER_WIDTH / RENDER_HEIGHT;
camera.updateProjectionMatrix();
