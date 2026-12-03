export interface CompressionResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  compressed: boolean;
  message: string;
}

export async function compressVideoFile(
  file: File,
  onProgress: (progress: number) => void
): Promise<CompressionResult> {
  const originalSize = file.size;
  const TWO_MB = 2 * 1024 * 1024;

  if (originalSize <= TWO_MB) {
    onProgress(100);
    return {
      file,
      originalSize,
      compressedSize: originalSize,
      compressed: false,
      message: `Already < 2MB (${(originalSize / (1024 * 1024)).toFixed(1)} MB) - Ready to Upload`
    };
  }

  onProgress(15);

  try {
    const videoUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.src = videoUrl;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    await new Promise((resolve, reject) => {
      video.onloadedmetadata = () => resolve(true);
      video.onerror = (e) => reject(e);
      setTimeout(() => reject(new Error('Video metadata load timeout')), 12000);
    });

    onProgress(30);

    const duration = video.duration || 10;
    const origWidth = video.videoWidth || 1280;
    const origHeight = video.videoHeight || 720;

    let targetWidth = origWidth;
    let targetHeight = origHeight;
    const maxW = 1280;
    const maxH = 720;

    if (targetWidth > maxW || targetHeight > maxH) {
      const ratio = Math.min(maxW / targetWidth, maxH / targetHeight);
      targetWidth = Math.round(targetWidth * ratio);
      targetHeight = Math.round(targetHeight * ratio);
    }
    targetWidth = targetWidth % 2 === 0 ? targetWidth : targetWidth - 1;
    targetHeight = targetHeight % 2 === 0 ? targetHeight : targetHeight - 1;

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth > 0 ? targetWidth : 1280;
    canvas.height = targetHeight > 0 ? targetHeight : 720;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Canvas context unavailable');
    }

    const stream = canvas.captureStream(30);
    let mimeType = 'video/webm;codecs=vp8';
    if (!MediaRecorder.isTypeSupported(mimeType)) {
      mimeType = 'video/webm';
    }
    if (!MediaRecorder.isTypeSupported(mimeType)) {
      mimeType = '';
    }

    const recordedChunks: Blob[] = [];
    let mediaRecorder: MediaRecorder | null = null;

    if (mimeType) {
      mediaRecorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 800000 // 800 kbps for ~1.5 - 2 MB target
      });
      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunks.push(e.data);
        }
      };
    }

    video.currentTime = 0;
    await video.play().catch(() => {});

    if (mediaRecorder) {
      mediaRecorder.start(100);
    }

    const startTime = performance.now();
    const endTime = duration * 1000;

    await new Promise<void>((resolve) => {
      const drawFrame = () => {
        if (video.ended || video.paused || video.currentTime >= duration) {
          resolve();
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const elapsed = performance.now() - startTime;
        const prog = Math.min(90, 30 + Math.round((elapsed / Math.max(1, endTime)) * 60));
        onProgress(prog);

        requestAnimationFrame(drawFrame);
      };
      requestAnimationFrame(drawFrame);
      video.onended = () => resolve();
      setTimeout(() => resolve(), Math.min(35000, duration * 1000 + 3000));
    });

    video.pause();
    URL.revokeObjectURL(videoUrl);

    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
    }

    await new Promise((r) => setTimeout(r, 500));

    if (recordedChunks.length > 0) {
      const compressedBlob = new Blob(recordedChunks, { type: mimeType || 'video/webm' });
      if (compressedBlob.size > 0 && compressedBlob.size < originalSize) {
        const compressedFile = new File([compressedBlob], file.name.replace(/\.[^/.]+$/, '') + '.webm', {
          type: mimeType || 'video/webm',
          lastModified: Date.now()
        });
        onProgress(100);
        return {
          file: compressedFile,
          originalSize,
          compressedSize: compressedFile.size,
          compressed: true,
          message: `Compressed: ${(originalSize / (1024 * 1024)).toFixed(1)} MB -> ${(compressedFile.size / (1024 * 1024)).toFixed(1)} MB`
        };
      }
    }

    throw new Error('Compression output invalid');
  } catch (err: any) {
    console.warn("Video compression warning, using original:", err);
    onProgress(100);
    return {
      file,
      originalSize,
      compressedSize: originalSize,
      compressed: false,
      message: `Compression failed (${err?.message || 'Error'}) - Uploading original with warning (${(originalSize / (1024 * 1024)).toFixed(1)} MB)`
    };
  }
}
