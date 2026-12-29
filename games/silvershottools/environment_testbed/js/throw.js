// Throwing: G throws whatever's in a hand, along the look direction. Each hand holds at most
// one thing - either a hand-carried world prop (see hold.js) or an inventory-wielded item
// (see wield.js), never both, since hold.js won't carry with a hand that's wielding.
//
// One button, two hands: G throws the right hand first, and pressing it again throws the left.
// A two-handed item occupies both hands, so it's just thrown as the one thing.
//
// A carried prop already has a physics body, so throwing it just sets its velocity and lets
// go. A wielded item is only a camera-attached viewmodel with no body, so it's taken out of the
// inventory and respawned as a real prop at exactly where the viewmodel was sitting, so it
// leaves from the hand rather than popping into existence somewhere else.

import * as THREE from "three";
import { camera } from "./scene.js";
import { canvas } from "./dom.js";
import { puzzleActive } from "./puzzle.js";
import { throwCarried } from "./hold.js";
import { getWielded } from "./wield.js";
import { takeFromHand } from "./inventory.js";
import { throwObject } from "./objects.js";
import { playerStats } from "./playerConfig.js";

const throwDir = new THREE.Vector3();
const throwVelocity = new THREE.Vector3();
const throwSpin = new THREE.Vector3();
const throwPos = new THREE.Vector3();
const throwQuat = new THREE.Quaternion();
const WORLD_UP = new THREE.Vector3(0, 1, 0);

function computeThrowVelocity() {
  camera.getWorldDirection(throwDir);
  return throwVelocity
    .copy(throwDir)
    .multiplyScalar(playerStats.throw.speed)
    .addScaledVector(WORLD_UP, playerStats.throw.upward);
}

function throwWielded(slotId) {
  const instance = getWielded(slotId);
  if (!instance) return false;
  // Read before takeFromHand() - that unequips (removes) this very instance.
  instance.getWorldPosition(throwPos);
  instance.getWorldQuaternion(throwQuat);
  const name = takeFromHand(slotId);
  if (!name) return false;
  // End-over-end, around the camera's own right axis - tips the far end down as it flies.
  throwSpin.set(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(-playerStats.throw.spin);
  throwObject(name, throwPos, throwQuat, computeThrowVelocity(), throwSpin);
  return true;
}

// hand is "left"/"right"; tries a carried prop first, then a one-handed wielded item.
function throwHand(hand) {
  if (throwCarried(hand, computeThrowVelocity())) return true;
  return throwWielded(hand === "left" ? "handL" : "handR");
}

window.addEventListener("keydown", (evt) => {
  if (evt.code !== "KeyG" || evt.repeat) return;
  if (document.pointerLockElement !== canvas || puzzleActive) return;
  if (throwWielded("twoHand")) return;
  if (throwHand("right")) return;
  throwHand("left");
});
