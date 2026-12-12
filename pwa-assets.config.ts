import { createAppleSplashScreens, defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

const bg = { background: '#F7F3EC' }

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0.3, resizeOptions: bg },
    apple: { ...minimal2023Preset.apple, padding: 0.3, resizeOptions: bg },
    // Splash screens para todos los iPhone/iPad conocidos (portrait + landscape)
    appleSplashScreens: createAppleSplashScreens({
      padding: 0.6,
      resizeOptions: { ...bg, fit: 'contain' },
      linkMediaOptions: { log: false, addMediaScreen: true, xhtml: false },
      png: { compressionLevel: 9, quality: 70 },
    }),
  },
  images: ['public/logo.svg'],
})
