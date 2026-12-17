document.addEventListener('DOMContentLoaded', () => {
  // Configuration
  const TOTAL_FRAMES = 255;
  const FRAME_PREFIX = 'ezgif-frame-';
  const FRAME_EXT = '.jpg';
  
  // DOM Elements
  const preloader = document.getElementById('preloader');
  const progressBar = document.getElementById('progress-bar');
  const loaderPercentage = document.getElementById('loader-percentage');
  const loaderStatus = document.getElementById('loader-status');
  
  const canvas = document.getElementById('hero-canvas');
  const ctx = canvas.getContext('2d');
  const scrollTrack = document.getElementById('animation-container');
  
  const frameScrubber = document.getElementById('frame-scrubber');
  const currentFrameDisplay = document.getElementById('current-frame-num');
  const playPauseBtn = document.getElementById('play-pause-btn');
  const playIcon = document.getElementById('play-icon');
  const playText = document.getElementById('play-text');
  const replayBtn = document.getElementById('replay-btn');
  
  const storyCards = document.querySelectorAll('.story-card');
  const chipBtns = document.querySelectorAll('.chip-btn');
  const heroHeader = document.getElementById('scroll-hero-header');

  // App State
  const images = [];
  let loadedCount = 0;
  let currentFrameIndex = 1;
  let targetFrameIndex = 1;
  let isAutoPlaying = false;
  let autoPlayInterval = null;

  // Helper: Format frame filename (e.g. 1 -> ezgif-frame-001.jpg)
  function getFrameSrc(index) {
    const padded = String(index).padStart(3, '0');
    return `${FRAME_PREFIX}${padded}${FRAME_EXT}`;
  }

  // Preload all 255 images
  function preloadImages() {
    return new Promise((resolve) => {
      for (let i = 1; i <= TOTAL_FRAMES; i++) {
        const img = new Image();
        img.src = getFrameSrc(i);
        
        const onComplete = () => {
          loadedCount++;
          const percent = Math.floor((loadedCount / TOTAL_FRAMES) * 100);
          progressBar.style.width = `${percent}%`;
          loaderPercentage.textContent = `${percent}%`;
          loaderStatus.textContent = `Preloading High-Res Frames (${loadedCount} / ${TOTAL_FRAMES})...`;
          
          if (loadedCount === TOTAL_FRAMES) {
            setTimeout(() => {
              preloader.classList.add('hidden');
              resolve();
            }, 300);
          }
        };

        img.onload = onComplete;
        img.onerror = () => {
          console.warn(`Failed to load frame ${i}, retrying...`);
          onComplete();
        };

        images[i] = img;
      }
    });
  }

  // Handle Canvas Resizing & Aspect Ratio Preserving Fit
  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    renderFrame(Math.round(currentFrameIndex));
  }

  // Render a specific frame onto the canvas
  function renderFrame(index) {
    const frameIndex = Math.max(1, Math.min(TOTAL_FRAMES, index));
    const img = images[frameIndex];

    if (!img || !img.complete || img.naturalWidth === 0) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    const imgWidth = img.naturalWidth;
    const imgHeight = img.naturalHeight;

    // Calculate aspect ratio fit (contain)
    const scale = Math.min(canvasWidth / imgWidth, canvasHeight / imgHeight);
    const drawWidth = imgWidth * scale;
    const drawHeight = imgHeight * scale;
    const offsetX = (canvasWidth - drawWidth) / 2;
    const offsetY = (canvasHeight - drawHeight) / 2;

    ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
    updateUI(frameIndex);
  }

  // Update UI Elements (Scrubber, Text Overlay, Counter)
  function updateUI(frameIndex) {
    const paddedNum = String(frameIndex).padStart(3, '0');
    if (currentFrameDisplay) currentFrameDisplay.textContent = paddedNum;
    if (frameScrubber) frameScrubber.value = frameIndex;

    // Fade top hero header when scrolling through the first 30% of scroll animation section
    if (heroHeader) {
      const progress = (frameIndex - 1) / (TOTAL_FRAMES - 1);
      const FADE_LIMIT = 0.30;
      if (progress <= FADE_LIMIT) {
        const fadeFactor = progress / FADE_LIMIT;
        const opacity = Math.max(0, 1 - fadeFactor);
        const translateY = -fadeFactor * 25;
        heroHeader.style.opacity = opacity;
        heroHeader.style.transform = `translate(-50%, ${translateY}px)`;
        heroHeader.style.pointerEvents = opacity > 0.05 ? 'auto' : 'none';
      } else {
        heroHeader.style.opacity = '0';
        heroHeader.style.transform = 'translate(-50%, -25px)';
        heroHeader.style.pointerEvents = 'none';
      }
    }

    // Update floating story cards visibility
    storyCards.forEach((card) => {
      const start = parseInt(card.getAttribute('data-frame-start'), 10);
      const end = parseInt(card.getAttribute('data-frame-end'), 10);

      if (frameIndex >= start && frameIndex <= end) {
        card.classList.add('active');
      } else {
        card.classList.remove('active');
      }
    });
  }

  // Calculate target frame from viewport scroll position
  function calculateTargetFrame() {
    if (isAutoPlaying) return;

    const trackRect = scrollTrack.getBoundingClientRect();
    const trackHeight = scrollTrack.offsetHeight - window.innerHeight;
    const scrollProgress = Math.max(0, Math.min(1, -trackRect.top / trackHeight));

    targetFrameIndex = Math.max(1, Math.min(TOTAL_FRAMES, Math.round(scrollProgress * (TOTAL_FRAMES - 1) + 1)));
  }

  // Smooth Render Loop (Lerp interpolation)
  function renderLoop() {
    if (Math.abs(targetFrameIndex - currentFrameIndex) > 0.01) {
      currentFrameIndex += (targetFrameIndex - currentFrameIndex) * 0.18;
      renderFrame(Math.round(currentFrameIndex));
    }
    requestAnimationFrame(renderLoop);
  }

  // Auto Play Control
  function startAutoPlay() {
    if (isAutoPlaying) return;
    isAutoPlaying = true;
    if (playIcon) playIcon.textContent = '⏸';
    if (playText) playText.textContent = 'Pause';
    autoPlayInterval = setInterval(() => {
      targetFrameIndex = targetFrameIndex >= TOTAL_FRAMES ? 1 : targetFrameIndex + 1;
    }, 40); // ~25 fps smooth playback
  }

  function stopAutoPlay() {
    isAutoPlaying = false;
    if (playIcon) playIcon.textContent = '▶';
    if (playText) playText.textContent = 'Auto Play';
    if (autoPlayInterval) clearInterval(autoPlayInterval);
  }

  function toggleAutoPlay() {
    if (isAutoPlaying) {
      stopAutoPlay();
    } else {
      startAutoPlay();
    }
  }

  // Jump to specific frame smoothly
  function jumpToFrame(frameNum) {
    targetFrameIndex = frameNum;
    
    // Calculate scroll offset to match jump
    const trackHeight = scrollTrack.offsetHeight - window.innerHeight;
    const progress = (frameNum - 1) / (TOTAL_FRAMES - 1);
    const scrollY = scrollTrack.offsetTop + (progress * trackHeight);
    
    window.scrollTo({
      top: scrollY,
      behavior: 'smooth'
    });
  }

  // Event Listeners
  window.addEventListener('scroll', calculateTargetFrame, { passive: true });
  window.addEventListener('resize', resizeCanvas);

  if (frameScrubber) {
    frameScrubber.addEventListener('input', (e) => {
      jumpToFrame(parseInt(e.target.value, 10));
    });
  }

  if (playPauseBtn) {
    playPauseBtn.addEventListener('click', toggleAutoPlay);
  }
  
  if (replayBtn) {
    replayBtn.addEventListener('click', () => jumpToFrame(1));
  }

  chipBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetFrame = parseInt(btn.getAttribute('data-jump'), 10);
      jumpToFrame(targetFrame);
    });
  });

  // Initialize
  preloadImages().then(() => {
    resizeCanvas();
    renderLoop();
    startAutoPlay(); // Automatically start animation play on site load
  });
});
