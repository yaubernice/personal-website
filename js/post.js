import { Vector2 } from "three";
import { EffectComposer } from "./vendor/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "./vendor/addons/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "./vendor/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "./vendor/addons/postprocessing/ShaderPass.js";
import { SMAAPass } from "./vendor/addons/postprocessing/SMAAPass.js";
import { OutputPass } from "./vendor/addons/postprocessing/OutputPass.js";
import { VignetteShader } from "./vendor/addons/shaders/VignetteShader.js";

// Render, contact shadows, a small bloom on the bright lamp and screen,
// SMAA, a light vignette, then the tone map. SMAA reads linear colour,
// so it stays ahead of OutputPass.
export function createPost(renderer, scene, camera, width, height) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const ao = new GTAOPass(scene, camera, width, height);
  ao.blendIntensity = 0.6;
  ao.updateGtaoMaterial({ radius: 0.28, thickness: 0.6, scale: 1, samples: 16 });
  composer.addPass(ao);

  const bloom = new UnrealBloomPass(new Vector2(width, height), 0.08, 0.18, 0.94);
  composer.addPass(bloom);

  composer.addPass(new SMAAPass());

  const vignette = new ShaderPass(VignetteShader);
  vignette.uniforms.offset.value = 0.55;
  vignette.uniforms.darkness.value = 1.05;
  composer.addPass(vignette);

  composer.addPass(new OutputPass());
  return { composer, ao };
}
