export const SHADERS = {
  plasmaCore: {
    vertex: /* glsl */ `
      uniform float uTime;
      uniform float uExpand;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        float wave = sin(position.x * 8.0 + uTime * 3.0)
                   * cos(position.y * 8.0 - uTime * 2.5)
                   * sin(position.z * 8.0 + uTime * 2.0);
        float wave2 = cos(position.x * 14.0 - uTime * 4.2) * sin(position.z * 14.0 + uTime * 3.6);
        vec3 displaced = position + normal * (wave * 0.7 + wave2 * 0.3) * (0.012 + uExpand * 0.026);

        vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
        vViewPos = -mvPosition.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragment: /* glsl */ `
      uniform float uTime;
      uniform float uExpand;
      uniform vec3 uColor;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.2);

        vec3 q = vLocalPos * 6.5 + vec3(uTime * 0.8, -uTime * 0.6, uTime * 0.7);
        float n1 = noise(q);
        float n2 = noise(q * 2.1 - vec3(uTime * 1.1));
        float plasma = smoothstep(0.25, 0.85, n1 * 0.65 + n2 * 0.35);

        vec3 base = mix(uColor * 0.55, uColor * 1.95, plasma);
        vec3 hotEdge = mix(base, vec3(1.0), clamp(fresnel * (0.65 + uExpand * 0.45), 0.0, 1.0));
        float boost = 1.2 + uExpand * 0.9;

        gl_FragColor = vec4(hotEdge * boost, 1.0);
      }
    `
  },

  plasmaOuter: {
    vertex: /* glsl */ `
      uniform float uTime;
      uniform float uExpand;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        float ripple = sin(position.y * 10.0 + uTime * 4.0) * cos(position.x * 10.0 - uTime * 3.0);
        vec3 displaced = position + normal * ripple * (0.006 + uExpand * 0.015);
        vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
        vViewPos = -mvPosition.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragment: /* glsl */ `
      uniform float uTime;
      uniform float uExpand;
      uniform vec3 uColor;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewPos);
        float fresnel = pow(1.0 - abs(dot(N, V)), 2.8);
        float bands = sin(vLocalPos.y * 18.0 - uTime * 5.0 + sin(vLocalPos.x * 12.0 + uTime * 3.0)) * 0.5 + 0.5;
        float alpha = fresnel * (0.35 + bands * 0.45) * (0.45 + uExpand * 0.55);
        if (alpha < 0.01) discard;

        vec3 col = mix(uColor, vec3(1.0), fresnel * 0.45);
        gl_FragColor = vec4(col * (1.3 + uExpand * 0.8), alpha);
      }
    `
  },

  shockwave: {
    vertex: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragment: /* glsl */ `
      uniform float uProgress;
      uniform float uPower;
      uniform vec3 uColor;
      varying vec2 vUv;

      void main() {
        float dist = length(vUv - 0.5) * 2.0;
        float radius = mix(0.14, 0.96, uProgress);

        float front = smoothstep(radius - 0.04, radius, dist) * (1.0 - smoothstep(radius, radius + 0.025, dist));
        float trail = smoothstep(radius - 0.24, radius, dist) * (1.0 - smoothstep(radius, radius + 0.01, dist)) * 0.4;
        float fade = pow(max(1.0 - uProgress, 0.0), 1.6);

        float alpha = (front + trail) * fade;
        if (alpha < 0.005) discard;

        vec3 col = mix(uColor, vec3(1.0), front * 0.6);
        gl_FragColor = vec4(col * (1.4 * uPower), alpha);
      }
    `
  },

  lightCone: {
    vertex: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragment: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewPos);

        float edgeSoftness = pow(abs(dot(N, V)), 1.9);
        float verticalFade = smoothstep(0.0, 0.42, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
        float dust = 0.82 + 0.18 * sin(vUv.y * 22.0 - uTime * 1.4 + sin(vUv.x * 18.0 + uTime * 0.6));

        float alpha = edgeSoftness * verticalFade * dust * uOpacity;
        if (alpha < 0.002) discard;

        gl_FragColor = vec4(uColor, alpha);
      }
    `
  },

  gpuParticles: {
    vertex: /* glsl */ `
      attribute float aRadius;
      attribute float aAngle;
      attribute float aHeight;
      attribute float aSpeed;
      attribute float aSize;

      uniform float uTime;
      uniform float uCharge;
      uniform float uOverdrive;
      uniform float uAudioBass;
      uniform float uCoreY;
      uniform float uPixelRatio;

      varying float vAlpha;

      void main() {
        float angle = aAngle + uTime * aSpeed * (1.0 + uCharge * 2.5 + uOverdrive * 4.0 + uAudioBass * 1.8);
        float pull = 1.0 - uCharge * 0.58;
        float burst = 1.0 + uOverdrive * 0.75 * sin(uTime * 3.0 + aAngle) + uAudioBass * 0.28;
        float r = aRadius * pull * burst;

        float y = mix(aHeight, uCoreY, uCharge * 0.55) + sin(uTime * 1.2 + aAngle * 2.0) * 0.12;
        vec3 pos = vec3(cos(angle) * r, y, sin(angle) * r);

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = aSize * uPixelRatio * (1.0 + uOverdrive * 0.6 + uAudioBass * 0.5) * (18.0 / max(-mvPosition.z, 1.0));
        vAlpha = 0.28 + uCharge * 0.35 + uOverdrive * 0.45 + uAudioBass * 0.35;
      }
    `,
    fragment: /* glsl */ `
      uniform vec3 uColor;
      varying float vAlpha;

      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float soft = smoothstep(0.5, 0.08, d);
        gl_FragColor = vec4(uColor * 1.35, soft * vAlpha);
      }
    `
  },

  holoRing: {
    vertex: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragment: /* glsl */ `
      uniform float uTime;
      uniform float uCharge;
      uniform vec3 uColor;
      uniform float uSpectrum[32];
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float dist = length(p);
        float angle = atan(p.y, p.x);

        float ring1 = smoothstep(0.62, 0.635, dist) * (1.0 - smoothstep(0.645, 0.66, dist));
        float ticks = step(0.45, sin(angle * 24.0 + uTime * 0.4)) * ring1 * 0.65;

        float ring2 = smoothstep(0.76, 0.775, dist) * (1.0 - smoothstep(0.79, 0.805, dist));
        float normAngle = (angle + 3.14159265) / 6.2831853;
        float chargeArc = step(normAngle, max(uCharge, 0.02)) * ring2;

        // 32-band FFT audio spectrum ring
        float sector = floor(normAngle * 32.0);
        int idx = int(clamp(sector, 0.0, 31.0));
        float specVal = uSpectrum[idx];
        float barMask = step(0.25, fract(normAngle * 32.0)) * (1.0 - step(0.75, fract(normAngle * 32.0)));
        float specOuter = 0.82 + specVal * 0.16;
        float specRing = smoothstep(0.815, 0.822, dist) * (1.0 - smoothstep(specOuter, specOuter + 0.012, dist)) * barMask;

        float alpha = ticks + chargeArc * 0.9 + ring2 * 0.14 + specRing * (0.4 + specVal * 0.8);
        if (alpha < 0.01) discard;

        gl_FragColor = vec4(uColor * 1.45, alpha * 0.78);
      }
    `
  },

  volumetricArc: {
    vertex: /* glsl */ `
      uniform float uTime;
      uniform float uPower;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float wave = sin(uv.y * 18.0 + uTime * 28.0) * cos(uv.y * 9.0 - uTime * 19.0);
        float envelope = sin(uv.y * 3.14159265);
        pos.x += wave * envelope * (0.04 + uPower * 0.06);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragment: /* glsl */ `
      uniform vec3 uColor;
      uniform float uPower;
      varying vec2 vUv;
      void main() {
        float core = 1.0 - abs(vUv.x - 0.5) * 2.0;
        core = pow(max(core, 0.0), 2.2);
        float ends = sin(vUv.y * 3.14159265);
        float alpha = core * ends * (0.55 + uPower * 0.45);
        if (alpha < 0.01) discard;
        vec3 col = mix(uColor, vec3(1.0), core * 0.65);
        gl_FragColor = vec4(col * (1.5 + uPower), alpha);
      }
    `
  },

  cinematicPost: {
    uniforms: {
      tDiffuse: { value: null },
      uImpulse: { value: 0.0 }
    },
    vertex: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragment: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float uImpulse;
      varying vec2 vUv;

      void main() {
        vec2 dir = vUv - 0.5;
        float dist = length(dir);
        vec2 offset = dir * uImpulse * 0.012 * dist;

        float r = texture2D(tDiffuse, vUv + offset).r;
        float g = texture2D(tDiffuse, vUv).g;
        float b = texture2D(tDiffuse, vUv - offset).b;
        vec3 col = vec3(r, g, b);

        float vignette = smoothstep(0.95, 0.35, dist);
        col *= mix(0.84, 1.0, vignette);

        gl_FragColor = vec4(col, 1.0);
      }
    `
  }
};
