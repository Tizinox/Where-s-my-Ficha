/**
 * store/app/mediaCropper.js
 * Submódulo de recorte de imágenes (Cropper.js), encuadre CSS de GIFs y caché LRU de Blob Object URLs.
 */

import { parseMediaUrl, fetchImageAsFileFromUrl } from '@core/media/mediaUrlEngine.js';
import { inferImageMime, isAnimatedImageFile } from '@core/media/imageCompressor.js';
import { isMediaGifUrl, isMediaWebpUrl, isMediaJpegUrl } from '@core/db/mediaBlobStore.ts';
import { computeWikiCoverTargetAspect } from '@features/settings/headerLayoutMath.ts';

let _cropperModulePromise = null;
async function loadCropperModule() {
  if (!_cropperModulePromise) {
    _cropperModulePromise = Promise.all([
      import('cropperjs'),
      import('cropperjs/dist/cropper.css'),
    ]).then(([mod]) => mod.default || mod);
  }
  return _cropperModulePromise;
}

export function createCropperMethods() {
  return {
    // ── Image Cropper State ─────────────────────────────────
    showCropper: false,
    cropperInstance: null,
    cropperTargetType: null, // 'avatar' | 'banner' | 'icon' | 'gallery' | 'weapon' | 'skill'
    cropperTargetCharId: null,
    cropperIsGif: false,
    cropperRawDataUrl: null,
    cropperIsFreshSource: false,
    cropperAspectRatioMode: 'horizontal', // 'horizontal' | 'vertical' | 'tall' | 'square' | 'free' | 'header' | 'banner'
    cropperLiveAspectRatio: 5,
    cropperLiveDimensionLabel: '',
    scaleX: 1,
    scaleY: 1,

    // ── Multi-Image Selector Modal State (ArtStation, Pixiv, Are.na, etc.) ──
    showMultiImagePicker: false,
    multiImagePickerData: {
      platform: '',
      platformName: '',
      title: '',
      author: '',
      images: [], // [{ url, label, isOriginal }]
      targetType: null,
      targetCharId: null
    },
    isAnalyzingMediaUrl: false,

    async urlToFile(url, filename = 'image.png') {
      if (!url || typeof url !== 'string') return null;
      
      // Si ya es data URL o blob local en memoria, leer directamente
      if (url.startsWith('data:') || url.startsWith('blob:')) {
        try {
          const res = await fetch(url);
          const blob = await res.blob();
          let mime = blob.type || 'image/png';
          if (blob.type === 'image/gif' || isMediaGifUrl(url)) {
            mime = 'image/gif';
            filename = 'image.gif';
          } else if (blob.type === 'image/webp' || isMediaWebpUrl(url)) {
            mime = 'image/webp';
            filename = 'image.webp';
          } else if (blob.type === 'image/jpeg' || isMediaJpegUrl(url)) {
            mime = 'image/jpeg';
            filename = 'image.jpg';
          }
          return new File([blob], filename, { type: mime });
        } catch (err) {
          console.error('[mediaCropper] Error convirtiendo data/blob URL a File:', err);
          return null;
        }
      }

      // Si es URL externa de internet, usar el motor con bypass CORS y edge proxy sin referer
      try {
        return await fetchImageAsFileFromUrl(url);
      } catch (err) {
        console.error('[mediaCropper] Error descargando imagen externa:', err);
        return null;
      }
    },

    /**
     * Entrada unificada inteligente para URLs de imágenes o galerías externas.
     * Si la publicación contiene múltiples imágenes (ArtStation, Pixiv, Are.na, Behance, etc.),
     * abre el selector visual interactivo. Si solo tiene 1, la manda directo al Cropper.
     */
    async openMediaUrl(rawUrl, targetType, targetCharId = null) {
      if (!rawUrl || typeof rawUrl !== 'string' || !rawUrl.trim()) return;
      const url = rawUrl.trim();

      this.isAnalyzingMediaUrl = true;
      const loadingToastId = window.Alpine?.store('app')?.toast?.('Analizando enlace y resolviendo calidad...', 'info', 10000);

      try {
        const parsed = await parseMediaUrl(url);

        if (!parsed || !parsed.images || parsed.images.length === 0) {
          if (loadingToastId) {
            window.Alpine?.store('app')?.dismissToast?.(loadingToastId);
          }
          window.Alpine?.store('app')?.toast?.(
            'No se pudo extraer una imagen del enlace. Si la página tiene protección antibot (como ArtStation), haz clic derecho sobre la imagen, selecciona "Copiar dirección de imagen" y pega ese enlace directo.',
            'warning',
            7000
          );
          return;
        }

        // Si contiene más de 1 imagen / resolución para seleccionar:
        if (parsed.images.length > 1) {
          if (loadingToastId) {
            window.Alpine?.store('app')?.dismissToast?.(loadingToastId);
          }
          this.multiImagePickerData = {
            platform: parsed.platform,
            platformName: parsed.platformName,
            title: parsed.title || 'Galería de Medios',
            author: parsed.author || '',
            images: parsed.images,
            targetType,
            targetCharId,
            originalUrl: url
          };
          this.showMultiImagePicker = true;
          if (window.lucide?.createIcons) {
            setTimeout(() => window.lucide.createIcons(), 30);
          }
          return;
        }

        // Si solo tiene 1 imagen (o directa):
        const targetImgUrl = parsed.images[0].url;
        await this.openCropper(targetImgUrl, targetType, targetCharId);
      } catch (err) {
        console.error('[mediaCropper] Error al analizar URL:', err);
        window.Alpine?.store('app')?.toast?.('Error al procesar el enlace.', 'error');
      } finally {
        this.isAnalyzingMediaUrl = false;
        if (loadingToastId) {
          window.Alpine?.store('app')?.dismissToast?.(loadingToastId);
        }
      }
    },

    closeMultiImagePicker() {
      this.showMultiImagePicker = false;
      this.multiImagePickerData = {
        platform: '',
        platformName: '',
        title: '',
        author: '',
        images: [],
        targetType: null,
        targetCharId: null
      };
    },

    async selectMultiImage(imageItem) {
      if (!imageItem || !imageItem.url) return;
      const targetType = this.multiImagePickerData.targetType;
      const targetCharId = this.multiImagePickerData.targetCharId;
      const url = imageItem.url;

      this.closeMultiImagePicker();
      window.Alpine?.store('app')?.toast?.('Descargando imagen seleccionada...', 'info');
      await this.openCropper(url, targetType, targetCharId);
    },

    async openCropper(fileOrUrl, targetType, targetCharId = null, options = null) {
      if (!fileOrUrl) return;

      const isFreshUpload = Boolean(options?.isFreshUpload ?? (typeof fileOrUrl !== 'string'));
      let file = fileOrUrl;
      if (typeof fileOrUrl === 'string') {
        file = await this.urlToFile(fileOrUrl);
        if (!file) {
          window.Alpine?.store('app')?.toast?.(
            'No se pudo descargar la imagen seleccionada. El servidor de origen bloqueó la descarga o el enlace ha caducado.',
            'error',
            5000
          );
          return;
        }
      }

      // Garantizar MIME válido si Windows/navegador entrega file.type vacío (común en .webp/.gif)
      if (!file.type || !file.type.startsWith('image/')) {
        const inferred = inferImageMime(file);
        if (inferred) {
          file = new File([file], file.name || 'image', { type: inferred });
        }
      }

      const isAnimated = await isAnimatedImageFile(file);

      // Si el GIF o WebP animado supera 10MB, mostrar advertencia no bloqueante de consumo de rendimiento
      if (isAnimated && file.size > 10 * 1024 * 1024) {
        const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
        this.triggerGifWeightWarning(sizeMB, () => {
          this._loadCropperFile(file, targetType, targetCharId, isAnimated, isFreshUpload);
        });
        return;
      }

      this._loadCropperFile(file, targetType, targetCharId, isAnimated, isFreshUpload);
    },

    _measureLiveWikiCoverAspect() {
      const settingsStore = window.Alpine?.store('settings');
      const heroShell =
        document.querySelector('[data-masthead-hero-shell]') ||
        document.querySelector('.fandom-community-banner-content');
      const rect = heroShell?.getBoundingClientRect?.();
      return computeWikiCoverTargetAspect({
        stageWidth: rect?.width || 0,
        stageHeight: rect?.height || 0,
        heroHeight: settingsStore?.wikiHeroHeight || 136,
        viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 1280,
      });
    },

    _loadCropperFile(file, targetType, targetCharId, isGif, isFreshUpload = false) {
      const reader = new FileReader();
      reader.onload = (e) => {
        this.showCropper = true;
        this.cropperTargetType = targetType;
        this.cropperTargetCharId = targetCharId;
        this.cropperIsGif = isGif;
        this.cropperRawDataUrl = e.target.result;
        this.cropperIsFreshSource = Boolean(isFreshUpload);
        this.scaleX = 1;
        this.scaleY = 1;

        if (targetType === 'wiki_cover') {
          const live = this._measureLiveWikiCoverAspect();
          this.cropperLiveAspectRatio = live.ratio;
          this.cropperLiveDimensionLabel = live.label;
        } else {
          this.cropperLiveAspectRatio = 5;
          this.cropperLiveDimensionLabel = '';
        }

        // Inspeccionar dimensiones naturales de la imagen para sugerir orientación
        const imgProbe = new Image();
        imgProbe.onload = () => {
          let initialOrientation = 'horizontal';
          if (targetType === 'weapon') {
            const charStore = window.Alpine?.store('characters');
            const w = charStore?.active?.weapons?.find(item => item.id === targetCharId);
            if (w && w.imageOrientation) {
              initialOrientation = w.imageOrientation;
            } else if (imgProbe.naturalHeight > imgProbe.naturalWidth * 1.15) {
              initialOrientation = 'vertical';
            }
          } else if (targetType === 'wiki_cover') {
            initialOrientation = 'header';
          } else if (targetType === 'custom_emoji') {
            initialOrientation = 'square';
          } else if (targetType === 'tierlist_guest') {
            const tierlistStore = window.Alpine?.store('tierlist');
            const activeRatio = tierlistStore?.tokenAspectRatio || 'square';
            if (activeRatio === 'landscape') initialOrientation = 'standard';
            else if (activeRatio === 'portrait') initialOrientation = 'vertical';
            else if (activeRatio === 'wide') initialOrientation = 'horizontal';
            else if (activeRatio === 'auto') initialOrientation = 'free';
            else initialOrientation = 'square';
          }
          this.cropperAspectRatioMode = initialOrientation;

          const initCropper = async () => {
            const image = document.getElementById('cropper-image');
            if (!image || !this.showCropper) return;

            image.src = e.target.result;
            if (this.cropperInstance) {
              this.cropperInstance.destroy();
              this.cropperInstance = null;
            }

            // Aspect ratio según tipo de destino
            let aspectRatio = NaN;
            if (targetType === 'avatar') {
              aspectRatio = 3 / 4; // 3:4 Vertical Retrato para Avatar
            } else if (targetType === 'custom_emoji') {
              aspectRatio = (!isGif && this.cropperAspectRatioMode === 'free') ? NaN : 1;
            } else if (targetType === 'icon' || targetType === 'tierlist_icon' || targetType === 'folder_icon' || targetType === 'favicon' || targetType === 'custom_tab_icon' || targetType === 'wiki_emblem') {
              aspectRatio = 1; // 1:1 Cuadrado
            } else if (targetType === 'wiki_cover') {
              if (this.cropperAspectRatioMode === 'banner') aspectRatio = 5 / 1;
              else if (this.cropperAspectRatioMode === 'free') aspectRatio = NaN;
              else {
                aspectRatio = this.cropperLiveAspectRatio || (5 / 1);
                this.cropperAspectRatioMode = 'header';
              }
            } else if (targetType === 'tierlist_guest') {
              if (this.cropperAspectRatioMode === 'standard') aspectRatio = 4 / 3;
              else if (this.cropperAspectRatioMode === 'vertical') aspectRatio = 3 / 4;
              else if (this.cropperAspectRatioMode === 'horizontal') aspectRatio = 16 / 9;
              else if (this.cropperAspectRatioMode === 'free') aspectRatio = NaN;
              else aspectRatio = 1;
            } else if (targetType === 'banner') {
              aspectRatio = 16 / 5; // 16:5 Banner Panorámico Horizontal
            } else if (targetType === 'bg_dashboard' || targetType === 'bg_tierlist' || targetType === 'bg_character') {
              if (this.cropperAspectRatioMode === 'ultrawide') {
                aspectRatio = 21 / 9;
              } else if (this.cropperAspectRatioMode === 'standard') {
                aspectRatio = 4 / 3;
              } else if (this.cropperAspectRatioMode === 'free') {
                aspectRatio = NaN;
              } else {
                aspectRatio = 16 / 9;
                this.cropperAspectRatioMode = 'horizontal';
              }
            } else if (targetType === 'weapon') {
              if (this.cropperAspectRatioMode === 'vertical') {
                aspectRatio = 3 / 4;
              } else if (this.cropperAspectRatioMode === 'tall') {
                aspectRatio = 9 / 16;
              } else if (this.cropperAspectRatioMode === 'square') {
                aspectRatio = 1;
              } else if (this.cropperAspectRatioMode === 'free') {
                aspectRatio = NaN;
              } else {
                aspectRatio = 16 / 9;
                this.cropperAspectRatioMode = 'horizontal';
              }
            } else if (targetType === 'skill' || targetType === 'custom_field') {
              aspectRatio = 16 / 9;
            }

            try {
              const CropperClass = await loadCropperModule();
              if (!this.showCropper) return;
              this.cropperInstance = new CropperClass(image, {
                viewMode: 1,
                dragMode: 'move',
                aspectRatio,
                autoCropArea: (targetType === 'tierlist_guest' && this.cropperAspectRatioMode === 'free') ? 1 : 0.94,
                background: false,
                responsive: true,
                minContainerWidth: 320,
                minContainerHeight: 320,
                restore: false,
                guides: true,
                center: true,
                highlight: false,
                cropBoxMovable: true,
                cropBoxResizable: true,
                toggleDragModeOnDblclick: false,
              });
              if (window.lucide?.createIcons) {
                setTimeout(() => window.lucide.createIcons(), 30);
              }
            } catch (err) {
              console.error('[mediaCropper] Error al inicializar Cropper:', err);
            }
          };

          // Esperar a que Alpine haga visible el modal y calcule su tamaño real antes de montar Cropper.js
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              setTimeout(initCropper, 60);
            });
          });
        };
        imgProbe.onerror = () => {
          this.cancelCropper();
          window.Alpine?.store('app')?.toast?.('No se pudo cargar la imagen seleccionada. Verifica que el archivo no esté dañado.', 'error');
        };
        imgProbe.src = e.target.result;
      };
      reader.readAsDataURL(file);
    },

    setCropperAspectRatio(mode) {
      this.cropperAspectRatioMode = mode;
      if (!this.cropperInstance) return;
      let ratio = NaN;
      if (mode === 'horizontal') ratio = 16 / 9;
      else if (mode === 'header') ratio = this.cropperTargetType === 'wiki_cover' ? (this.cropperLiveAspectRatio || 5) : 5 / 1;
      else if (mode === 'banner') ratio = this.cropperTargetType === 'wiki_cover' ? 5 / 1 : 16 / 5;
      else if (mode === 'ultrawide') ratio = 21 / 9;
      else if (mode === 'standard') ratio = 4 / 3;
      else if (mode === 'vertical') ratio = 3 / 4;
      else if (mode === 'tall') ratio = 9 / 16;
      else if (mode === 'square') ratio = 1;
      else if (mode === 'free') ratio = NaN;
      this.cropperInstance.setAspectRatio(ratio);
    },

    cropperReset() {
      if (!this.cropperInstance) return;
      this.scaleX = 1;
      this.scaleY = 1;
      this.cropperInstance.reset();
    },

    cancelCropper() {
      this.showCropper = false;
      this.cropperIsGif = false;
      this.cropperRawDataUrl = null;
      this.cropperIsFreshSource = false;
      this.cropperLiveDimensionLabel = '';
      this.cropperAspectRatioMode = 'horizontal';
      if (this.cropperInstance) {
        this.cropperInstance.destroy();
        this.cropperInstance = null;
      }
    },

    cropperZoom(ratio) {
      if (this.cropperInstance) this.cropperInstance.zoom(ratio);
    },

    cropperRotate(degree) {
      if (this.cropperInstance) this.cropperInstance.rotate(degree);
    },

    cropperFlipX() {
      if (this.cropperInstance) {
        this.scaleX = this.scaleX === 1 ? -1 : 1;
        this.cropperInstance.scaleX(this.scaleX);
      }
    },

    cropperFlipY() {
      if (this.cropperInstance) {
        this.scaleY = this.scaleY === 1 ? -1 : 1;
        this.cropperInstance.scaleY(this.scaleY);
      }
    },

    async applyCropper() {
      if (!this.cropperInstance) return;
      
      const charsStore = window.Alpine?.store('characters');

      // Determinar orientación para el arma según modo activo o proporción resultante
      let chosenOrientation = this.cropperAspectRatioMode || 'horizontal';
      if (this.cropperTargetType === 'weapon') {
        if (this.cropperAspectRatioMode === 'free') {
          const data = this.cropperInstance.getData(true);
          if (data && data.width && data.height) {
            chosenOrientation = data.height > data.width * 1.15 ? 'vertical' : 'horizontal';
          } else {
            chosenOrientation = 'horizontal';
          }
        }
      }

      // FASE 3: Encuadre CSS de precisión sin procesamiento canvático para GIFs animados
      if (this.cropperIsGif && this.cropperRawDataUrl) {
        const imageData = this.cropperInstance.getImageData();
        const data = this.cropperInstance.getData(true); // Coordenadas enteras relativas a la imagen original

        const wPct = data.width > 0 ? (imageData.naturalWidth / data.width) * 100 : 100;
        const hPct = data.height > 0 ? (imageData.naturalHeight / data.height) * 100 : 100;
        const leftPct = data.width > 0 ? -(data.x / data.width) * 100 : 0;
        const topPct = data.height > 0 ? -(data.y / data.height) * 100 : 0;

        const rot = data.rotate || 0;
        const sx = data.scaleX || 1;
        const sy = data.scaleY || 1;

        const cssTransform = `position:absolute; width:${wPct.toFixed(2)}%; height:${hPct.toFixed(2)}%; left:${leftPct.toFixed(2)}%; top:${topPct.toFixed(2)}%; right:auto!important; bottom:auto!important; max-width:none!important; max-height:none!important; transform:rotate(${rot}deg) scaleX(${sx}) scaleY(${sy}); transform-origin:center center; pointer-events:none!important; user-select:none!important; -webkit-user-drag:none!important; user-drag:none!important;`;

        if (this.cropperTargetType === 'avatar') {
          await charsStore.processCroppedAvatarGif(this.cropperRawDataUrl, cssTransform);
        } else if (this.cropperTargetType === 'banner') {
          await charsStore.processCroppedBannerGif(this.cropperRawDataUrl, cssTransform, this.cropperTargetCharId);
        } else if (this.cropperTargetType === 'icon') {
          await charsStore.processCroppedIconGif(this.cropperRawDataUrl, cssTransform, this.cropperTargetCharId);
        } else if (this.cropperTargetType === 'folder_icon') {
          await charsStore.processCroppedFolderLogoGif(this.cropperRawDataUrl, cssTransform);
        } else if (this.cropperTargetType === 'weapon') {
          await charsStore.processCroppedWeaponGif(this.cropperRawDataUrl, cssTransform, this.cropperTargetCharId, chosenOrientation);
        } else if (this.cropperTargetType === 'skill') {
          await charsStore.processCroppedSkillGif(this.cropperRawDataUrl, cssTransform, this.cropperTargetCharId);
        } else if (this.cropperTargetType === 'custom_field') {
          await charsStore.processCroppedCustomFieldGif(this.cropperRawDataUrl, cssTransform, this.cropperTargetCharId);
        } else if (this.cropperTargetType === 'custom_tab_icon') {
          await charsStore.processCroppedCustomTabIconGif(this.cropperRawDataUrl, cssTransform);
        } else if (this.cropperTargetType === 'tierlist_guest') {
          const tierlistStore = window.Alpine?.store('tierlist');
          if (tierlistStore) {
            const cropRatio = (data && data.width > 0 && data.height > 0)
              ? Number((data.width / data.height).toFixed(4))
              : null;
            await tierlistStore.processCroppedGuestGif(this.cropperRawDataUrl, cssTransform, cropRatio);
          }
        } else if (this.cropperTargetType === 'tierlist_icon') {
          const tierlistStore = window.Alpine?.store('tierlist');
          if (tierlistStore) {
            await tierlistStore.processCroppedCustomIconGif(this.cropperRawDataUrl, cssTransform);
          }
        } else if (this.cropperTargetType === 'bg_dashboard') {
          const settingsStore = window.Alpine?.store('settings');
          if (settingsStore) {
            await settingsStore.processCroppedDashboardBgGif(this.cropperRawDataUrl, cssTransform);
          }
        } else if (this.cropperTargetType === 'bg_tierlist') {
          const settingsStore = window.Alpine?.store('settings');
          if (settingsStore) {
            await settingsStore.processCroppedTierlistBgGif(this.cropperRawDataUrl, cssTransform);
          }
        } else if (this.cropperTargetType === 'bg_character') {
          await charsStore.processCroppedCharacterBgGif(this.cropperRawDataUrl, cssTransform);
        } else if (this.cropperTargetType === 'custom_emoji') {
          const emojiStore = window.Alpine?.store('customEmojis');
          if (emojiStore) {
            await emojiStore.processCroppedEmojiGif(this.cropperRawDataUrl, cssTransform);
          }
        } else if (this.cropperTargetType === 'favicon') {
          const settingsStore = window.Alpine?.store('settings');
          if (settingsStore) {
            await settingsStore.processCroppedFaviconGif(this.cropperRawDataUrl, cssTransform);
          }
        } else if (this.cropperTargetType === 'wiki_cover') {
          const settingsStore = window.Alpine?.store('settings');
          if (settingsStore) {
            await settingsStore.processCroppedWikiCoverGif(this.cropperRawDataUrl, cssTransform);
          }
        } else if (this.cropperTargetType === 'wiki_emblem') {
          const settingsStore = window.Alpine?.store('settings');
          if (settingsStore) {
            await settingsStore.processCroppedWikiEmblemGif(this.cropperRawDataUrl, cssTransform);
          }
        }

        this.cancelCropper();
        return;
      }

      // Procesamiento canvático estándar para imágenes estáticas (PNG, JPG, WebP) preservando canal alfa
      const canvas = this.cropperInstance.getCroppedCanvas({
        maxWidth: 2560,
        maxHeight: 1440,
        fillColor: 'transparent',
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high',
      });

      if (!canvas) {
        this.toast('Error al recortar la imagen.', 'error');
        this.cancelCropper();
        return;
      }

      const rawSourceForCover = (this.cropperTargetType === 'wiki_cover' && this.cropperIsFreshSource)
        ? this.cropperRawDataUrl
        : null;

      // Lo pasamos a blob y luego delegamos al store de characters
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], 'cropped.png', { type: 'image/png' });
        
        if (this.cropperTargetType === 'avatar') {
          await charsStore.processCroppedAvatar(file);
        } else if (this.cropperTargetType === 'banner') {
          await charsStore.processCroppedBanner(file, this.cropperTargetCharId);
        } else if (this.cropperTargetType === 'icon') {
          await charsStore.processCroppedIcon(file, this.cropperTargetCharId);
        } else if (this.cropperTargetType === 'folder_icon') {
          await charsStore.processCroppedFolderLogo(file);
        } else if (this.cropperTargetType === 'gallery') {
          await charsStore.processCroppedGallery(file);
        } else if (this.cropperTargetType === 'weapon') {
          await charsStore.processCroppedWeapon(file, this.cropperTargetCharId, chosenOrientation);
        } else if (this.cropperTargetType === 'skill') {
          await charsStore.processCroppedSkill(file, this.cropperTargetCharId);
        } else if (this.cropperTargetType === 'custom_field') {
          await charsStore.processCroppedCustomField(file, this.cropperTargetCharId);
        } else if (this.cropperTargetType === 'custom_tab_icon') {
          await charsStore.processCroppedCustomTabIcon(file);
        } else if (this.cropperTargetType === 'tierlist_guest') {
          const tierlistStore = window.Alpine?.store('tierlist');
          if (tierlistStore) {
            const cropRatio = (canvas.width > 0 && canvas.height > 0)
              ? Number((canvas.width / canvas.height).toFixed(4))
              : null;
            await tierlistStore.processCroppedGuest(file, cropRatio);
          }
        } else if (this.cropperTargetType === 'tierlist_icon') {
          const tierlistStore = window.Alpine?.store('tierlist');
          if (tierlistStore) {
            await tierlistStore.processCroppedCustomIcon(file);
          }
        } else if (this.cropperTargetType === 'bg_dashboard') {
          const settingsStore = window.Alpine?.store('settings');
          if (settingsStore) {
            await settingsStore.processCroppedDashboardBg(file);
          }
        } else if (this.cropperTargetType === 'bg_tierlist') {
          const settingsStore = window.Alpine?.store('settings');
          if (settingsStore) {
            await settingsStore.processCroppedTierlistBg(file);
          }
        } else if (this.cropperTargetType === 'bg_character') {
          await charsStore.processCroppedCharacterBg(file);
        } else if (this.cropperTargetType === 'custom_emoji') {
          const emojiStore = window.Alpine?.store('customEmojis');
          if (emojiStore) {
            await emojiStore.processCroppedEmoji(file);
          }
        } else if (this.cropperTargetType === 'favicon') {
          const settingsStore = window.Alpine?.store('settings');
          if (settingsStore) {
            await settingsStore.processCroppedFavicon(file);
          }
        } else if (this.cropperTargetType === 'wiki_cover') {
          const settingsStore = window.Alpine?.store('settings');
          if (settingsStore) {
            await settingsStore.processCroppedWikiCover(file, rawSourceForCover);
          }
        } else if (this.cropperTargetType === 'wiki_emblem') {
          const settingsStore = window.Alpine?.store('settings');
          if (settingsStore) {
            await settingsStore.processCroppedWikiEmblem(file);
          }
        }
        
        this.cancelCropper();
      }, 'image/png');
    },

    _storeBlobUrl(dataUrl, objectUrl) {
      if (!window._blobUrlCache) window._blobUrlCache = new Map();
      const MAX_BLOB_CACHE = 60;
      while (window._blobUrlCache.size >= MAX_BLOB_CACHE) {
        const oldestKey = window._blobUrlCache.keys().next().value;
        if (!oldestKey) break;
        const oldestUrl = window._blobUrlCache.get(oldestKey);
        if (oldestUrl && typeof oldestUrl === 'string' && oldestUrl.startsWith('blob:')) {
          try {
            URL.revokeObjectURL(oldestUrl);
          } catch (_) {}
        }
        window._blobUrlCache.delete(oldestKey);
      }
      window._blobUrlCache.set(dataUrl, objectUrl);
    },

    // ── Optimización de Imágenes: Soporte fluido para GIFs animados y Data-URIs ────────
    getOptimizedImageUrl(dataUrl) {
      if (!dataUrl || typeof dataUrl !== 'string') return dataUrl || '';
      // Los GIFs animados deben mantenerse intactos como Data-URI o URL directa para evitar reseteos de fotogramas
      if (dataUrl.startsWith('data:image/gif')) return dataUrl;
      if (!dataUrl.startsWith('data:')) return dataUrl;
      
      // Si la cadena Base64 es menor a 200KB (~260k caracteres), no requiere overhead de Blob
      if (dataUrl.length < 260000) return dataUrl;
      
      if (!window._blobUrlCache) window._blobUrlCache = new Map();

      // Si ya está en caché, retornamos la Object URL
      if (window._blobUrlCache.has(dataUrl)) {
        return window._blobUrlCache.get(dataUrl);
      }

      // Retornar dataUrl de inmediato para renderizado nativo sin mutaciones invasivas en el DOM
      return dataUrl;
    },

    /**
     * Decodifica un Data URL a Blob URL de manera asíncrona nativa
     */
    async getOptimizedBlobUrl(dataUrl) {
      if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return dataUrl || '';
      if (dataUrl.length < 260000) return dataUrl;
      if (window._blobUrlCache?.has(dataUrl)) return window._blobUrlCache.get(dataUrl);
      try {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        this._storeBlobUrl(dataUrl, objectUrl);
        return objectUrl;
      } catch (e) {
        return dataUrl;
      }
    },

    /**
     * Revoca una URL específica del caché si existe
     * @param {string} dataUrl 
     */
    revokeOptimizedImageUrl(dataUrl) {
      if (!window._blobUrlCache || !window._blobUrlCache.has(dataUrl)) return;
      const objectUrl = window._blobUrlCache.get(dataUrl);
      if (objectUrl && typeof objectUrl === 'string' && objectUrl.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch (_) {}
      }
      window._blobUrlCache.delete(dataUrl);
    },

    /**
     * Revoca y limpia todas las Object URLs del caché para liberar memoria
     */
    clearBlobUrlCache() {
      if (!window._blobUrlCache) return;
      for (const blobUrl of window._blobUrlCache.values()) {
        if (blobUrl && typeof blobUrl === 'string' && blobUrl.startsWith('blob:')) {
          try {
            URL.revokeObjectURL(blobUrl);
          } catch (_) {}
        }
      }
      window._blobUrlCache.clear();
    }
  };
}
