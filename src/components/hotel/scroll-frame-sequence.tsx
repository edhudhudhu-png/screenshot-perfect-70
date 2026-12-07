import { useEffect, useRef } from 'react';

type Frame = { name: string; blob: Blob };

async function extractFrames(buffer: ArrayBuffer): Promise<Frame[]> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder();
  const frames: { number: number; blob: Blob }[] = [];
  let offset = 0;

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
      const compressed = bytes.slice(dataStart, dataEnd);
      let imageBytes: BlobPart = compressed;
      if (method === 8) {
        if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador não oferece suporte à descompactação dos frames.');
        const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        imageBytes = await new Response(stream).arrayBuffer();
      } else if (method !== 0) {
        throw new Error(`Método de compactação não suportado: ${method}`);
      }
      frames.push({ number: Number(match[1]), blob: new Blob([imageBytes], { type: 'image/jpeg' }) });
    }

    offset = dataEnd;
  }

  return frames.sort((a, b) => a.number - b.number).map((frame, index) => ({
    name: `frame_${String(index + 1).padStart(3, '0')}.jpg`,
    blob: frame.blob,
  }));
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
    if (reducedMotion) {
      canvas.hidden = true;
      return;
    }

    const draw = (image: HTMLImageElement) => {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(rect.width * ratio));
      const height = Math.max(1, Math.round(rect.height * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const drawWidth = image.naturalWidth * scale;
      const drawHeight = image.naturalHeight * scale;
      context.clearRect(0, 0, width, height);
      context.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
    };

    const load = async () => {
      const response = await fetch('/Camera_moving_through_hotel_door_c59c9e6e_frames.zip');
      if (!response.ok) throw new Error('Não foi possível carregar a sequência de frames.');
      const frames = await extractFrames(await response.arrayBuffer());
      if (!frames.length) throw new Error('Nenhum frame foi encontrado no arquivo ZIP.');

      const images = await Promise.all(frames.map(({ blob }) => new Promise<HTMLImageElement>((resolve, reject) => {
        const url = URL.createObjectURL(blob);
        const image = new Image();
        image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
        image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Falha ao decodificar um frame da animação.')); };
        image.src = url;
      })));
      if (cancelled) return;

      canvas.hidden = false;
      draw(images[0]);
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const playhead = { frame: 0 };
      const render = () => draw(images[Math.round(playhead.frame)] ?? images[0]);
      const tween = gsap.to(playhead, {
        frame: images.length - 1,
        ease: 'none',
        onUpdate: render,
        scrollTrigger: {
          trigger: scene,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.65,
          invalidateOnRefresh: true,
        },
      });

      const resize = () => { render(); ScrollTrigger.refresh(); };
      window.addEventListener('resize', resize, { passive: true });
      cleanup = () => {
        window.removeEventListener('resize', resize);
        tween.scrollTrigger?.kill();
        tween.kill();
      };
      ScrollTrigger.refresh();
    };

    load().catch(error => {
      console.error('[Vila Lamour] Falha na sequência de frames:', error);
      canvas.hidden = true;
    });

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  return <canvas ref={canvasRef} className="hero-frame-canvas" aria-label="Animação cinematográfica da câmera entrando no quarto do hotel" hidden />;
}
