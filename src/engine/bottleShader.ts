import type { PerfumeOptics } from '../data/catalog';

export interface BottleRenderState {
  /** Screen-space X offset from screen center, in CSS px */
  centerX: number;
  /** Screen-space Y offset from screen center, in CSS px */
  centerY: number;
  /** CSS pixel size of one bottle world unit */
  scalePx: number;
  /** Bottle rotation around Y axis (radians) */
  yaw: number;
  /** Bottle tilt around Z axis (radians) */
  roll: number;
  /** Subtle vertical float offset (world units) */
  floatY: number;
  /** Cap lift (world units, 0 closed -> 0.80 open) */
  capLift: number;
  /** Cap sideways tilt (radians) */
  capTilt: number;
  /** Cap pitch forward/back (radians) */
  capPitch: number;
  /** Cap sideways shift (world units) */
  capShift: number;
  /** 0 = day stage, 1 = night stage */
  night: number;
  /** Master fade-in alpha (0..1) */
  alpha: number;
  /** Motion flag so accumulation knows whether to reset */
  moving: boolean;
}

const VERT_SRC = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

out vec4 fragColor;

uniform vec2  uResolution;
uniform vec2  uCenter;      // center in pixel coords (origin bottom-left)
uniform float uScale;       // pixels per bottle unit
uniform float uYaw;
uniform float uRoll;
uniform float uFloatY;
uniform float uCapLift;
uniform float uCapTilt;
uniform float uCapPitch;
uniform float uCapShift;
uniform float uNight;
uniform float uAlpha;
uniform vec2  uJitter;
uniform vec3  uLiquidAbsorb;
uniform vec3  uCapColor;
uniform vec3  uGoldColor;
uniform vec3  uShadowColor;
uniform sampler2D uLabelTex;
uniform sampler2D uPrevTex;
uniform float uAccumWeight; // 1.0 for first sample, 1.0/(n+1) for running average
uniform int   uUseAccum;

const float PI = 3.14159265359;

mat2 rot(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float smax(float a, float b, float k) {
  return -smin(-a, -b, k);
}

float sdRoundBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

float sdCylinder(vec3 p, float h, float r) {
  vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}

float sdRoundCylinder(vec3 p, float h, float r, float e) {
  vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r - e, h - e);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - e;
}

// Convert world ray point to bottle-local space
vec3 toBottle(vec3 p) {
  vec3 q = p - vec3(0.0, 1.25 + uFloatY, 0.0);
  q.xy = rot(uRoll) * q.xy;
  q.y += 1.25;
  q.xz = rot(uYaw) * q.xz;
  return q;
}

// Glass body SDF (base at y = 0, height 1.93, halfW 1.0, halfD 0.55)
float sdGlassBody(vec3 p) {
  // Base vertical column with rounded vertical corners 0.21
  vec2 q2 = abs(p.xz) - vec2(1.0 - 0.21, 0.55 - 0.21);
  float dXZ = length(max(q2, 0.0)) + min(max(q2.x, q2.y), 0.0) - 0.21;

  // Vertical slab from y=0 to y=1.93
  float dBottom = -p.y;
  float dTop = p.y - 1.93;

  // Smooth bevels at bottom (0.085) and top (0.19)
  float dBase = max(dXZ, dBottom);
  float eBot = 0.085;
  vec2 wBot = vec2(dXZ + eBot, dBottom + eBot);
  float bodyBot = (length(max(wBot, 0.0)) + min(max(wBot.x, wBot.y), 0.0)) - eBot;

  float eTop = 0.19;
  vec2 wTop = vec2(dXZ + eTop, dTop + eTop);
  float bodyTop = (length(max(wTop, 0.0)) + min(max(wTop.x, wTop.y), 0.0)) - eTop;

  float mainBox = max(bodyBot, bodyTop);

  // Large rounded shoulders (radius 0.43) joined with 0.05 smooth maximum
  vec3 ps = p - vec3(0.0, 0.965, 0.0);
  float sh = sdRoundBox(ps, vec3(1.0, 0.965, 0.55), 0.43);
  float upperMask = smoothstep(1.30, 1.85, p.y);
  float body = mix(mainBox, smax(mainBox, sh, 0.05), upperMask * 0.65);

  // Subtle architectural waist recess on the front/back panel edges
  return body;
}

float sdLiquid(vec3 p) {
  vec3 c = vec3(0.0, (0.33 + 1.82) * 0.5, 0.0);
  vec3 b = vec3(0.925, (1.82 - 0.33) * 0.5, 0.475);
  float d = sdRoundBox(p - c, b, 0.15);
  // Subtle meniscus curve at the very top edges
  float topEdge = smoothstep(1.74, 1.82, p.y);
  float r = length(p.xz / vec2(0.925, 0.475));
  d -= 0.012 * topEdge * smoothstep(0.65, 1.0, r);
  return d;
}

float sdGold(vec3 p, out int partId) {
  float dCollar = sdRoundCylinder(p - vec3(0.0, 1.925, 0.0), 0.055, 0.33, 0.015);
  float dRing   = sdRoundCylinder(p - vec3(0.0, 1.985, 0.0), 0.048, 0.405, 0.016);
  float dNeck   = sdRoundCylinder(p - vec3(0.0, 2.165, 0.0), 0.145, 0.285, 0.015);
  float dHead   = sdRoundCylinder(p - vec3(0.0, 2.435, 0.0), 0.155, 0.21, 0.022);
  // Small round nozzle on the front (+Z)
  vec3 pn = p - vec3(0.0, 2.455, 0.205);
  pn.yz = rot(PI * 0.5) * pn.yz;
  float dNozzle = sdRoundCylinder(pn, 0.026, 0.048, 0.008);
  // Recessed pinhole
  float dHole = sdCylinder(pn - vec3(0.0, 0.022, 0.0), 0.018, 0.022);
  dNozzle = max(dNozzle, -dHole);

  float d = dCollar; partId = 1;
  if (dRing < d)   { d = dRing;   partId = 2; }
  if (dNeck < d)   { d = dNeck;   partId = 3; }
  if (dHead < d)   { d = dHead;   partId = 4; }
  if (dNozzle < d) { d = dNozzle; partId = 5; }
  return d;
}

vec3 toCap(vec3 p) {
  vec3 q = p - vec3(uCapShift, 2.415 + uCapLift, 0.0);
  q.xy = rot(-uCapTilt) * q.xy;
  q.yz = rot(-uCapPitch) * q.yz;
  return q;
}

float sdCap(vec3 p) {
  vec3 q = toCap(p);
  float outer = sdRoundCylinder(q, 0.36, 0.525, 0.035);
  // Hollow inside when cap is lifted
  float inner = sdCylinder(q + vec3(0.0, 0.06, 0.0), 0.33, 0.435);
  return max(outer, -inner);
}

// Combined outer opaque + glass scene: matId 1=glass, 2=gold, 3=cap
vec2 mapScene(vec3 pWorld) {
  vec3 p = toBottle(pWorld);
  float dGlass = sdGlassBody(p);
  int gPart;
  float dGold = sdGold(p, gPart);
  float dCap = sdCap(p);

  vec2 res = vec2(dGlass, 1.0);
  if (dGold < res.x) res = vec2(dGold, 2.0);
  if (dCap < res.x)  res = vec2(dCap, 3.0);
  return res;
}

vec3 calcNormal(vec3 pWorld) {
  const float e = 0.0018;
  vec2 k = vec2(1.0, -1.0);
  return normalize(
    k.xyy * mapScene(pWorld + k.xyy * e).x +
    k.yyx * mapScene(pWorld + k.yyx * e).x +
    k.yxy * mapScene(pWorld + k.yxy * e).x +
    k.xxx * mapScene(pWorld + k.xxx * e).x
  );
}

vec3 calcGlassNormal(vec3 pLocal) {
  const float e = 0.0015;
  vec2 k = vec2(1.0, -1.0);
  return normalize(
    k.xyy * sdGlassBody(pLocal + k.xyy * e) +
    k.yyx * sdGlassBody(pLocal + k.yyx * e) +
    k.yxy * sdGlassBody(pLocal + k.yxy * e) +
    k.xxx * sdGlassBody(pLocal + k.xxx * e)
  );
}

// Stage background color seen through the bottle's glass
vec3 stageColor(vec3 rd, vec2 fragNorm) {
  vec2 p = fragNorm;
  // Day radial gradient approximated in linear space
  vec2 dd = (p - vec2(0.50, 0.54)) / vec2(0.62, 0.74);
  float td = clamp(length(dd), 0.0, 1.0);
  vec3 day = mix(vec3(0.87, 0.81, 0.72), vec3(0.84, 0.63, 0.62), smoothstep(0.0, 1.0, td));
  day += vec3(0.06, 0.04, 0.03) * clamp(rd.y * 0.5 + 0.5, 0.0, 1.0);

  // Night radial gradient + warm glowing disc behind bottle on section 4
  vec2 dn = (p - vec2(0.66, 0.50)) / vec2(0.52, 0.72);
  float tn = clamp(length(dn), 0.0, 1.0);
  vec3 night = mix(vec3(0.14, 0.022, 0.068), vec3(0.042, 0.010, 0.030), smoothstep(0.0, 1.0, tn));
  // Soft warm glow from the luminous disc behind the bottle
  float discGlow = exp(-dot((p - vec2(0.70, 0.50)) * vec2(2.6, 1.8), (p - vec2(0.70, 0.50)) * vec2(2.6, 1.8)));
  night += vec3(0.42, 0.24, 0.22) * discGlow;

  return mix(day, night, uNight);
}

// Studio light panels fixed to camera coordinates (highlights stay put when bottle turns!)
vec3 sampleStudio(vec3 rd) {
  float az = atan(rd.x, rd.z) * 180.0 / PI; // degrees, 0=front toward camera, negative=left
  float el = rd.y;

  // Base ambient environment
  vec3 env = mix(vec3(0.24, 0.19, 0.18), vec3(0.07, 0.03, 0.055), uNight);

  // Tall soft main panel on the left: -60 to -21 degrees
  float leftPanel = smoothstep(-66.0, -54.0, az) * (1.0 - smoothstep(-27.0, -15.0, az));
  float leftVert  = smoothstep(-0.62, -0.35, el) * (1.0 - smoothstep(0.62, 0.85, el));
  float leftCore  = smoothstep(-50.0, -40.0, az) * (1.0 - smoothstep(-35.0, -25.0, az));
  vec3 leftCol = mix(vec3(2.85, 2.65, 2.45), vec3(3.25, 2.65, 2.45), uNight);
  env += leftCol * leftPanel * leftVert * (0.78 + 0.38 * leftCore);

  // Weaker soft panel on the right: 86 to 132 degrees
  float rightPanel = smoothstep(80.0, 92.0, az) * (1.0 - smoothstep(126.0, 140.0, az));
  float rightVert  = smoothstep(-0.55, -0.25, el) * (1.0 - smoothstep(0.55, 0.80, el));
  vec3 rightCol = mix(vec3(0.95, 0.86, 0.82), vec3(1.25, 0.72, 0.82), uNight);
  env += rightCol * rightPanel * rightVert * 0.62;

  // Faint rim panel behind-left
  float rimL = smoothstep(-158.0, -135.0, az) * (1.0 - smoothstep(-105.0, -82.0, az));
  env += mix(vec3(0.70, 0.56, 0.58), vec3(1.15, 0.52, 0.68), uNight) * rimL * 0.45 * smoothstep(-0.2, 0.5, el);

  // Soft top overhead strip
  float topStrip = smoothstep(0.42, 0.82, el);
  env += mix(vec3(1.10, 0.98, 0.90), vec3(0.85, 0.58, 0.65), uNight) * topStrip * 0.65;

  // Subtle warm bottom bounce
  float botBounce = smoothstep(-0.35, -0.85, el);
  env += mix(vec3(0.55, 0.42, 0.38), vec3(0.28, 0.10, 0.18), uNight) * botBounce * 0.45;

  return env;
}

float fresnelSchlick(float cosT, float F0) {
  return F0 + (1.0 - F0) * pow(clamp(1.0 - cosT, 0.0, 1.0), 5.0);
}

// Project contact shadow onto ground plane y = 0 in world space
float bottleShadow(vec2 fragCoord) {
  // Position relative to bottle base center on screen
  vec2 d = (fragCoord - uCenter) / uScale;
  // Slightly lower shadow when bottle is tilted
  float tiltLift = abs(uRoll) * 0.42;
  vec2 basePos = d - vec2(uRoll * 0.18, -1.24 - tiltLift + uFloatY * 0.45);
  float widthScale = 1.0 + abs(sin(uYaw)) * -0.18;
  vec2 e1 = basePos / vec2(0.95 * widthScale, 0.13);
  vec2 e2 = basePos / vec2(1.48 * widthScale, 0.24);
  float s1 = exp(-dot(e1, e1) * 1.45);
  float s2 = exp(-dot(e2, e2) * 0.95) * 0.45;
  return clamp((s1 * 0.68 + s2) * 0.42 * (1.0 - uNight * 0.35), 0.0, 0.55);
}

vec3 toneMap(vec3 c) {
  // Soft filmic shoulder preserving deep ruby highlights
  c = max(c, 0.0);
  vec3 num = c * (2.51 * c + 0.03);
  vec3 den = c * (2.43 * c + 0.59) + 0.14;
  c = clamp(num / den, 0.0, 1.0);
  return pow(c, vec3(1.0 / 2.2));
}

// Trace inside the glass body with Beer-Lambert liquid absorption and up to 3 internal bounces
vec3 shadeGlass(vec3 hitW, vec3 rdW, vec3 nW, vec2 fragNorm) {
  vec3 pLocal = toBottle(hitW);
  vec3 nLocal = calcGlassNormal(pLocal);
  vec3 pL = pLocal;

  // Transform ray direction to bottle local space
  vec3 rdL = rdW;
  rdL.xy = rot(uRoll) * rdL.xy;
  rdL.xz = rot(uYaw) * rdL.xz;
  rdL = normalize(rdL);

  float ndv = clamp(dot(-rdL, nLocal), 0.0, 1.0);
  float F = fresnelSchlick(ndv, 0.042);

  vec3 reflDirW = reflect(rdW, nW);
  vec3 reflCol = sampleStudio(reflDirW);

  // Architectural front bevel highlight (bright left, subtle right) + dark inner line
  float edgeX = abs(pLocal.x);
  float frontFace = smoothstep(0.15, 0.50, pLocal.z);
  float sideColMask = smoothstep(0.68, 0.96, edgeX) * frontFace;
  float leftSide = smoothstep(-0.3, -0.92, pLocal.x) * (0.65 + 0.35 * (1.0 - uNight));
  float bevelStreak = smoothstep(0.76, 0.81, edgeX) * (1.0 - smoothstep(0.84, 0.88, edgeX)) *
                      smoothstep(0.24, 1.72, pLocal.y) * frontFace;
  float innerDarkLine = smoothstep(0.845, 0.865, edgeX) * (1.0 - smoothstep(0.885, 0.905, edgeX)) *
                        smoothstep(0.18, 1.76, pLocal.y) * frontFace;

  // Fine horizontal optical lines inside the thick clear glass base
  float baseZone = 1.0 - smoothstep(0.06, 0.34, pLocal.y);
  float baseLines = 0.5 + 0.5 * sin(pLocal.y * 88.0 + pLocal.z * 8.0);
  float baseHighlight = baseZone * (0.14 + 0.16 * baseLines) * (1.0 - smoothstep(0.82, 0.98, edgeX));

  // Refract into glass (IOR 1.5)
  vec3 dirIn = refract(rdL, nLocal, 1.0 / 1.5);
  if (length(dirIn) < 0.001) dirIn = reflect(rdL, nLocal);
  dirIn = normalize(dirIn);

  vec3 pos = pL + dirIn * 0.015;
  float liquidDist = 0.0;
  float glassDist = 0.0;
  vec3 throughput = vec3(1.0);
  vec3 exitCol = vec3(0.0);
  bool escaped = false;

  // March inside glass with up to 3 internal bounces
  for (int bounce = 0; bounce < 3; bounce++) {
    float t = 0.0;
    bool hitWall = false;
    vec3 curr = pos;
    for (int i = 0; i < 42; i++) {
      float dOut = sdGlassBody(curr);
      float dLiq = sdLiquid(curr);
      float stepLen = max(min(abs(dOut), abs(dLiq) + 0.008), 0.012);
      if (dLiq < 0.005) {
        liquidDist += stepLen;
      } else {
        glassDist += stepLen;
      }
      curr += dirIn * stepLen;
      t += stepLen;
      if (dOut > 0.0 && i > 0) {
        hitWall = true;
        break;
      }
      if (t > 3.6) break;
    }

    if (!hitWall) {
      // Transform exit direction back to world
      vec3 outW = dirIn;
      outW.xz = rot(-uYaw) * outW.xz;
      outW.xy = rot(-uRoll) * outW.xy;
      exitCol = stageColor(normalize(outW), fragNorm) * throughput;
      escaped = true;
      break;
    }

    vec3 nExit = calcGlassNormal(curr);
    vec3 dirOut = refract(dirIn, -nExit, 1.5);
    if (length(dirOut) < 0.001) {
      // Total internal reflection inside the thick glass corners
      dirIn = reflect(dirIn, -nExit);
      pos = curr + dirIn * 0.018;
      throughput *= 0.88;
      continue;
    }

    // Back-side exit ray back into world space
    vec3 outW = normalize(dirOut);
    outW.xz = rot(-uYaw) * outW.xz;
    outW.xy = rot(-uRoll) * outW.xy;

    float fresOut = fresnelSchlick(clamp(dot(-dirIn, -nExit), 0.0, 1.0), 0.042);
    vec3 bg = stageColor(outW, fragNorm) * 1.12;

    // Subtle internal glowing side-light on the lower left of the liquid
    float glowPos = smoothstep(0.5, -0.95, pLocal.x) * smoothstep(1.35, 0.25, pLocal.y);
    float nightGlow = mix(1.0, 1.45, uNight);
    vec3 transmit = exp(-(uLiquidAbsorb * liquidDist * 0.92 + vec3(0.03, 0.04, 0.045) * glassDist));
    // Warm inner ruby/amber scatter in the lower-left corner
    vec3 scatterColor = exp(-uLiquidAbsorb * 0.42);
    vec3 scatter = scatterColor * glowPos * (0.28 * nightGlow) * (1.0 - smoothstep(0.0, 0.28, baseZone));

    // Darkened upper-right liquid depth
    float cornerDark = smoothstep(-0.2, 0.9, pLocal.x) * smoothstep(0.6, 1.8, pLocal.y);
    transmit *= mix(1.0, 0.36, cornerDark * (1.0 - baseZone));

    // Small glowing liquid points where side columns meet the clear glass base
    float baseTip = smoothstep(0.28, 0.42, pLocal.y) * (1.0 - smoothstep(0.42, 0.54, pLocal.y)) *
                    smoothstep(0.64, 0.86, edgeX);
    scatter += scatterColor * baseTip * 0.65;

    exitCol = throughput * ((bg + scatter) * transmit + sampleStudio(outW) * fresOut * 0.22);
    escaped = true;
    break;
  }

  if (!escaped) {
    vec3 transmit = exp(-uLiquidAbsorb * liquidDist);
    exitCol = stageColor(rdW, fragNorm) * transmit;
  }

  // Thick glass column caustics along both vertical sides
  vec3 colHighlight = mix(vec3(0.95, 0.90, 0.88), vec3(1.10, 0.82, 0.88), uNight);
  float leftColRim = sideColMask * smoothstep(-0.68, -0.96, pLocal.x) * (0.45 + 0.35 * sin((pLocal.x + 0.86) * 26.0));
  exitCol += colHighlight * (leftColRim * 0.42 + bevelStreak * (0.72 * leftSide + 0.14));
  exitCol += colHighlight * baseHighlight * (0.55 + 0.45 * (1.0 - uNight));
  exitCol *= (1.0 - innerDarkLine * 0.58);

  // Subtle rim tint on the right side glass column
  float rightColEdge = smoothstep(0.84, 0.98, pLocal.x) * smoothstep(0.1, 0.9, 1.0 - abs(pLocal.y - 1.0) * 0.6);
  exitCol += mix(vec3(0.32, 0.22, 0.22), vec3(0.55, 0.20, 0.34), uNight) * rightColEdge * 0.35;

  // Print on front face ONLY (+Z in bottle local space, blank on the back!)
  if (pLocal.z > 0.38 && abs(pLocal.x) < 0.72 && pLocal.y > 0.55 && pLocal.y < 1.65) {
    // Only when looking at the front face
    float facingFront = smoothstep(0.05, 0.35, nLocal.z);
    if (facingFront > 0.01) {
      vec2 labelUv = vec2(
        (pLocal.x / 1.24) + 0.5,
        1.0 - ((pLocal.y - 0.68) / 0.88)
      );
      if (labelUv.x > 0.0 && labelUv.x < 1.0 && labelUv.y > 0.0 && labelUv.y < 1.0) {
        vec4 tex = texture(uLabelTex, labelUv);
        // Subtle metallic warmth & lighting response on printed ink
        float printLight = 0.82 + 0.35 * smoothstep(0.8, -0.6, pLocal.x) + 0.22 * uNight;
        vec3 inkCol = pow(tex.rgb, vec3(2.2)) * printLight;
        float a = tex.a * facingFront * 0.96;
        exitCol = mix(exitCol, inkCol, a);
      }
    }
  }

  // Blend refracted interior with Fresnel surface reflection
  vec3 finalGlass = mix(exitCol, reflCol, clamp(F * 1.15 + 0.03 * (1.0 - ndv), 0.0, 0.85));

  // Crisp narrow specular edge catchlight from left studio panel
  vec3 specDir = normalize(vec3(-0.62, 0.22, 0.75));
  vec3 h = normalize(specDir - rdW);
  float spec = pow(max(dot(nW, h), 0.0), 120.0) * 1.85;
  finalGlass += mix(vec3(1.0, 0.95, 0.90), vec3(1.0, 0.82, 0.84), uNight) * spec;

  return finalGlass;
}

vec3 shadeGold(vec3 hitW, vec3 rdW, vec3 nW) {
  vec3 pLocal = toBottle(hitW);
  // Subtle horizontal brushed-metal micro-variation
  float brush = 0.94 + 0.08 * sin(pLocal.y * 195.0) * sin(pLocal.x * 14.0);
  vec3 nB = normalize(nW + vec3(0.0, sin(pLocal.y * 220.0) * 0.025, 0.0));
  vec3 r = reflect(rdW, nB);
  vec3 env = sampleStudio(r);
  float ndv = clamp(dot(-rdW, nB), 0.0, 1.0);
  vec3 F = uGoldColor + (1.0 - uGoldColor) * pow(1.0 - ndv, 5.0);
  vec3 col = env * F * brush * 1.15;
  // Warm bounce fill so gold collar stays luminous even on shadow side
  col += uGoldColor * (0.28 + 0.16 * smoothstep(-1.0, 0.6, -nW.x));
  return col;
}

vec3 shadeCap(vec3 hitW, vec3 rdW, vec3 nW) {
  vec3 q = toCap(toBottle(hitW));
  float ndv = clamp(dot(-rdW, nW), 0.0, 1.0);
  float F = fresnelSchlick(ndv, 0.048);
  vec3 r = reflect(rdW, nW);
  vec3 env = sampleStudio(r);

  // Broad soft highlight left of centre, dark glossy band on right
  float leftGloss = smoothstep(0.18, -0.45, q.x) * (1.0 - smoothstep(0.28, 0.56, abs(q.y)));
  float rightDarkBand = smoothstep(0.10, 0.34, q.x) * (1.0 - smoothstep(0.45, 0.56, q.x));

  vec3 diffuse = uCapColor * (0.36 + 0.55 * max(dot(nW, normalize(vec3(-0.6, 0.35, 0.72))), 0.0));
  // Darken interior cavity when cap floats open
  float isInner = smoothstep(0.445, 0.415, length(q.xz)) * smoothstep(0.30, -0.25, q.y);
  diffuse *= mix(1.0, 0.18, isInner);

  vec3 col = diffuse + env * (F * 1.1 + leftGloss * 0.18);
  col *= mix(1.0, 0.34, rightDarkBand * (1.0 - isInner));
  // Crisp top rim highlight on the lacquered cap
  float topRim = smoothstep(0.30, 0.36, q.y) * smoothstep(0.38, 0.52, length(q.xz));
  col += mix(vec3(0.48, 0.24, 0.26), vec3(0.62, 0.36, 0.42), uNight) * topRim * 0.42;
  return col;
}

void main() {
  vec2 fragPx = gl_FragCoord.xy;
  vec2 fragNorm = fragPx / uResolution;

  // Jittered subpixel coordinate (Halton 2,3)
  vec2 samplePx = fragPx + uJitter;
  vec2 uv = (samplePx - uCenter) / uScale;

  // Camera 13 units away, looking at height 1.40, pitched down 0.10 rad
  vec3 ro = vec3(0.0, 1.40 + 13.0 * sin(0.10), 13.0 * cos(0.10));
  vec3 target = vec3(0.0, 1.40, 0.0);
  vec3 fwd = normalize(target - ro);
  vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, fwd);

  // Perspective matched to exact scalePx at origin plane
  float fovFactor = 1.0 / 13.0;
  vec3 rd = normalize(fwd + (uv.x * right + uv.y * up) * fovFactor);

  // Quick bounding sphere cull around the bottle + lifted cap
  vec3 sphereCenter = vec3(0.0, 1.55 + uFloatY + uCapLift * 0.35, 0.0);
  vec3 oc = ro - sphereCenter;
  float b = dot(oc, rd);
  float c = dot(oc, oc) - 2.38 * 2.38;
  float disc = b * b - c;

  vec4 outCol = vec4(0.0);

  // Contact shadow underneath bottle
  float sh = bottleShadow(samplePx);
  if (sh > 0.002) {
    vec3 shRgb = uShadowColor;
    outCol = vec4(shRgb * sh, sh);
  }

  if (disc >= 0.0) {
    float tStart = max(0.0, -b - sqrt(disc));
    float tEnd = -b + sqrt(disc);
    float t = tStart;
    float matId = 0.0;
    bool hit = false;

    for (int i = 0; i < 84; i++) {
      vec3 p = ro + rd * t;
      vec2 h = mapScene(p);
      if (h.x < 0.0022) {
        hit = true;
        matId = h.y;
        break;
      }
      t += h.x * 0.92;
      if (t > tEnd + 0.5) break;
    }

    if (hit) {
      vec3 hitW = ro + rd * t;
      vec3 nW = calcNormal(hitW);
      vec3 lin = vec3(0.0);
      if (matId < 1.5) {
        lin = shadeGlass(hitW, rd, nW, fragNorm);
      } else if (matId < 2.5) {
        lin = shadeGold(hitW, rd, nW);
      } else {
        lin = shadeCap(hitW, rd, nW);
      }
      vec3 srgb = toneMap(lin);
      outCol = vec4(srgb, 1.0);
    }
  }

  outCol *= uAlpha;

  if (uUseAccum == 1) {
    vec4 prev = texture(uPrevTex, fragNorm);
    fragColor = mix(prev, outCol, uAccumWeight);
  } else {
    fragColor = outCol;
  }
}
`;

const COPY_FRAG_SRC = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uTex;
void main() {
  fragColor = texture(uTex, vUv);
}
`;

function halton(index: number, base: number): number {
  let f = 1;
  let r = 0;
  let i = index;
  while (i > 0) {
    f /= base;
    r += f * (i % base);
    i = Math.floor(i / base);
  }
  return r;
}

export class BottleRenderer {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private prog: WebGLProgram | null = null;
  private copyProg: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private labelTex: WebGLTexture | null = null;
  private rtA: { fbo: WebGLFramebuffer; tex: WebGLTexture } | null = null;
  private rtB: { fbo: WebGLFramebuffer; tex: WebGLTexture } | null = null;
  private useAccum = false;
  private rtWidth = 0;
  private rtHeight = 0;
  private sampleCount = 0;
  private lastDrawMs = 12;
  private ready = false;
  private compiling = false;
  private parallelExt: { COMPLETION_STATUS_KHR: number } | null = null;
  private vsMain: WebGLShader | null = null;
  private fsMain: WebGLShader | null = null;
  private fsCopy: WebGLShader | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private copyTexLoc: WebGLUniformLocation | null = null;
  private optics: PerfumeOptics;
  private destroyed = false;

  constructor(canvas: HTMLCanvasElement, initialOptics: PerfumeOptics) {
    this.canvas = canvas;
    this.optics = initialOptics;
    this.init();
  }

  public isReady(): boolean {
    return this.ready;
  }

  public isSupported(): boolean {
    return this.gl !== null;
  }

  private init(): void {
    const gl = this.canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
    });
    if (!gl) {
      this.gl = null;
      return;
    }
    this.gl = gl;

    // Check half-float render target support for Halton accumulation
    const extColorBuf = gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float');
    this.useAccum = Boolean(extColorBuf);

    // Parallel shader compilation to keep UI responsive
    this.parallelExt = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null;

    this.vao = gl.createVertexArray();
    this.vsMain = this.compileShader(gl.VERTEX_SHADER, VERT_SRC);
    this.fsMain = this.compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
    this.fsCopy = this.compileShader(gl.FRAGMENT_SHADER, COPY_FRAG_SRC);
    if (!this.vsMain || !this.fsMain || !this.fsCopy) return;

    this.prog = gl.createProgram();
    this.copyProg = gl.createProgram();
    if (!this.prog || !this.copyProg) return;

    gl.attachShader(this.prog, this.vsMain);
    gl.attachShader(this.prog, this.fsMain);
    gl.linkProgram(this.prog);

    gl.attachShader(this.copyProg, this.vsMain);
    gl.attachShader(this.copyProg, this.fsCopy);
    gl.linkProgram(this.copyProg);

    this.compiling = true;
    this.createLabelTexture(this.optics);
    this.checkCompiled();
  }

  private compileShader(type: number, source: string): WebGLShader | null {
    const gl = this.gl;
    if (!gl) return null;
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  }

  public checkCompiled(): boolean {
    if (this.ready) return true;
    const gl = this.gl;
    if (!gl || !this.prog || !this.copyProg || !this.compiling) return false;

    if (this.parallelExt) {
      const mainDone = gl.getProgramParameter(this.prog, this.parallelExt.COMPLETION_STATUS_KHR);
      const copyDone = gl.getProgramParameter(this.copyProg, this.parallelExt.COMPLETION_STATUS_KHR);
      if (!mainDone || !copyDone) return false;
    }

    if (!gl.getProgramParameter(this.prog, gl.LINK_STATUS)) {
      console.error('Bottle shader link error:', gl.getProgramInfoLog(this.prog));
      this.compiling = false;
      return false;
    }
    if (!gl.getProgramParameter(this.copyProg, gl.LINK_STATUS)) {
      console.error('Copy shader link error:', gl.getProgramInfoLog(this.copyProg));
      this.compiling = false;
      return false;
    }

    const names = [
      'uResolution',
      'uCenter',
      'uScale',
      'uYaw',
      'uRoll',
      'uFloatY',
      'uCapLift',
      'uCapTilt',
      'uCapPitch',
      'uCapShift',
      'uNight',
      'uAlpha',
      'uJitter',
      'uLiquidAbsorb',
      'uCapColor',
      'uGoldColor',
      'uShadowColor',
      'uLabelTex',
      'uPrevTex',
      'uAccumWeight',
      'uUseAccum',
    ];
    for (const n of names) {
      this.uniforms[n] = gl.getUniformLocation(this.prog, n);
    }
    this.copyTexLoc = gl.getUniformLocation(this.copyProg, 'uTex');

    this.compiling = false;
    this.ready = true;
    this.resetAccumulation();
    return true;
  }

  public setOptics(optics: PerfumeOptics): void {
    this.optics = optics;
    if (this.gl) {
      this.createLabelTexture(optics);
      this.resetAccumulation();
    }
  }

  public refreshLabelFont(): void {
    if (this.gl) {
      this.createLabelTexture(this.optics);
      this.resetAccumulation();
    }
  }

  private createLabelTexture(optics: PerfumeOptics): void {
    const gl = this.gl;
    if (!gl) return;

    const w = 512;
    const h = 384;
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx = off.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = optics.labelColor;

    // Fine ornamental top hairline
    ctx.globalAlpha = 0.55;
    ctx.fillRect(w * 0.34, h * 0.24, w * 0.32, 1.5);

    // Brand wordmark in Aref Ruqaa calligraphy
    ctx.globalAlpha = 1;
    ctx.font = '700 108px "Aref Ruqaa", serif';
    ctx.fillText(optics.labelBrand, w * 0.5, h * 0.44);

    // Fragrance name beneath in clean Arabic Ruq'ah
    ctx.font = '400 54px "Aref Ruqaa", serif';
    ctx.globalAlpha = 0.92;
    ctx.fillText(optics.labelName, w * 0.5, h * 0.67);

    // Subtle bottom hairline + concentration mark
    ctx.globalAlpha = 0.48;
    ctx.fillRect(w * 0.40, h * 0.80, w * 0.20, 1.2);

    if (!this.labelTex) {
      this.labelTex = gl.createTexture();
    }
    gl.bindTexture(gl.TEXTURE_2D, this.labelTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  private ensureRenderTargets(w: number, h: number): void {
    const gl = this.gl;
    if (!gl || !this.useAccum) return;
    if (this.rtWidth === w && this.rtHeight === h && this.rtA && this.rtB) return;

    this.disposeRTs();
    this.rtWidth = w;
    this.rtHeight = h;

    const createRT = () => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      const fbo = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!ok) {
        gl.deleteTexture(tex);
        gl.deleteFramebuffer(fbo);
        return null;
      }
      return { fbo, tex };
    };

    const a = createRT();
    const b = createRT();
    if (!a || !b) {
      if (a) {
        gl.deleteTexture(a.tex);
        gl.deleteFramebuffer(a.fbo);
      }
      if (b) {
        gl.deleteTexture(b.tex);
        gl.deleteFramebuffer(b.fbo);
      }
      this.useAccum = false;
      return;
    }
    this.rtA = a;
    this.rtB = b;
    this.sampleCount = 0;
  }

  private disposeRTs(): void {
    const gl = this.gl;
    if (!gl) return;
    if (this.rtA) {
      gl.deleteTexture(this.rtA.tex);
      gl.deleteFramebuffer(this.rtA.fbo);
      this.rtA = null;
    }
    if (this.rtB) {
      gl.deleteTexture(this.rtB.tex);
      gl.deleteFramebuffer(this.rtB.fbo);
      this.rtB = null;
    }
  }

  public resetAccumulation(): void {
    this.sampleCount = 0;
  }

  public resize(cssW: number, cssH: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.max(1, Math.round(cssW * dpr));
    const ph = Math.max(1, Math.round(cssH * dpr));
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
      this.resetAccumulation();
    }
  }

  /**
   * Renders jittered samples into accumulation buffer (or directly if float FBO unavailable).
   * Returns true if more rest samples remain to be drawn.
   */
  public render(state: BottleRenderState): boolean {
    if (this.destroyed || !this.gl) return false;
    if (!this.ready && !this.checkCompiled()) return true;
    const gl = this.gl;
    if (!this.prog || !this.copyProg || !this.vao) return false;

    const w = this.canvas.width;
    const h = this.canvas.height;
    const dpr = w / Math.max(1, this.canvas.clientWidth || window.innerWidth);

    if (state.moving) {
      this.sampleCount = 0;
    }

    const maxRestSamples = this.useAccum ? 24 : 1;
    if (!state.moving && this.sampleCount >= maxRestSamples) {
      return false;
    }

    this.ensureRenderTargets(w, h);

    // Tight scissor rectangle around bottle + lifted cap + shadow to stay blazingly fast
    const scalePx = state.scalePx * dpr;
    const cx = w * 0.5 + state.centerX * dpr;
    const cy = h * 0.5 - state.centerY * dpr;
    const padX = scalePx * 1.95;
    const padTop = scalePx * (2.65 + state.capLift * 1.1);
    const padBot = scalePx * 2.05;
    const scX = Math.max(0, Math.floor(cx - padX));
    const scY = Math.max(0, Math.floor(cy - padBot));
    const scW = Math.min(w - scX, Math.ceil(padX * 2));
    const scH = Math.min(h - scY, Math.ceil(padTop + padBot));

    const t0 = performance.now();
    const samplesThisFrame = state.moving
      ? this.lastDrawMs > 21
        ? 1
        : 2
      : Math.min(2, maxRestSamples - this.sampleCount);

    gl.bindVertexArray(this.vao);
    gl.useProgram(this.prog);
    gl.viewport(0, 0, w, h);

    gl.uniform2f(this.uniforms.uResolution, w, h);
    gl.uniform2f(this.uniforms.uCenter, cx, cy);
    gl.uniform1f(this.uniforms.uScale, scalePx);
    gl.uniform1f(this.uniforms.uYaw, state.yaw);
    gl.uniform1f(this.uniforms.uRoll, state.roll);
    gl.uniform1f(this.uniforms.uFloatY, state.floatY);
    gl.uniform1f(this.uniforms.uCapLift, state.capLift);
    gl.uniform1f(this.uniforms.uCapTilt, state.capTilt);
    gl.uniform1f(this.uniforms.uCapPitch, state.capPitch);
    gl.uniform1f(this.uniforms.uCapShift, state.capShift);
    gl.uniform1f(this.uniforms.uNight, state.night);
    gl.uniform1f(this.uniforms.uAlpha, state.alpha);
    gl.uniform3f(
      this.uniforms.uLiquidAbsorb,
      this.optics.liquidAbsorb[0],
      this.optics.liquidAbsorb[1],
      this.optics.liquidAbsorb[2]
    );
    gl.uniform3f(
      this.uniforms.uCapColor,
      this.optics.capColor[0],
      this.optics.capColor[1],
      this.optics.capColor[2]
    );
    gl.uniform3f(
      this.uniforms.uGoldColor,
      this.optics.goldColor[0],
      this.optics.goldColor[1],
      this.optics.goldColor[2]
    );
    gl.uniform3f(
      this.uniforms.uShadowColor,
      this.optics.shadowRgb[0] / 255,
      this.optics.shadowRgb[1] / 255,
      this.optics.shadowRgb[2] / 255
    );

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.labelTex);
    gl.uniform1i(this.uniforms.uLabelTex, 0);

    if (this.useAccum && this.rtA && this.rtB) {
      let readRT = this.rtA;
      let writeRT = this.rtB;
      for (let s = 0; s < samplesThisFrame; s++) {
        const idx = this.sampleCount + 1;
        const jx = halton(idx, 2) - 0.5;
        const jy = halton(idx, 3) - 0.5;
        const weight = idx === 1 ? 1.0 : 1.0 / idx;

        gl.bindFramebuffer(gl.FRAMEBUFFER, writeRT.fbo);
        gl.disable(gl.SCISSOR_TEST);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        if (scW > 0 && scH > 0) {
          gl.enable(gl.SCISSOR_TEST);
          gl.scissor(scX, scY, scW, scH);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, readRT.tex);
          gl.uniform1i(this.uniforms.uPrevTex, 1);
          gl.uniform1i(this.uniforms.uUseAccum, idx === 1 ? 0 : 1);
          gl.uniform1f(this.uniforms.uAccumWeight, weight);
          gl.uniform2f(this.uniforms.uJitter, jx, jy);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.disable(gl.SCISSOR_TEST);
        }

        // Swap ping-pong
        const tmp = readRT;
        readRT = writeRT;
        writeRT = tmp;
        this.sampleCount = idx;
      }
      this.rtA = readRT;
      this.rtB = writeRT;

      // Present accumulated texture to default framebuffer
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (scW > 0 && scH > 0) {
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(scX, scY, scW, scH);
        gl.useProgram(this.copyProg);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, readRT.tex);
        gl.uniform1i(this.copyTexLoc, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.disable(gl.SCISSOR_TEST);
      }
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (scW > 0 && scH > 0) {
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(scX, scY, scW, scH);
        gl.uniform1i(this.uniforms.uUseAccum, 0);
        gl.uniform1f(this.uniforms.uAccumWeight, 1.0);
        gl.uniform2f(this.uniforms.uJitter, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.disable(gl.SCISSOR_TEST);
      }
      this.sampleCount = 1;
    }

    this.lastDrawMs = performance.now() - t0;
    return state.moving || this.sampleCount < maxRestSamples;
  }

  public dispose(): void {
    this.destroyed = true;
    const gl = this.gl;
    if (!gl) return;
    this.disposeRTs();
    if (this.labelTex) gl.deleteTexture(this.labelTex);
    if (this.vao) gl.deleteVertexArray(this.vao);
    if (this.prog) gl.deleteProgram(this.prog);
    if (this.copyProg) gl.deleteProgram(this.copyProg);
    if (this.vsMain) gl.deleteShader(this.vsMain);
    if (this.fsMain) gl.deleteShader(this.fsMain);
    if (this.fsCopy) gl.deleteShader(this.fsCopy);
  }
}
