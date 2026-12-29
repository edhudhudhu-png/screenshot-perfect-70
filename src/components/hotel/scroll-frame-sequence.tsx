import { useEffect, useRef } from 'react';

type Frame = { name: string; compressed: Uint8Array; method: number };

function extractFrames(buffer: ArrayBuffer): Frame[] {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder();
  const frames: { number: number; compressed: Uint8Array; method: number }[] = [];
  let offset = 0;

  // Lê somente o índice do ZIP. A descompactação acontece sob demanda,
  // começando pelo primeiro frame, sem bloquear a inicialização da cena.
  while (offset + 30 < view.byteLength && view.getUint32(offset, true) === 0x04034b50) {
    const method = view.getUint16(offset + 8, true);
    const compressedSize = view.getUint32(offset + 18, true);
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const name = decoder.decode(bytes.subarray(nameStart, nameStart + nameLength));
    const dataStart = nameStart + nameLength + extraLength;
    const dataEnd = dataStart + compressedSize;
    const match = name.match(/frame_(\d+)\.jpe?g$/i);

    if (match && dataEnd <= view.byteLength) {
      frames.push({ number: Number(match[1]), compressed: bytes.slice(dataStart, dataEnd), method });
    }

    offset = dataEnd;
  }

  return frames.sort((a, b) => a.number - b.number).map((frame, index) => ({
    name: `frame_${String(index + 1).padStart(3, '0')}.jpg`,
    compressed: frame.compressed,
    method: frame.method,
  }));
}

async function decodeFrame(frame: Frame): Promise<Blob> {
  if (frame.method === 0) return new Blob([frame.compressed], { type: 'image/jpeg' });
  if (frame.method !== 8 || typeof DecompressionStream === 'undefined') {
    throw new Error('Não foi possível descompactar um frame neste navegador.');
  }
  const stream = new Blob([frame.compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Blob([await new Response(stream).arrayBuffer()], { type: 'image/jpeg' });
}

// Onde a porta fica em cada momento da sequência: 0 = borda esquerda do frame, 1 = borda direita.
const FOCUS_TRACK: Array<[number, number]> = [
  [0, 0.62],
  [0.2, 0.66],
  [0.32, 0.7],
  [0.45, 0.62],
  [0.6, 0.5],
  [1, 0.5],
];

function focusFor(progress: number) {
  for (let index = 1; index < FOCUS_TRACK.length; index += 1) {
    const [at, x] = FOCUS_TRACK[index]!;
    if (progress <= at) {
      const [previousAt, previousX] = FOCUS_TRACK[index - 1]!;
      const span = at - previousAt || 1;
      return previousX + (x - previousX) * ((progress - previousAt) / span);
    }
  }
  return FOCUS_TRACK[FOCUS_TRACK.length - 1]![1];
}

export function ScrollFrameSequence() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const scene = canvas?.closest<HTMLElement>('.hero-scroll-scene');
    if (!canvas || !scene) return;

    let cancelled = false;
    let cleanup = () => {};
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const draw = (image: HTMLImageElement, index: number, total: number) => {
      const rect = canvas.getBoundingClientRect();
      const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
      const maxRatio = window.matchMedia('(max-width: 768px), (pointer: coarse)').matches ? (deviceMemory <= 4 ? 1 : 1.25) : 1.75;
      const pixelLimitRatio = Math.sqrt(2_500_000 / Math.max(1, rect.width * rect.height));
      const ratio = Math.min(window.devicePixelRatio || 1, maxRatio, pixelLimitRatio);
      const width = Math.max(1, Math.round(rect.width * ratio));
      const height = Math.max(1, Math.round(rect.height * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const drawWidth = image.naturalWidth * scale;
      const drawHeight = image.naturalHeight * scale;
      // Em telas estreitas o recorte mostra só uma faixa do frame: seguimos a porta para ela ficar no meio.
      const visible = width / drawWidth;
      const focus = visible < 0.6 ? focusFor(total > 1 ? index / (total - 1) : 0) : 0.5;
      const offsetX = Math.max(width - drawWidth, Math.min(0, width / 2 - focus * drawWidth));
      const offsetY = (height - drawHeight) / 2;
      context.clearRect(0, 0, width, height);
      context.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
    };

    const load = async () => {
      const response = await fetch('/Camera_moving_through_hotel_door_c59c9e6e_frames.zip', { cache: 'force-cache' });
      if (!response.ok) throw new Error('Não foi possível carregar a sequência de frames.');

      const chunks: Uint8Array[] = [];
      let totalBytes = 0;
      let pendingBytes = new Uint8Array(0);
      let earlyFirstImage: HTMLImageElement | null = null;
      let earlyFirstImagePromise: Promise<HTMLImageElement> | null = null;

      const imageFromFrame = async (frame: Frame) => {
        const blob = await decodeFrame(frame);
        const url = URL.createObjectURL(blob);
        return new Promise<HTMLImageElement>((resolve, reject) => {
          const image = new Image();
          image.decoding = 'async';
          image.onload = () => {
            URL.revokeObjectURL(url);
            resolve(image);
          };
          image.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error('Falha ao decodificar um frame da animação.'));
          };
          image.src = url;
        });
      };

      // Lê o ZIP em fluxo e revela o primeiro frame assim que seus bytes chegam.
      // O restante do arquivo continua baixando em paralelo para a animação de scroll.
      if (response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (cancelled) {
            await reader.cancel();
            return;
          }
          chunks.push(value);
          totalBytes += value.byteLength;

          const joined = new Uint8Array(pendingBytes.byteLength + value.byteLength);
          joined.set(pendingBytes);
          joined.set(value, pendingBytes.byteLength);
          pendingBytes = joined;

          let consumedBytes = 0;
          while (pendingBytes.byteLength - consumedBytes >= 30) {
            const header = new DataView(
              pendingBytes.buffer,
              pendingBytes.byteOffset + consumedBytes,
              pendingBytes.byteLength - consumedBytes,
            );
            if (header.getUint32(0, true) !== 0x04034b50) break;

            const method = header.getUint16(8, true);
            const compressedSize = header.getUint32(18, true);
            const nameLength = header.getUint16(26, true);
            const extraLength = header.getUint16(28, true);
            const dataStart = consumedBytes + 30 + nameLength + extraLength;
            if (pendingBytes.byteLength < dataStart) break;

            const name = decoder.decode(pendingBytes.subarray(consumedBytes + 30, consumedBytes + 30 + nameLength));
            const dataEnd = dataStart + compressedSize;
            if (pendingBytes.byteLength < dataEnd) break;

            const match = name.match(/frame_(\d+)\.jpe?g$/i);
            if (match && !earlyFirstImagePromise) {
              const frame: Frame = {
                name,
                compressed: pendingBytes.slice(dataStart, dataEnd),
                method,
              };
              earlyFirstImagePromise = imageFromFrame(frame).then(image => {
                earlyFirstImage = image;
                if (!cancelled) draw(image, 0, 1);
                return image;
              });
              earlyFirstImagePromise.catch(error => console.error('[Vila Lamour] Primeiro frame:', error));
            }

            consumedBytes = dataEnd;
          }
          if (consumedBytes > 0) pendingBytes = pendingBytes.slice(consumedBytes);
        }
      } else {
        const buffer = await response.arrayBuffer();
        chunks.push(new Uint8Array(buffer));
        totalBytes = buffer.byteLength;
      }

      if (cancelled) return;
      const archive = new Uint8Array(totalBytes);
      let archiveOffset = 0;
      for (const chunk of chunks) {
        archive.set(chunk, archiveOffset);
        archiveOffset += chunk.byteLength;
      }
      const frames = extractFrames(archive.buffer);
      if (!frames.length) throw new Error('Nenhum frame foi encontrado no arquivo ZIP.');

      if (earlyFirstImagePromise) {
        try {
          await earlyFirstImagePromise;
        } catch {
          earlyFirstImage = null;
        }
      }

      const isSmallScreen = window.matchMedia('(max-width: 768px), (pointer: coarse)').matches;
      const cacheLimit = isSmallScreen ? 5 : 10;
      const prefetchAhead = isSmallScreen ? 1 : 3;
      const imageCache = new Map<number, HTMLImageElement>();
      const pendingImages = new Map<number, Promise<HTMLImageElement>>();
      if (earlyFirstImage) imageCache.set(0, earlyFirstImage);
      let currentFrame = 0;

      const loadImage = (index: number) => {
        const cached = imageCache.get(index);
        if (cached) {
          imageCache.delete(index);
          imageCache.set(index, cached);
          return Promise.resolve(cached);
        }
        const pending = pendingImages.get(index);
        if (pending) return pending;
        const frame = frames[index];
        if (!frame) return Promise.reject(new Error('Frame inexistente.'));
        const promise = imageFromFrame(frame).then(image => {
          imageCache.set(index, image);
          while (imageCache.size > cacheLimit) imageCache.delete(imageCache.keys().next().value as number);
          pendingImages.delete(index);
          return image;
        }).catch(error => {
          pendingImages.delete(index);
          throw error;
        });
        pendingImages.set(index, promise);
        return promise;
      };

      const render = () => {
        const index = Math.max(0, Math.min(frames.length - 1, Math.round(currentFrame)));
        loadImage(index).then(image => {
          if (!cancelled && index === Math.round(currentFrame)) draw(image, index, frames.length);
        }).catch(error => console.error(error));
        for (let ahead = 1; ahead <= prefetchAhead; ahead += 1) {
          if (index + ahead < frames.length) loadImage(index + ahead).catch(() => undefined);
        }
      };

      await loadImage(0).then(image => draw(image, 0, frames.length));
      if (reducedMotion) return;
      for (let index = 1; index < Math.min(prefetchAhead + 1, frames.length); index += 1) {
        loadImage(index).catch(() => undefined);
      }

      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const playhead = { frame: 0 };
      const updateFrame = () => { currentFrame = playhead.frame; render(); };
      const tween = gsap.to(playhead, {
        frame: frames.length - 1,
        ease: 'none',
        onUpdate: updateFrame,
        scrollTrigger: {
          trigger: scene,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });

      const heroContent = scene.querySelector<HTMLElement>('.hero-content');
      const heroBottom = scene.querySelector<HTMLElement>('.hero-bottom');
      const fadeTargets = [heroContent, heroBottom].filter((element): element is HTMLElement => Boolean(element));
      const fadeTween = fadeTargets.length
        ? gsap.to(fadeTargets, {
            autoAlpha: 0,
            y: -42,
            ease: 'none',
            scrollTrigger: {
              trigger: scene,
              start: 'top top',
              end: '+=100',
              scrub: 0.15,
              invalidateOnRefresh: true,
            },
          })
        : null;

      const resize = () => {
        render();
        ScrollTrigger.refresh();
      };
      window.addEventListener('resize', resize, { passive: true });
      const resizeObserver = typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(resize)
        : null;
      resizeObserver?.observe(canvas);
      cleanup = () => {
        window.removeEventListener('resize', resize);
        resizeObserver?.disconnect();
        ScrollTrigger.getAll().filter(trigger => trigger.trigger === scene).forEach(trigger => trigger.kill());
        tween.kill();
        fadeTween?.kill();
      };
      ScrollTrigger.refresh();
    };

    load().catch(error => {
      console.error('[Vila Lamour] Falha na sequência de frames:', error);
      canvas.hidden = false;
    });

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  return <canvas ref={canvasRef} className="hero-frame-canvas" aria-label="Animação cinematográfica da câmera entrando no quarto do hotel" />;
}
