// A room built in Blender with its light baked (tools/blender/), shared by
// the rooms that have one (bedroom.js; the bathroom next,
// docs/bathroom-baked-plan.md). What a room gives: its name (the GLB is
// `assets/models/<name>.glb`, its two lightmaps `<name>-light-day.webp` and
// `-night.webp`), its looks by material name ([picture, tint]), how bright the
// bake shows by day and night. What it gets: the room's meshes, each with a
// plain material (its colour times the baked light, mixed day to night by
// `bake.night`), hung on the room's wall panels by name so they hide with them.
import * as THREE from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/meshopt_decoder.module.js';

const loader = new THREE.TextureLoader();
// (`?bakedroom=0` keeps the code-built rooms.)
export const bakedWanted = () => typeof location === 'undefined' || new URLSearchParams(location.search).get('bakedroom') !== '0';

// Everything fetched first, pictures too, then handed over at once: no black
// room while a picture is still on its way. Resolves to {gltf, tex(name)}.
export function fetchBaked(name, looks) {
  const pics = {}, tex = n => pics[n] ??= loader.loadAsync(`assets/textures/${n}.webp`).then(t => {
    t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    return t;
  });
  const glb = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`assets/models/${name}.glb`);
  const want = [`${name}-light-day`, `${name}-light-night`, ...new Set(Object.values(looks).map(l => l[0]).filter(Boolean))];
  return Promise.all([glb, ...want.map(tex)]).then(async ([gltf]) => {
    const got = {}; for (const n of want) got[n] = await pics[n];
    return {gltf, tex: n => got[n]};
  });
}

// The room's materials and its meshes on their walls. `lit`: by name, the
// materials of the pieces that weren't baked (leaves, a mirror) and so take
// the scene's own light; `alwaysLit`: names lit so even when baked (a
// lampshade that glows); `own`: pieces that keep their own picture (a bought chair);
// `shiny`: by name, metals that keep their baked light and reflect the room
// on top ({metalness, roughness, baked: how much of the bake they keep}).
// `byName`: wall panels by the GLB's wall names; `hangs`: by the first part
// of a piece's name (`north_bronze` hangs on hangs.north). Returns the bake
// (its uniforms; `stepBake` moves it).
export function useBaked({name, gltf, tex, looks, exposure, lit = {}, alwaysLit = [], own = [], shiny = {}, byName = {}, hangs = {}, parent, up}) {
  const root = gltf.scene, [sd, sn] = root.userData.lightScale || [1, 1];
  const day = tex(`${name}-light-day`), night = tex(`${name}-light-night`);
  for (const t of [day, night]) { t.channel = 1; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 1; }
  const bake = {night: {value: 0}, nightMap: {value: night}, scale: {value: new THREE.Vector2(sd, sn)}, exposure: {value: exposure.day}, exposures: exposure, root};
  const baked = (map, color) => {
    const m = new THREE.MeshBasicMaterial({map, color: color || '#ffffff', lightMap: day});
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, {bakeNight: bake.night, nightMap: bake.nightMap, bakeScale: bake.scale, bakeExposure: bake.exposure});
      sh.fragmentShader = 'uniform sampler2D nightMap;\nuniform vec2 bakeScale;\nuniform float bakeNight, bakeExposure;\n' + sh.fragmentShader.replace(
        /vec4 lightMapTexel = texture2D\( lightMap, vLightMapUv \);\s*reflectedLight\.indirectDiffuse \+= [^;]*;/,
        'reflectedLight.indirectDiffuse += mix(texture2D(lightMap, vLightMapUv).rgb * bakeScale.x, texture2D(nightMap, vLightMapUv).rgb * bakeScale.y, bakeNight) * bakeExposure;');
    };
    m.customProgramCacheKey = () => `${name}-baked`;
    return m;
  };
  // (A metal: a standard material, so the room's reflection and the lamps'
  // highlights come with it, and its baked light added as a glow, so it
  // stays as lit as the bake by day and by night.)
  const shine = (map, color, {metalness = 1, roughness = .3, baked: keep = .7} = {}) => {
    const m = new THREE.MeshStandardMaterial({map, color: color || '#ffffff', metalness, roughness, lightMap: day});
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, {bakeNight: bake.night, nightMap: bake.nightMap, bakeScale: bake.scale, bakeExposure: bake.exposure});
      const chunk = THREE.ShaderChunk.lights_fragment_maps.replace(
        /vec4 lightMapTexel = texture2D\( lightMap, vLightMapUv \);\s*vec3 lightMapIrradiance = [^;]*;\s*irradiance \+= lightMapIrradiance;/,
        `totalEmissiveRadiance += diffuseColor.rgb * mix(texture2D(lightMap, vLightMapUv).rgb * bakeScale.x, texture2D(nightMap, vLightMapUv).rgb * bakeScale.y, bakeNight) * bakeExposure * ${keep.toFixed(3)};`);
      if (chunk === THREE.ShaderChunk.lights_fragment_maps) console.warn('baked-room: shiny shader not patched');
      const fs = sh.fragmentShader.replace('#include <lights_fragment_maps>', chunk);
      sh.fragmentShader = 'uniform sampler2D nightMap;\nuniform vec2 bakeScale;\nuniform float bakeNight, bakeExposure;\n' + fs;
    };
    m.customProgramCacheKey = () => `${name}-shiny-${keep}`;
    return m;
  };
  const mats = {};
  const made = mesh => {
    const n = mesh.material.name;
    if (!mesh.geometry.attributes.uv1 || alwaysLit.includes(n)) return lit[n] ?? new THREE.MeshStandardMaterial({color: mesh.material.color, roughness: .6});
    if (own.includes(n)) return mats[n] ??= baked(mesh.material.map, null);
    const [pic, tint] = looks[n] || [null, '#cccccc'];
    if (shiny[n]) return mats[n] ??= shine(pic && tex(pic), tint, shiny[n]);
    return mats[n] ??= baked(pic && tex(pic), tint);
  };
  root.position.y = up; parent.add(root); parent.updateMatrixWorld(true);
  const meshes = []; root.traverse(o => { if (o.isMesh) meshes.push(o); });
  for (const m of meshes) {
    m.material = made(m); m.castShadow = false; m.receiveShadow = !!m.material.isMeshStandardMaterial;
    const [kind] = m.name.split('_'), on = byName[m.name] || hangs[kind];
    if (on) on.attach(m);
    // (Knobs, twigs, books: left out of the House view from afar.)
    if (kind === 'small') m.userData.houseR = 0;
  }
  return bake;
}

// Day to night over about a second, as the rest of the house.
export function stepBake(bake, night, dt) {
  const k = 1 - Math.exp(-3 * dt), e = bake.exposures;
  bake.night.value += ((night ? 1 : 0) - bake.night.value) * k;
  bake.exposure.value = e.day + (e.night - e.day) * bake.night.value;
  return k;
}
